import {randomUUID,createHash} from 'node:crypto';
import {DAY,localParts} from './time.mjs';
export const detectionDefaults={startW:10,stopW:5,idleMinutes:20,minActiveMinutes:2,minDurationMinutes:10,maxDurationMinutes:480,minEnergyKWh:.05};
export const defaultAppliances=[
  {id:'pralka',name:'Pralka',switchEntity:'switch.gniazdkopomiarpralka',powerEntity:'sensor.gniazdkopomiarpralka_energy_power',energyEntity:'sensor.gniazdkopomiarpralka_energy_today',detection:{...detectionDefaults}},
  {id:'zmywarka',name:'Zmywarka',switchEntity:'switch.gniazdkopomiarzmywarka',powerEntity:'sensor.gniazdkopomiarzmywarka_energy_power',energyEntity:'sensor.gniazdkopomiarzmywarka_energy_today',detection:{...detectionDefaults}}
];
export const emptyProfiles=()=>({version:1,analyses:{},profiles:[]});
export function validateAppliance(d){
  if(!d||!/^[a-z0-9_]{1,40}$/.test(d.id)||typeof d.name!=='string'||!d.name.trim()||d.name.length>80)throw new Error('Niepoprawna nazwa lub identyfikator urządzenia.');
  const switchDefaults={pralka:'switch.gniazdkopomiarpralka',zmywarka:'switch.gniazdkopomiarzmywarka'};d={...d,switchEntity:d.switchEntity??switchDefaults[d.id]??''};if(d.switchEntity!==''&&!/^switch\.[a-z0-9_]+$/.test(d.switchEntity))throw new Error('Wskaż encję switch urządzenia albo pozostaw puste pole.');
  const id=v=>typeof v==='string'&&/^[a-z_]+\.[a-z0-9_]+$/.test(v);
  if(!id(d.powerEntity)||(d.energyEntity!==''&&!id(d.energyEntity)))throw new Error('Wskaż encję mocy oraz opcjonalną encję energii.');
  d={...d,workType:d.workType||'cyclic',windowMinutes:d.windowMinutes??120,name:d.name.trim(),detection:{...detectionDefaults,...d.detection}};const s=d.detection;if(!['cyclic','continuous'].includes(d.workType)||!Number.isInteger(d.windowMinutes)||d.windowMinutes<15||d.windowMinutes>1440||d.windowMinutes%15)throw new Error('Okno pracy: 15–1440 minut, wielokrotność 15.');
  for(const [key,min,max] of [['startW',1,30000],['stopW',0,1000],['idleMinutes',1,120],['minActiveMinutes',.5,60],['minDurationMinutes',1,240],['maxDurationMinutes',15,1440],['minEnergyKWh',.001,20]])if(!Number.isFinite(s[key])||s[key]<min||s[key]>max)throw new Error('Niepoprawny próg wykrywania: '+key);
  if(s.stopW>=s.startW||s.minDurationMinutes>=s.maxDurationMinutes)throw new Error('Próg zakończenia musi być niższy od progu startu; minimum czasu niższe od maksimum.');return d;
}
function historyPoints(rows,kind){let lastUnit=null;return rows.map(r=>{lastUnit=r.attributes?.unit_of_measurement||lastUnit;const x=Date.parse(r.last_updated||r.last_changed),number=typeof r.state==='string'&&r.state.trim()===''?NaN:Number(r.state);let y=null;
  if(r.state!==null&&r.state!==undefined&&Number.isFinite(number)&&number>=0){if(kind==='power')y=lastUnit==='W'?number:lastUnit==='kW'?number*1000:null;else y=lastUnit==='kWh'?number:lastUnit==='Wh'?number/1000:null;}
  return {x,y,unit:lastUnit,raw:r.state!==null&&r.state!==undefined&&String(r.state).trim()!==''?number:NaN};}).filter(p=>Number.isFinite(p.x)).sort((a,b)=>a.x-b.x);}
function uniquePoints(points){return [...new Map(points.map(p=>[p.x,p])).values()].sort((a,b)=>a.x-b.x);}
function binsFromSegments(segments,start,end){const count=Math.ceil((end-start)/300000),bins=Array(count).fill(0);for(const seg of segments){if(seg.y===null)continue;for(let i=Math.max(0,Math.floor((seg.start-start)/300000));i<count&&start+i*300000<seg.end;i++){const overlap=Math.max(0,Math.min(end,start+(i+1)*300000,seg.end)-Math.max(start+i*300000,seg.start,start));bins[i]+=seg.y*overlap/3600000;}}return bins;}
function meterDifference(points,start,end,zone){
  // This is a cross-check, not a reconstruction of the power curve. Accept reset only across local midnight.
  const before=points.filter(p=>p.x<=start).at(-1),last=points.filter(p=>p.x<=end).at(-1);if(!before||!last||before.y===null||last.y===null)return null;
  let previous=before,total=0;for(const p of points){if(p.x<=start||p.x>end)continue;if(p.y===null)return null;if(p.y<previous.y){if(localParts(previous.x,zone).date===localParts(p.x,zone).date)return null;total+=p.y;}else total+=p.y-previous.y;previous=p;}return total;
}
export function detectCycles(power,energy,device,begin,end,zone){
  const s=validateAppliance(device).detection,points=uniquePoints(power),cycles=[],rejected={incomplete:0,short:0,missing:0,long:0},rejectedDetails=[],step=300000;
  let run=null,idleAt=null,seenIdle=false;
  function finish(at){if(!run)return;const minutes=(at-run.start)/60000,wh=binsFromSegments(run.segments,run.start,at),total=wh.reduce((a,b)=>a+b,0)/1000;
    if(run.start<begin||run.truncated){rejected.incomplete++;rejectedDetails.push({start:run.start,end:at,reason:'Brak potwierdzonego początku cyklu w historii.'});}
    else if(run.missing){rejected.missing++;rejectedDetails.push({start:run.start,end:at,reason:'Luka lub stan unavailable/unknown wewnątrz cyklu.'});}
    else if(minutes>s.maxDurationMinutes){rejected.long++;rejectedDetails.push({start:run.start,end:at,reason:'Czas przekracza limit '+s.maxDurationMinutes+' minut.'});}
    else if(minutes<s.minDurationMinutes||run.active<s.minActiveMinutes||total<s.minEnergyKWh){rejected.short++;rejectedDetails.push({start:run.start,end:at,reason:'Za krótki cykl, zbyt mała energia lub za krótki aktywny pobór względem ustawionych progów.'});}
    else{const meterKWh=meterDifference(energy,run.start,at,zone),warning=meterKWh!==null&&Math.abs(meterKWh-total)>Math.max(.03,total*.2)?'Licznik energii i całka mocy różnią się o ponad 20% — sprawdź cykl.':null;
      cycles.push({id:device.id+'-'+run.start,start:run.start,end:at,durationMinutes:minutes,energyKWh:total,peakW:run.peak,meterKWh,warning,stepMinutes:step/60000,wh});}
    run=null;idleAt=null;
  }
  for(let i=0;i<points.length;i++){const p=points[i],to=Math.min(end,points[i+1]?.x??end);if(p.x>=end||to<=p.x)continue;
    if(p.y===null){if(run)run.missing=true;seenIdle=false;idleAt=null;continue;}
    if(!run&&p.y>=s.startW){run={start:p.x,active:0,peak:0,segments:[],missing:false,truncated:!seenIdle};}
    if(p.y<=s.stopW){seenIdle=true;if(run)idleAt??=p.x;}else idleAt=null;
    if(run){run.segments.push({start:p.x,end:to,y:p.y});run.peak=Math.max(run.peak,p.y);if(p.y>=s.startW)run.active+=(to-p.x)/60000;
      if(idleAt!==null&&to-idleAt>=s.idleMinutes*60000)finish(idleAt);
    }
  }
  let pending=null;if(run){rejected.incomplete++;pending={start:run.start,idleAt,idleObservedMinutes:idleAt===null?0:(end-idleAt)/60000,confirmAt:idleAt===null?null:idleAt+s.idleMinutes*60000,missing:run.missing,truncated:run.truncated,message:run.missing?'W trwającym zapisie są braki mocy.':run.truncated?'Nie ma potwierdzonego początku cyklu.':idleAt===null?'Ostatni cykl nadal pracuje albo nie spadł poniżej progu końca.':'Pobór spadł, trwa potwierdzanie końca cyklu ('+s.idleMinutes+' min bezczynności).'};}
  return {cycles,rejected,rejectedDetails:rejectedDetails.slice(-30),pending,warnings:[],detected:cycles.length};
}
export async function analyzeAppliance(ha,device,days,zone,onProgress=()=>{},now=Date.now()){
  device=validateAppliance(device);if(!Number.isInteger(days)||days<1||days>30)throw new Error('Historia urządzenia: 1–30 dni.');
  const begin=now-days*DAY,from=begin-device.detection.maxDurationMinutes*60000,ids=[device.powerEntity,...(device.energyEntity?[device.energyEntity]:[])],power=[],energy=[];let count=0;
  for(let at=from;at<now;at+=DAY){const to=Math.min(now,at+DAY),result=await ha.request(`/history/period/${new Date(at).toISOString()}?end_time=${encodeURIComponent(new Date(to).toISOString())}&filter_entity_id=${encodeURIComponent(ids.join(','))}&significant_changes_only=0`);if(!Array.isArray(result))throw new Error('HA nie zwrócił historii urządzenia.');
    for(const rows of result){if(!Array.isArray(rows)||!rows.length)continue;count+=rows.length;if(count>250000)throw new Error('Historia ma ponad 250 tys. zmian. Wybierz krótszy zakres.');if(rows[0].entity_id===device.powerEntity)power.push(...historyPoints(rows,'power'));if(rows[0].entity_id===device.energyEntity)energy.push(...historyPoints(rows,'energy'));}
    onProgress({done:Math.min(days,Math.max(0,Math.ceil((to-begin)/DAY))),days});
  }
  let unitFallback=false;if(power.length&&!power.some(p=>p.y!==null)&&power.every(p=>!p.unit)){try{const live=await ha.request('/states/'+device.powerEntity),unit=live?.attributes?.unit_of_measurement;if(['W','kW'].includes(unit)){for(const p of power)if(Number.isFinite(p.raw)&&p.raw>=0)p.y=p.raw*(unit==='kW'?1000:1);unitFallback=true;}}catch{}}
  if(!power.some(p=>p.y!==null))throw new Error('HA nie zwrócił szczegółowej historii mocy W/kW dla '+device.powerEntity+'. Sam bieżący stan lub godzinowe statystyki nie odtworzą programu. Sprawdź historię tej encji i wykluczenia Recordera.');
  const detected=device.workType==='continuous'?detectWindows(uniquePoints(power),device,begin,now):detectCycles(uniquePoints(power),uniquePoints(energy),device,begin,now,zone);
  return {at:now,begin,end:now,deviceId:device.id,deviceName:device.name,powerEntity:device.powerEntity,energyEntity:device.energyEntity,settings:device.detection,workType:device.workType,windowMinutes:device.windowMinutes,recentTrace:applianceRecentTrace(uniquePoints(power),now),...detected,warnings:[...detected.warnings,...(unitFallback?['Historia nie zawierała jednostki; W/kW odczytano z konfiguracji bieżącej encji.']:[]),...(!energy.length&&device.energyEntity?['Brak historii licznika energii; użyto całkowania mocy.']:[])],note:'Historia zmian mocy jest traktowana jako przebieg schodkowy. Surowa historia nie jest zapisywana. Cykle i grupowanie programów wymagają Twojego sprawdzenia.'};
}
const median=values=>{const a=[...values].sort((a,b)=>a-b),i=Math.floor(a.length/2);return a.length%2?a[i]:(a[i-1]+a[i])/2;};
function shape(wh){const values=[...wh];return {stepMinutes:5,wh:values,durationMinutes:values.length*5,energyKWh:values.reduce((a,b)=>a+b,0)/1000};}
export function buildProfile(analysis,cycleIds,name,existingId=null,now=Date.now()){
  if(typeof name!=='string'||!name.trim()||name.length>80)throw new Error('Podaj nazwę profilu (do 80 znaków).');
  if(!Array.isArray(cycleIds)||!cycleIds.length||new Set(cycleIds).size!==cycleIds.length)throw new Error('Wybierz zakończone cykle.');const cycles=cycleIds.map(id=>analysis.cycles.find(c=>c.id===id));if(cycles.some(c=>!c))throw new Error('Cykl nie istnieje w bieżącej analizie.');
  const buckets=new Map();for(const c of cycles){const key=Math.ceil(c.durationMinutes/5)*5;(buckets.get(key)||buckets.set(key,[]).get(key)).push(c);}const typicalGroup=[...buckets].sort(([a,x],[b,y])=>y.length-x.length||a-b)[0][1],mid=median(typicalGroup.map(c=>c.energyKWh));
  const typical=[...typicalGroup].sort((a,b)=>Math.abs(a.energyKWh-mid)-Math.abs(b.energyKWh-mid)||a.start-b.start)[0],maximum=[...cycles].sort((a,b)=>b.energyKWh-a.energyKWh||b.durationMinutes-a.durationMinutes)[0],meanDuration=Math.ceil(cycles.reduce((n,c)=>n+c.durationMinutes,0)/cycles.length/5)*5,mean=Array.from({length:meanDuration/5},(_,j)=>cycles.reduce((sum,c)=>{
    const duration=c.durationMinutes,from=j*5/meanDuration*duration,to=(j+1)*5/meanDuration*duration;let energy=0;
    for(let i=0;i<c.wh.length;i++){const a=i*5,b=Math.min(duration,a+5),overlap=Math.max(0,Math.min(to,b)-Math.max(from,a));if(b>a)energy+=c.wh[i]*overlap/(b-a);}return sum+energy/cycles.length;
  },0));
  const ceiling=Math.max(...cycles.map(c=>c.peakW||0),...cycles.flatMap(c=>c.wh.map(w=>w*12)))/12,target=mean.reduce((a,b)=>a+b,0),bounded=mean.map(w=>Math.min(w,ceiling)),excess=target-bounded.reduce((a,b)=>a+b,0),room=bounded.reduce((n,w)=>n+ceiling-w,0);if(excess>1e-10&&room>0)for(let i=0;i<mean.length;i++)mean[i]=bounded[i]+excess*(ceiling-bounded[i])/room;
  const variants={typical:shape(typical.wh),mean:shape(mean),maximum:shape(maximum.wh)};
  for(const v of Object.values(variants))validateShape(v);
  return {id:existingId||randomUUID(),name:name.trim(),deviceId:analysis.deviceId,algorithmVersion:2,defaultVariant:'typical',source:{powerEntity:analysis.powerEntity||null,energyEntity:analysis.energyEntity||null,begin:analysis.begin||null,end:analysis.end||null},at:now,cycleIds,summary:{cycles:cycles.length,minKWh:Math.min(...cycles.map(c=>c.energyKWh)),meanKWh:cycles.reduce((s,c)=>s+c.energyKWh,0)/cycles.length,maxKWh:maximum.energyKWh,medianKWh:median(cycles.map(c=>c.energyKWh)),peakW:cycles.every(c=>Number.isFinite(c.peakW))?Math.max(...cycles.map(c=>c.peakW)):null,typicalDurationMinutes:variants.typical.durationMinutes,meanDurationMinutes:meanDuration,observedMeanDurationMinutes:cycles.reduce((n,c)=>n+c.durationMinutes,0)/cycles.length},variants};
}
export function validateShape(v){if(!v||v.stepMinutes!==5||!Array.isArray(v.wh)||!v.wh.length||v.wh.length>288||v.wh.some(x=>!Number.isFinite(x)||x<0||x>100000/12))throw new Error('Niepoprawny przebieg 5-minutowy profilu.');const energy=v.wh.reduce((a,b)=>a+b,0)/1000;if(energy<.01||energy>100)throw new Error('Energia profilu musi wynosić 0,01–100 kWh.');return v;}
export function manualProfile(name,powersW,existingId=null,now=Date.now()){
  if(typeof name!=='string'||!name.trim()||name.length>80||!Array.isArray(powersW)||!powersW.length||powersW.length>288||powersW.some(v=>!Number.isFinite(v)||v<0||v>100000))throw new Error('Podaj nazwę i od 1 do 288 wartości mocy W (0–100000).');
  const variant=shape(powersW.map(w=>w/12));validateShape(variant);return {id:existingId||randomUUID(),name:name.trim(),deviceId:null,at:now,manual:true,defaultVariant:'typical',algorithmVersion:2,cycleIds:[],summary:{cycles:0,minKWh:variant.energyKWh,meanKWh:variant.energyKWh,maxKWh:variant.energyKWh,medianKWh:variant.energyKWh,peakW:Math.max(...powersW),typicalDurationMinutes:variant.durationMinutes},variants:{typical:variant}};
}
export function selectProfile(library,id,variant='typical'){
  if(!id)return null;const profile=library.profiles.find(p=>p.id===id);if(!profile)throw new Error('Wybrany profil urządzenia nie istnieje.');const curve=profile.variants[variant];if(!curve)throw new Error('Wybrany wariant profilu nie istnieje.');validateShape(curve);return {id:profile.id,name:profile.name,variant,...curve,durationMinutes:curve.wh.length*5,energyKWh:curve.wh.reduce((a,b)=>a+b,0)/1000};
}

export function detectWindows(points,device,begin,end){
 const length=device.windowMinutes*60000,cycles=[],rejected={incomplete:0,short:0,missing:0,long:0};
 for(let start=Math.ceil(begin/length)*length;start+length<=end;start+=length){const stop=start+length,segments=[];let covered=0,peak=0;
  for(let i=0;i<points.length;i++){const p=points[i],a=Math.max(start,p.x),b=Math.min(stop,points[i+1]?.x??end);if(b<=a)continue;if(p.y===null)continue;covered+=b-a;peak=Math.max(peak,p.y);segments.push({start:a,end:b,y:p.y});}
  if(covered<length){rejected.missing++;continue;}const wh=binsFromSegments(segments,start,stop),energyKWh=wh.reduce((a,b)=>a+b,0)/1000;if(energyKWh<device.detection.minEnergyKWh){rejected.short++;continue;}cycles.push({id:device.id+'-'+start,start,end:stop,durationMinutes:device.windowMinutes,energyKWh,peakW:peak,meterKWh:null,warning:'Stałe okno obserwacji, nie automatycznie rozpoznany cykl.',stepMinutes:5,wh});
 }return {cycles,rejected,warnings:['Praca ciągła: stałe okna obserwacji. Przesunięcie pracy pompy wymaga Twojej oceny komfortu i ograniczeń urządzenia.'],detected:cycles.length};
}
export const analysisContext=a=>JSON.stringify([a.powerEntity,a.energyEntity,a.settings,a.workType||'cyclic',a.windowMinutes||120]);
const overlaps=(a,b)=>a.id===b.id||Math.max(0,Math.min(a.end,b.end)-Math.max(a.start,b.start))>.8*Math.min(a.end-a.start,b.end-b.start);
export function mergeAnalysis(old,next){
 const oldKey=old?analysisContext(old):null,newKey=analysisContext(next),cycles=(old?.cycles||[]).map(c=>({...c,contextKey:c.contextKey||oldKey})),deletedCycles=old?.deletedCycles||[];let added=0;
 for(const raw of next.cycles){const cycle={...raw,contextKey:newKey};if(deletedCycles.some(c=>c.contextKey===newKey&&overlaps(c,cycle)))continue;
 const i=cycles.findIndex(c=>c.contextKey===newKey&&overlaps(c,cycle));if(i>=0&&cycles[i].manualInterval)continue;if(i>=0)cycles[i]={...cycle,id:cycles[i].id,...(Object.hasOwn(cycles[i],'comment')?{comment:cycles[i].comment}:{})};else{if(cycles.some(c=>c.id===cycle.id))cycle.id+='@'+createHash('sha256').update(newKey).digest('hex').slice(0,12);cycles.push(cycle);added++;}}
 cycles.sort((a,b)=>a.start-b.start||a.id.localeCompare(b.id));return {...next,begin:Math.min(old?.begin??next.begin,next.begin),cycles,deletedCycles,added,warnings:[...next.warnings,...(old&&oldKey!==newKey?['Zachowano wcześniejsze cykle z innymi encjami lub progami. Sprawdź je przed wspólnym użyciem.']:[])]};
}
export function removeAnalysisCycles(analysis,ids){
 if(!analysis||!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length||ids.some(id=>!analysis.cycles.some(c=>c.id===id)))throw new Error('Wybierz istniejące cykle do usunięcia.');const selected=new Set(ids),context=analysisContext(analysis),deleted=(analysis.deletedCycles||[]).slice();for(const c of analysis.cycles)if(selected.has(c.id))deleted.push({id:c.id,start:c.start,end:c.end,contextKey:c.contextKey||context});return {...analysis,cycles:analysis.cycles.filter(c=>!selected.has(c.id)),deletedCycles:deleted};
}

// An annotation belongs to the retained observation, never to the detected power shape.
export function annotateAnalysisCycles(analysis,ids,comment){
 if(!analysis||!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length||ids.some(id=>typeof id!=='string'||!analysis.cycles.some(c=>c.id===id)))throw new Error('Wybierz istniejące cykle do opisania.');
 if(typeof comment!=='string'||comment.length>300)throw new Error('Opis cyklu: maksymalnie 300 znaków.');
 const selected=new Set(ids);return {...analysis,cycles:analysis.cycles.map(c=>selected.has(c.id)?{...c,comment:comment.trim()}:c)};
}

export function splitAnalysisCycle(analysis,id,minutes){
 const cycle=analysis?.cycles?.find(c=>c.id===id);
 if(!cycle||(cycle.stepMinutes??5)!==5||!Array.isArray(cycle.wh)||cycle.wh.some(w=>!Number.isFinite(w)||w<0))throw new Error('Brak poprawnego przebiegu tego cyklu.');
 if(!Array.isArray(minutes)||!minutes.length||minutes.length>20||minutes.some(m=>!Number.isInteger(m)||m<=0||m%5||m*60000>=cycle.end-cycle.start)||new Set(minutes).size!==minutes.length)throw new Error('Podaj różne minuty podziału od startu, co 5 minut, wewnątrz cyklu.');
 const cuts=[0,...minutes.slice().sort((a,b)=>a-b).map(m=>m/5),cycle.wh.length],contextKey=cycle.contextKey||analysisContext(analysis);
 const parts=cuts.slice(0,-1).map((bin,i)=>{const wh=cycle.wh.slice(bin,cuts[i+1]),start=cycle.start+bin*300000,end=i===cuts.length-2?cycle.end:cycle.start+cuts[i+1]*300000;return {...cycle,id:cycle.id+':part:'+start,start,end,durationMinutes:(end-start)/60000,wh,energyKWh:wh.reduce((a,b)=>a+b,0)/1000,meterKWh:null,peakW:null,contextKey,splitFrom:cycle.id,comment:cycle.comment||'',warning:'Podział ręczny. Energia z zapisanego przebiegu 5 min; brak osobnego przyrostu licznika i szczytu chwilowego.'};});
 if(parts.some(c=>!c.wh.length||c.durationMinutes<=0))throw new Error('Pusta część cyklu.');
 const next=removeAnalysisCycles(analysis,[id]);return {...next,cycles:[...next.cycles,...parts].sort((a,b)=>a.start-b.start||a.id.localeCompare(b.id))};
}

export function applianceRecentTrace(points,now){
 const step=300000,end=Math.floor(now/step)*step,start=end-DAY,rows=[];let i=0;
 for(let at=start;at<end;at+=step){while(i+1<points.length&&points[i+1].x<=at)i++;let n=i,covered=0,wh=0;while(n<points.length&&points[n].x<at+step){const p=points[n],a=Math.max(at,p.x),b=Math.min(at+step,points[n+1]?.x??now);if(b>a&&Number.isFinite(p.y)){covered+=b-a;wh+=p.y*(b-a)/3600000;}n++;}rows.push({start:at,end:at+step,wh:covered>=step*.95?wh:null,coverage:covered/step});}
 return {start,end,rows,lastReportedAt:points.at(-1)?.x??null,lastPowerW:points.at(-1)?.y??null,validBins:rows.filter(r=>r.wh!==null).length};
}
export function cycleFromRecordedRange(analysis,start,end,now=Date.now()){
 const trace=analysis?.recentTrace;if(!trace||!Number.isFinite(start)||!Number.isFinite(end)||start%300000||end%300000||start>=end||start<trace.start||end>trace.end)throw new Error('Wybierz pełny zakres w zapisie mocy, co 5 minut. Najpierw odczytaj historię.');
 const rows=trace.rows.filter(r=>r.start>=start&&r.end<=end);if(rows.length!==(end-start)/300000||rows.some(r=>!Number.isFinite(r.wh)||r.coverage<.95))throw new Error('Wybrany zakres ma braki historii mocy. Nie wypełniamy ich zerami.');
 const wh=rows.map(r=>r.wh),energyKWh=wh.reduce((n,w)=>n+w,0)/1000;if(energyKWh<.01||end-start>1440*60000)throw new Error('Zakres musi zawierać co najmniej 0,01 kWh i trwać do 24 godzin.');
 if(analysis.cycles.some(c=>Math.max(0,Math.min(c.end,end)-Math.max(c.start,start))>.8*Math.min(c.end-c.start,end-start)))throw new Error('Taki cykl jest już zapisany. Możesz go obejrzeć i podzielić.');
 const cycle={id:analysis.deviceId+'-manual-'+start+'-'+end,start,end,durationMinutes:(end-start)/60000,energyKWh,peakW:null,meterKWh:null,stepMinutes:5,wh,manualInterval:true,comment:'',contextKey:analysisContext(analysis),warning:'Zakres wybrany ręcznie z historii mocy. Chwilowy szczyt i osobny przyrost licznika są nieznane.'};return {...analysis,cycles:[...analysis.cycles,cycle].sort((a,b)=>a.start-b.start),manualEditedAt:now};
}
