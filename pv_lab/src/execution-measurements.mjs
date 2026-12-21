import {pricesAt} from './optimizer-tariff.mjs';
const H=3600000;
export function executionMeters(c,record){
 if(!c||!c.grid?.confirmed||record.pvPowerEntity!==c.entities.power)return null;
 const pv=c.statistics.channels.find(x=>x.id==='total'&&x.confirmed&&x.basis==='AC')?.statisticId||c.entities.totalEnergy;
 return {pv,import:c.grid.importEnergy,export:c.grid.exportEnergy,devices:Object.fromEntries(record.cycles.map(x=>[x.powerEntity,c.appliances.find(a=>a.powerEntity===x.powerEntity)?.energyEntity||null]))};
}
export function measurementStates(states,c,now,gap=300000){
 const out=new Map(states);
 for(const a of c.appliances||[]){const s=states.get(a.switchEntity),at=Date.parse(s?.last_reported||s?.last_updated);if(s?.state==='off'&&Number.isFinite(at)&&at<=now+60000&&now-at<=gap)out.set(a.powerEntity,{entity_id:a.powerEntity,state:'0',attributes:{unit_of_measurement:'W'},last_reported:new Date(at).toISOString(),measurementSource:'switch_off'});}
 return out;
}
export function captureExecutionMeasurements(record,states,c,now){
 if(!record.cycles?.length||record.verification)return false;
 const observed=record.observedCycles||[],active=observed.filter(x=>x.status==='running'&&Number.isFinite(x.start)),first=Math.min(...record.cycles.map(x=>x.start),...observed.map(x=>x.start).filter(Number.isFinite)),last=Math.max(...record.cycles.map(x=>x.end),...observed.map(x=>x.end).filter(Number.isFinite),...active.map(x=>x.start+(c.appliances.find(a=>a.powerEntity===record.cycles.find(r=>r.id===x.id)?.powerEntity)?.detection?.maxDurationMinutes||480)*60000)),from=Math.floor(first/H)*H,to=Math.ceil(last/H)*H;
 if(now<from-300000||now>to+300000)return false;
 const bucket=Math.floor(now/60000);if(record.measurements?.at(-1)?.bucket===bucket)return false;
 const view=measurementStates(states,c,now),ids=[record.pvPowerEntity,record.housePowerEntity,record.settings.measurements?.netPower,...record.cycles.map(x=>x.powerEntity)],values={},validUntil={};
 for(const id of new Set(ids.filter(Boolean))){const e=view.get(id),at=Date.parse(e?.last_reported||e?.last_updated),unit=e?.attributes?.unit_of_measurement,raw=e?.state!=null&&String(e.state).trim()!==''?Number(e.state):NaN,w=['W','kW'].includes(unit)&&Number.isFinite(raw)?raw*(unit==='kW'?1000:1):null;if(Number.isFinite(at)&&at<=now+60000&&now-at<=300000&&w!==null&&Math.abs(w)<=100000&&(id===record.settings.measurements?.netPower||w>=0)){values[id]=w;validUntil[id]=Math.min(now+180000,at+300000);}}
 (record.measurements??=[]).push({at:now,bucket,values,validUntil});return true;
}
export function addCapturedSeries(series,record){
 for(const [id,rows] of Object.entries(series)){// Recorder is authoritative; local points only fill explicit missing intervals.
  const extra=[];let i=-1;for(const r of record.measurements||[]){while(i+1<rows.length&&rows[i+1].at<=r.at)i++;if(!Number.isFinite(rows[i]?.value)&&Number.isFinite(r.values[id]))extra.push({at:r.at,value:r.values[id],captured:true,validUntil:r.validUntil?.[id]??r.at+180000});}
  series[id]=[...rows,...extra].sort((a,b)=>a.at-b.at);
 }
 return series;
}
export function intervalEnergy(rows,start,end){
 // A Recorder state holds until the next state, including explicit unavailable. Local polls expire.
 let wh=0,covered=0;for(let i=0;i<rows.length;i++){const r=rows[i],lo=Math.max(start,r.at),hi=Math.min(end,rows[i+1]?.at??end,r.captured?Math.min(r.at+180000,r.validUntil??Infinity):Infinity);if(hi<=lo||!Number.isFinite(r.value)||r.value<0)continue;wh+=r.value*(hi-lo)/H;covered+=hi-lo;}
 return {kWh:covered>=end-start-1?wh/1000:null,coverage:(end-start)>0?covered/(end-start):0};
}
function bad(message,details=[]){const e=new Error(message);e.details=details;throw e;}
function statisticMap(rows){return new Map((rows||[]).map(r=>[typeof r.start==='number'?(r.start<1e12?r.start*1000:r.start):Date.parse(r.start),r.change]));}
export async function energySettlement(record,ha,series,from,to,now,config){
 if(record.settings.balanceMode!=='hourly'||typeof ha.statistics!=='function')return null;
 const meters=record.energyMeters||executionMeters(config,record);if(!meters?.import||!meters?.export)return null;
 const ids=[...new Set([meters.import,meters.export,meters.pv].filter(Boolean))],raw=await ha.statistics(ids,from,to),maps=Object.fromEntries(ids.map(id=>[id,statisticMap(raw[id])])),groups=[],energies=Object.fromEntries(record.cycles.map(c=>[c.id,0])),missing=[];
 let measuredPVKWh=0,pvComplete=true;
 const pvCycles=record.plannedCycles||record.cycles;
 for(const c of pvCycles){const x=intervalEnergy(series[record.pvPowerEntity]||[],c.start,c.end);if(x.kWh===null)pvComplete=false;else measuredPVKWh+=x.kWh;}
 // Count overlapping PV windows once, rather than once per simultaneous device.
 if(pvComplete){const spans=pvCycles.map(c=>[c.start,c.end]).sort((a,b)=>a[0]-b[0]),merged=[];for(const [x,y] of spans){const p=merged.at(-1);if(p&&x<=p[1])p[1]=Math.max(p[1],y);else merged.push([x,y]);}measuredPVKWh=merged.reduce((n,[x,y])=>n+intervalEnergy(series[record.pvPowerEntity]||[],x,y).kWh,0);}
 for(let start=from;start<to;start+=H){if(!record.cycles.some(c=>c.start<start+H&&c.end>start))continue;
  const p=pricesAt(start,record.settings,{timezone:record.timezone},record.prices);
  if(p.errors.length)bad('Brak ceny zapisanej dla rozliczanej godziny.',[{start,reason:p.errors.join('; ')}]);
  for(let t=start+300000;t<start+H;t+=300000){const q=pricesAt(t,record.settings,{timezone:record.timezone},record.prices);if(q.errors.length||q.buy!==p.buy||q.sell!==p.sell)return null;}
  const imp=maps[meters.import].get(start),exp=maps[meters.export].get(start),pv=maps[meters.pv]?.get(start);
  for(const [id,value] of [[meters.import,imp],[meters.export,exp]])if(!Number.isFinite(value)||value<0)missing.push({entity:id,start,reason:'Brak poprawnego przyrostu energii kWh w zamkniętej godzinie'});
  let device=0;for(const c of record.cycles){const lo=Math.max(c.start,start),hi=Math.min(c.end,start+H);if(hi<=lo)continue;const x=intervalEnergy(series[c.powerEntity]||[],lo,hi);if(x.kWh===null)missing.push({entity:c.powerEntity,start:lo,end:hi,coverage:x.coverage,reason:'Niepełna historia mocy wykonywanego cyklu'});else{device+=x.kWh;energies[c.id]+=x.kWh;}}
  if(Number.isFinite(imp)&&Number.isFinite(exp)){const net=imp-exp;if(Number.isFinite(pv)&&(pv+net<-.005||device>pv+net+Math.max(.02,(pv+net)*.05)))missing.push({start,reason:'Energia urządzeń przekracza energię całego domu w tej godzinie — sprawdź liczniki i jednostki'});groups.push({start,net,device,p,pv:Number.isFinite(pv)?pv:null});}
 }
 if(missing.length)bad('Nie można jeszcze rozliczyć planu. Sprawdź wskazane pomiary lub poczekaj na statystyki zamkniętej godziny.',missing);
 for(const c of record.cycles)if(energies[c.id]<Math.max(.005,(c.curve?.kWh||0)*.1))bad('Pomiar nie potwierdza pełnego cyklu urządzenia.',[{entity:c.powerEntity,start:c.start,end:c.end,reason:'Zbyt mała zmierzona energia cyklu'}]);
 const bill=(x,p)=>Math.max(x,0)*p.buy-Math.max(-x,0)*p.sell;let cost=0,additionalImportKWh=0,lostExportKWh=0;
 for(const g of groups){cost+=bill(g.net,g.p)-bill(g.net-g.device,g.p);additionalImportKWh+=Math.max(g.net,0)-Math.max(g.net-g.device,0);lostExportKWh+=Math.max(-g.net+g.device,0)-Math.max(-g.net,0);}
 return {at:now,from,to,method:'hourly_energy',meterSource:record.energyMeters?'encje zapisane w planie':'aktualne powiązania encji — rozliczenie starszego planu',meters,measuredPVKWh:pvComplete?measuredPVKWh:null,predictedPVKWh:record.predictedPVKWh??null,pvWindow:'pierwotnie zapisane godziny planu',predictedCost:(record.executionForecast?.partial?null:record.executionForecast?.cost??record.result.schedule.cost),predictedImportKWh:(record.executionForecast?.partial?null:record.executionForecast?.importKWh??record.result.schedule.additionalImportKWh),predictedLostExportKWh:record.result.schedule.lostExportKWh,measuredCost:cost,error:record.executionForecast?.partial?null:cost-((record.executionForecast?.partial?null:record.executionForecast?.cost??record.result.schedule.cost)),additionalImportKWh,lostExportKWh,deviceKWh:energies,periods:groups.map(g=>({start:g.start,end:g.start+H,netKWh:g.net,deviceKWh:g.device,pvKWh:g.pv,buy:g.p.buy,sell:g.p.sell})),note:'Koszt dodatkowy wykonanych cykli po bilansowaniu godzinowym: zmierzone przyrosty liczników sieci i przebieg mocy urządzeń, przy cenach zapisanych w planie. To odtworzenie pomiarowe, nie pełna faktura ani oszczędność względem nieznanego zwyczaju. Pomiar PV porównujemy w pierwotnym oknie planu; brak pomiaru nie jest zerem.'};
}
