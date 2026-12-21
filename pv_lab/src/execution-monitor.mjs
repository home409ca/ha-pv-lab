import {emptyDashboardPlan} from './dashboard-plan.mjs';
import {detectCycles} from './appliances.mjs';
const M=60000;
// Polls have an expiry: a missing night of telemetry must never become a held measurement.
export function capturedExecutionCycles(record,config,now=Date.now()){
 if(!record?.measurements?.length)return [];
 const result=[];
 for(const entity of new Set(record.cycles.map(c=>c.powerEntity))){
  const device=config.appliances.find(a=>a.powerEntity===entity);if(!device)continue;
  const rows=record.measurements.filter(r=>r.at<=now).sort((a,b)=>a.at-b.at),points=[];
  for(let i=0;i<rows.length;i++){const r=rows[i],value=r.values?.[entity],valid=Math.min(r.at+180000,r.validUntil?.[entity]??r.at+180000);points.push({x:r.at,y:Number.isFinite(value)&&valid>r.at?value:null});if(valid<(rows[i+1]?.at??now))points.push({x:valid,y:null});}
  const end=Math.min(now,rows.at(-1).validUntil?.[entity]??rows.at(-1).at+180000);
  const detected=detectCycles(points,[],device,rows[0].at,end,record.timezone);
  result.push(...detected.cycles.map(c=>({...c,powerEntity:entity,source:'zapisane pomiary mocy planu (próbkowanie minutowe)'})));
 }
 return result;
}
export function executionBlocksPlanning(state){const e=state?.execution;return !!(e&&!state.cancelledAt&&!e.finishedAt&&e.cycles.some(c=>['pending','blocked','dispatching'].includes(c.status)));}
export function archiveExecution(state){
 const last=state.execution?{...state.execution,cancelledAt:state.cancelledAt||null}:state.lastExecution||null;
 const previous=[...(state.previousExecutions||[]),state.lastExecution].filter(e=>e&&e.planId!==last?.planId&&!e.finishedAt);
 return {runSessions:state.runSessions||[],lastExecution:last,previousExecutions:[...new Map(previous.map(e=>[e.planId,e])).values()]};
}
export function syncExecutionRecord(record,execution){
 record.analysisRange??=structuredClone(execution.horizon);
 const estimate=execution.expectedTotal||(execution.cycles.length===1?execution.cycles[0].estimate:null);
 if(estimate&&Number.isFinite(estimate.cost))record.executionForecast={cost:estimate.cost,importKWh:estimate.importKWh??null};
 record.observedCycles=execution.cycles.map(c=>({id:c.key,start:c.actualStart??null,end:c.actualEnd??null,status:c.observedStatus||c.status,message:c.observedMessage||c.message,source:c.observedSource||null,actualProgram:c.actualProgram||null,programChanges:c.programChanges||[],finishWindows:c.finishWindows||null,finishWindowMet:Number.isFinite(c.actualEnd)&&c.finishWindows?.length?c.finishWindows.some(([lo,hi])=>c.actualEnd>=lo&&c.actualEnd<=hi):null}));
 const done=execution.cycles.every(c=>['failed','missed','cancelled'].includes(c.status)||['completed','not_started'].includes(c.observedStatus)),completed=execution.cycles.filter(c=>c.observedStatus==='completed');
 if(done&&completed.length){record.plannedCycles??=structuredClone(record.cycles);const original=record.plannedCycles;record.confirmedExecuted=true;record.cycles=completed.map(c=>({...structuredClone(original.find(r=>r.id===c.key)||record.cycles.find(r=>r.id===c.key)),start:c.actualStart,end:c.actualEnd}));if(completed.length<original.length)record.executionForecast={cost:null,importKWh:null,partial:true,note:'Wykonano inny zestaw cykli niż w pierwotnej prognozie. Rozliczenie dotyczy tylko wykonanych.'};}

}
// Dispatch acknowledgement and physical execution are deliberately independent.
export function executionRecord(execution,records){
 if(!execution)return null;
 if(execution.recordId)return records.find(r=>r.id===execution.recordId)||null;
 const matches=records.filter(r=>Math.abs(r.at-execution.createdAt)<5000&&r.cycles.length===execution.cycles.length&&r.cycles.every(c=>execution.cycles.some(e=>e.key===c.id&&e.powerEntity===c.powerEntity)));
 return matches.length===1?matches[0]:null;
}
function completedMatch(c,history,now){
 const at=c.actualStart??c.manualAt??c.commandAt??c.start,rows=history.filter(h=>h.powerEntity===c.powerEntity&&Number.isFinite(h.start)&&Number.isFinite(h.end)&&h.start>=at-2*M&&h.start<=at+15*M&&h.end>h.start&&h.end<=now);
 return rows.length===1?rows[0]:null;
}
export function observeExecution(state,activity,now=Date.now(),history=[]){
 const e=state.execution||state.lastExecution;if(!e)return false;
 const archived=e===state.lastExecution;
 if(e.finishedAt&&!archived)return false;
 let changed=false;
 for(const c of e.cycles){
  if(!['sent','uncertain','manual'].includes(c.status)||c.observedStatus==='completed')continue;
  const completed=completedMatch(c,history,now);
  if(completed){c.actualStart=completed.start;c.actualEnd=completed.end;c.completedAt=now;c.observedStatus='completed';c.observedSource=completed.source||'zapisany cykl z historii mocy';c.observedMessage='Cykl zakończony — potwierdzono zapisanym przebiegiem mocy.';changed=true;continue;}
  if(c.observedStatus==='not_started')continue;
  const d=activity.devices.find(d=>d.powerEntity===c.powerEntity),start=d?.startedAt??d?.observedSince;
  if(d&&Number.isFinite(start)&&start>=(c.commandAt??c.start)-2*M&&start<=Math.min(now,(c.commandAt??c.start)+15*M)&&d.running){
   if(c.actualStart!==start||c.observedStatus!=='running'){c.actualStart=start;c.observedStatus='running';c.observedSource=d.startedAt?'bieżący pomiar mocy':'pierwszy obserwowany pobór po poleceniu';c.observedMessage='Wykryto pracę urządzenia.';changed=true;}
  }
  if(c.actualStart&&d?.status==='idle'&&Number.isFinite(d.idleSince)&&d.idleSince>c.actualStart){
   c.actualEnd=d.idleSince;c.completedAt=now;c.observedStatus='completed';c.observedMessage='Cykl zakończony — potwierdzono bezczynność na podstawie mocy.';changed=true;
  }else if(!c.actualStart&&now>(c.commandAt??c.start)+15*M&&d?.status==='idle'&&Number.isFinite(d.idleSince)&&d.idleSince<=(c.commandAt??c.start)){
   c.observedStatus='not_started';c.observedMessage='Nie wykryto uruchomienia po wysłaniu polecenia.';changed=true;
  }else if(d?.status==='unknown'&&c.observedStatus!=='unknown'){
   c.observedStatus='unknown';c.observedMessage='Brak świeżych pomiarów — zakończenie niepotwierdzone.';changed=true;
  }
 }
 if(state.cancelledAt&&!archived)for(const c of e.cycles)if(['pending','blocked'].includes(c.status)){c.status='cancelled';changed=true;}
 const done=e.cycles.every(c=>['failed','missed','cancelled'].includes(c.status)||['completed','not_started'].includes(c.observedStatus));
 if(archived){if(done&&!e.finishedAt){e.finishedAt=now;e.enabled=false;e.auto=false;changed=true;}return changed;}
 // Do not let missing telemetry leave Auto armed indefinitely beyond its consented dates.
 if(!done&&now>e.horizon.latest+24*60*M){for(const c of e.cycles)if(!['completed','not_started'].includes(c.observedStatus))c.observedMessage='Brak potwierdzenia zakończenia. Zamknięto obserwację po 24 h od zakresu planu.';}
 if(done||now>e.horizon.latest+24*60*M){
  e.enabled=false;e.auto=false;e.finishedAt=now;e.reviewMessage=done?'Zakończono obserwację planu.':'Zakończenie niepotwierdzone — brak danych.';
  const last=structuredClone(e),watch=state.autoWatch,setup=state.autoSetup;
  const previous=[...(state.previousExecutions||[]),state.lastExecution].filter(x=>x&&x.planId!==last.planId&&!x.finishedAt);
  Object.assign(state,state.editingRemaining?{}:emptyDashboardPlan(),{execution:null,references:[],lastExecution:last,previousExecutions:previous,completedAt:now,autoWatch:watch,autoSetup:setup?{...setup,active:false}:null,timezone:state.timezone});changed=true;
 }
 return changed;
}
