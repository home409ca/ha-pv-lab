import {randomUUID} from 'node:crypto';
import {deviceCurve} from './optimizer.mjs';
import {fitsLaundryWindow} from './laundry-window.mjs';
const M=60000;
export function autoCycleCounts(raw){
 if(raw===undefined)return undefined;
 if(!raw||Array.isArray(raw)||Object.keys(raw).some(k=>!['pralka','zmywarka'].includes(k))||!['pralka','zmywarka'].every(k=>Number.isInteger(raw[k])&&raw[k]>=0&&raw[k]<=8)||raw.pralka+raw.zmywarka<1||raw.pralka+raw.zmywarka>8)throw new Error('Wybierz 1–8 cykli.');
 return {...raw};
}
export const executionsOf=s=>[s.execution,s.lastExecution,...(s.previousExecutions||[])].filter(Boolean);
export const remainingCycles=s=>(s.execution?.cycles||[]).filter(c=>['pending','blocked'].includes(c.status));
export function remainingRequest(state){return {...structuredClone(state.request||{}),cycle_programs:Object.fromEntries(['zmywarka','pralka'].map(id=>[id,remainingCycles(state).filter(c=>c.deviceId===id).sort((a,b)=>a.start-b.start).map(c=>({profileId:c.profileId??null,variant:c.variant||state.request?.variants?.[id]||'typical'}))])),counts:Object.fromEntries(['zmywarka','pralka'].map(id=>[id,remainingCycles(state).filter(c=>c.deviceId===id).length]))};}
function programme(device,input,library,profileId,variant){
 const entry=input.entries?.find(e=>e.deviceId===device.id||e.powerEntity===device.powerEntity);
 const profile=profileId===undefined?null:library.profiles.find(p=>p.id===profileId&&(p.deviceId?p.deviceId===device.id:p.source?.powerEntity===device.powerEntity));
 if(profileId!==undefined&&!profile)throw new Error('Wybierz zapisany program tego urządzenia.');
 const selected=profile?{...entry,profileId:profile.id,variant:variant||profile.defaultVariant||'typical'}:entry;
 if(!selected)throw new Error('Brak profilu urządzenia.');
 if(profile&&!profile.variants?.[selected.variant])throw new Error('Brak wybranego wariantu programu.');
 const curve=deviceCurve(selected,library);
 return {profileId:selected.profileId||null,variant:selected.variant||'typical',label:curve.source,curve:structuredClone(curve)};
}
export function reconcileRuns(state,activity,config,input,library,now=Date.now()){
 const sessions=state.runSessions??=[],executions=executionsOf(state);let changed=false;
 for(const d of activity.devices){
  const device=config.appliances.find(a=>a.powerEntity===d.powerEntity);if(!device)continue;
  const start=d.startedAt??d.observedSince;
  let session=sessions.find(r=>!r.end&&!r.closedAt&&r.powerEntity===d.powerEntity);
  if(session&&d.status==='idle'&&Number.isFinite(d.idleSince)&&d.idleSince>session.start){session.end=d.idleSince;session.completedAt=now;changed=true;session=null;}
  if(d.status==='pause'&&(d.activeMinutes||0)<device.detection.minActiveMinutes)continue;
  if(!d.running||!Number.isFinite(start)||start>now||!['running','pause'].includes(d.status))continue;
  if(session&&Math.abs(session.start-start)>2*M){session.closedAt=now;session.note='Po przerwie pomiarów wykryto inny początek; poprzedni koniec niepotwierdzony.';session=null;changed=true;}
  if(session)continue;
  // Prefer an acknowledged command; otherwise consume only the next unstarted cycle in its agreed horizon.
  let execution=executions.find(e=>e.cycles.some(c=>c.powerEntity===d.powerEntity&&['sent','uncertain','manual'].includes(c.status)&&!['completed','not_started'].includes(c.observedStatus)&&(Math.abs((c.actualStart??c.commandAt??c.start)-start)<=15*M||c.status==='manual'&&!c.actualStart&&start<=c.manualAt&&c.manualAt-start<=device.detection.maxDurationMinutes*M)));
  let cycle=execution?.cycles.find(c=>c.powerEntity===d.powerEntity&&['sent','uncertain','manual'].includes(c.status)&&!['completed','not_started'].includes(c.observedStatus)&&(Math.abs((c.actualStart??c.commandAt??c.start)-start)<=15*M||c.status==='manual'&&!c.actualStart&&start<=c.manualAt&&c.manualAt-start<=device.detection.maxDurationMinutes*M));
  if(!cycle&&state.execution&&!state.cancelledAt&&!state.execution.finishedAt&&start>=state.execution.horizon.earliest-2*M&&start<state.execution.horizon.latest){
   const next=remainingCycles(state).filter(c=>c.powerEntity===d.powerEntity).sort((a,b)=>a.start-b.start)[0];
   if(next){execution=state.execution;cycle=next;cycle.status='manual';cycle.manualAt=start;cycle.observedSource='wykryty samodzielny start poza harmonogramem';execution.revision++;execution.reviewMessage='Wykryto samodzielny start — ten cykl nie zostanie ponownie włączony.';}
  }
  let program;try{program=programme(device,execution?.plannerInput||input,execution?.library||library,cycle?.profileId??undefined,cycle?.variant);}catch{program={profileId:null,variant:'typical',label:d.estimateSource||'Niepotwierdzony program',curve:d.curve?{wh:d.curve.wh,duration:d.curve.duration,kWh:d.curve.kWh,source:d.estimateSource}:null};}
  session={id:randomUUID(),deviceId:device.id,powerEntity:device.powerEntity,start,detectedAt:now,end:null,planId:execution?.planId||null,cycleKey:cycle?.key||null,program,changes:[],source:cycle?.status==='manual'?'samodzielny start':'pomiar mocy'};sessions.push(session);changed=true;
  if(cycle){cycle.actualStart=start;cycle.observedStatus='running';cycle.observedMessage='Wykryto pracę urządzenia.';cycle.sessionId=session.id;}
 }
 // A longer actual programme cannot let the next cycle send a second start while this one is running.
 for(const e of executions){let held=false;for(const c of e.cycles){if(c.status!=='pending')continue;const d=activity.devices.find(d=>d.powerEntity===c.powerEntity);if(d?.running&&c.start<=now+M){c.status='blocked';c.message='Urządzenie nadal pracuje — przelicz pozostałe cykle.';held=true;}}
  if(held){e.revision++;changed=true;}if(e===state.execution&&!state.cancelledAt&&!e.finishedAt)e.enabled=e.cycles.some(c=>['pending','dispatching'].includes(c.status));
 }
 return changed;
}
export function changeRunningProgramme(state,activity,config,input,library,request,now=Date.now()){
 const session=state.runSessions?.find(r=>r.id===request.session_id&&!r.end),device=config.appliances.find(a=>a.id===request.device_id),d=activity.devices.find(d=>d.id===request.device_id);
 if(!session||!device||session.deviceId!==device.id||d?.running!==true||Math.abs((d.startedAt??d.observedSince)-session.start)>2*M)throw new Error('Ten cykl już się zakończył lub zmienił. Odczytaj bieżący stan.');
 if(typeof request.profile_id!=='string'||!['typical','mean','maximum'].includes(request.variant))throw new Error('Wybierz zapisany program i wariant.');
 const next=programme(device,input,library,request.profile_id,request.variant);
 session.changes.push({at:now,from:session.program.label,to:next.label,profileId:next.profileId,variant:next.variant});session.program=next;session.updatedAt=now;
 for(const e of executionsOf(state)){const cycle=e.planId===session.planId?e.cycles.find(c=>c.key===session.cycleKey):null;if(cycle){cycle.actualProgram={profileId:next.profileId,variant:next.variant,label:next.label,updatedAt:now};cycle.programChanges=structuredClone(session.changes);}}
 return session;
}
export function editRemaining(state,now=Date.now()){
 if(state.execution?.cycles.some(c=>c.status==='dispatching'))throw new Error('Trwa wysyłanie polecenia. Odczytaj stan za chwilę.');
 const request=remainingRequest(state);
 for(const c of state.execution?.cycles||[])if(['pending','blocked'].includes(c.status)){c.status='cancelled';c.cancelledAt=now;c.message='Wycofano do ponownego planowania.';}
 if(state.execution){state.execution.enabled=false;state.execution.auto=false;state.execution.revision++;state.execution.reviewMessage='Pozostałe cykle wycofano do edycji; trwające są nadal obserwowane.';}
 if(state.autoSetup)state.autoSetup.active=false;
 if(state.autoWatch){state.autoWatch.active=false;state.autoWatch.queue={};}
 state.cancelledAt=now;state.cancelReason='Pozostałe uruchomienia wycofano do edycji.';state.request=request;state.editingRemaining=true;state.proposals=[];state.references=[];state.approvedId=null;state.approvedAt=null;
 return request;
}
export function skipCycle(state,key,now=Date.now()){
 const e=state.execution,c=e?.cycles.find(c=>c.key===key);if(!c||!['pending','blocked'].includes(c.status))throw new Error('Można pominąć tylko niewykonany cykl.');
 c.status='cancelled';c.cancelledAt=now;c.message='Pominięto ten cykl.';e.revision++;e.pendingReview=null;e.enabled=e.cycles.some(c=>['pending','dispatching'].includes(c.status));return c;
}
export function startCycleNow(state,key,activity,now=Date.now()){
 const e=state.execution,c=e?.cycles.find(c=>c.key===key),d=activity.devices.find(d=>d.powerEntity===c?.powerEntity);
 if(!e||state.cancelledAt||!c||!['pending','blocked'].includes(c.status))throw new Error('Ten cykl nie oczekuje na uruchomienie.');
 if(d?.status!=='idle')throw new Error('Najpierw poczekaj na potwierdzone zakończenie pracy urządzenia.');
 const start=now+5000,end=start+(c.end-c.start);
 if(start<e.horizon.earliest||end>e.horizon.latest||!fitsLaundryWindow(c.finishWindows,end)||e.mode==='finish'&&end>e.finishBy[c.deviceId])throw new Error('Start teraz narusza wybrany termin zakończenia. Zmień ograniczenia i przelicz plan.');
 if(e.cycles.some(other=>other!==c&&other.powerEntity===c.powerEntity&&['pending','dispatching'].includes(other.status)&&start<other.end&&end>other.start))throw new Error('Start teraz koliduje z innym cyklem tego sprzętu. Zmień pozostałe cykle.');
 c.originalStart??=c.start;c.originalEnd??=c.end;c.start=start;c.end=end;c.status='pending';c.userStartAt=now;e.revision++;e.enabled=true;e.pendingReview=null;e.userStart={at:now,key};e.reviewMessage='Wybrano ręcznie start teraz. Pozostałe cykle zachowano.';return c;
}
