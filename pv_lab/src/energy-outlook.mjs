import {dayBounds} from '../public/presentation.js';
import {localParts,sunPosition} from './time.mjs';
import {empiricalBand,horizonKey} from './lab-models.mjs';
import {deviceCurve} from './optimizer.mjs';
import {runningWh} from './appliance-live.mjs';
const H=3600000,Q=900000,DAY=24*H,valid=x=>Number.isFinite(x)&&x>=0;

export function reservedEnergy(state,activity,start,end,now){
 const e=state?.execution;if(!e||state.cancelledAt)return {kWh:0,cycles:0,unknown:false};
 let wh=0,cycles=0;
 for(const c of e.cycles||[]){
  if(!['pending','dispatching','sent','uncertain'].includes(c.status)||['completed','not_started'].includes(c.observedStatus)||c.end<=start||c.start>=end)continue;
  const active=activity?.devices?.find(d=>d.powerEntity===c.powerEntity&&d.running);
  if(c.observedStatus==='running'||active&&c.start<=now)continue; // Already counted in the house forecast.
  cycles++;
  const entries=(e.plannerInput?.entries||[]).filter(x=>typeof x.id==='string'),entry=[...entries].sort((a,b)=>b.id.length-a.id.length).find(x=>(c.key||c.id)===x.id||(c.key||c.id)?.startsWith(x.id+'_'));
  if(!entry||!Number.isFinite(c.start)||!Number.isFinite(c.end)||c.end<=c.start||entry.profileId&&!e.library?.profiles?.some(p=>p.id===entry.profileId))return {kWh:null,cycles,unknown:true};
  try{const curve=deviceCurve(entry,e.library||{profiles:[]}),energy=runningWh({...curve,start:c.start,end:c.end,currentW:0},Math.max(start,c.start),Math.min(end,c.end));if(!valid(energy))return {kWh:null,cycles,unknown:true};wh+=energy;}catch{return {kWh:null,cycles,unknown:true};}
 }
 return {kWh:wh/1000,cycles,unknown:false};
}

function coverageOfBand(records,context,mode,lead,now){
 const rows=records.filter(r=>r.context===context&&r.mode===mode&&r.trainEligible&&r.issuedAt<r.start&&r.settledAt<=now&&r.start+H<=now&&r.start>=now-60*DAY&&horizonKey(r.leadHours)===horizonKey(lead)&&valid(r.actual)&&valid(r.predictions?.band?.p10)&&valid(r.predictions?.band?.p90));
 return {n:rows.length,days:new Set(rows.map(r=>r.date)).size,coverage:rows.length?rows.filter(r=>r.actual>=r.predictions.band.p10&&r.actual<=r.predictions.band.p90).length/rows.length:null};
}

export function buildEnergyOutlook({forecast,houseForecast,config,executionState=null,activity=null,records=[],context=null,now=Date.now()}){
 const zone=config.timezone,pv=new Map([...(forecast.rows||[]),...(forecast.fullRows||[])].map(r=>[r.start,r])),house=new Map((houseForecast?.rows||[]).map(r=>[r.start,r])),today=localParts(now,zone).date,dates=Array.from({length:7},(_,i)=>new Date(Date.parse(today+'T12:00:00Z')+i*DAY).toISOString().slice(0,10));
 const bandCache=new Map(),validationCache=new Map();
 const staleAfter=Math.max(30,2*(config.forecastRefreshMinutes||15))*60000,sourceTimes=(forecast.details||[]).map(d=>d.receivedAt).filter(Number.isFinite),sourceAt=sourceTimes.length?Math.min(...sourceTimes):null,stale=sourceAt===null||sourceAt>now+60000||now-sourceAt>staleAfter,days=[];
 for(const date of dates){const [begin,end]=dayBounds(date,zone),rows=[];
  for(let start=begin;start<end;start+=H){const finish=start+H,from=Math.max(start,now);if(finish<=now){rows.push({start,end:finish,past:true});continue;}
   let pvWh=0,houseWh=0,pvOK=true,houseOK=true;const providerWh=new Map(),parts=[];
   for(let at=start;at<finish;at+=Q){const length=Math.max(0,Math.min(finish,at+Q)-Math.max(from,at));if(!length)continue;const fraction=length/Q,sun=sunPosition(at+Q/2,config.location),r=pv.get(at)||(sun&&sun.elevation<=0?{wh:0,night:true}:null),b=house.get(at);if(!r||!valid(r.wh))pvOK=false;else pvWh+=r.wh*fraction;if(!b||!valid(b.wh))houseOK=false;else houseWh+=b.wh*fraction;parts.push({r,fraction,houseSource:b?.source});}
   const ids=[...new Set(parts.flatMap(({r})=>(r?.sources||[]).map(s=>s.provider)))];
   if(pvOK)for(const id of ids){let sum=0,ok=true;for(const {r,fraction} of parts){const s=r.sources?.find(s=>s.provider===id),factor=r.staticWh>0?r.wh/r.staticWh:r.wh===0?0:null;if(!valid(s?.correctedWh)||factor===null){ok=false;break;}sum+=Math.min(config.inverter.limitW/4,s.correctedWh*factor)*fraction;}if(ok)providerWh.set(id,sum/1000);}
   const pvKWh=pvOK?pvWh/1000:null,houseKWh=houseOK?houseWh/1000:null,reservation=reservedEnergy(executionState,activity,from,finish,now),reservedKWh=reservation.kWh,availableKWh=pvKWh!==null&&houseKWh!==null&&reservedKWh!==null?Math.max(0,pvKWh-houseKWh-reservedKWh):null;
   const lead=Math.max(0,(start-now)/H),mode=date===today?'rolling':'day_ahead',bandKey=mode+'|'+horizonKey(lead),eligible=pvKWh>=.05&&start>=now&&lead<=72&&context;
   if(eligible&&!bandCache.has(bandKey))bandCache.set(bandKey,empiricalBand(records,1,context,mode,lead,now));const ratioBand=eligible?bandCache.get(bandKey):null,band=ratioBand?{...ratioBand,p10:ratioBand.p10*pvKWh,p90:ratioBand.p90*pvKWh}:null,spread=[...providerWh.values()],limit=config.inverter.limitW/1000*(finish-from)/H;
   let lower=null,upper=null,kind='missing',label='Brak oceny niepewności';
   if(band){lower=Math.min(pvKWh,Math.max(0,band.p10));upper=Math.min(limit,Math.max(pvKWh,band.p90));kind='history';label='Zakres historycznych błędów';}
   else if(pvKWh!==null&&spread.length>=2){lower=Math.min(pvKWh,...spread);upper=Math.max(pvKWh,...spread);kind='providers';label=pvKWh>=.05&&(upper-lower)/pvKWh>.5?'Duża rozbieżność dostawców':'Rozbieżność dostawców';}
   if(band&&!validationCache.has(bandKey))validationCache.set(bandKey,coverageOfBand(records,context,mode,lead,now));
   const uncertainty={kind,label,lower,upper,samples:band?.n||0,days:band?.days||0,providers:spread.length,validation:band?validationCache.get(bandKey):null};
   rows.push({start,end:finish,from,partial:from>start,past:false,pvKWh,houseKWh,reservedKWh,availableKWh,lowerAvailableKWh:lower!==null&&houseKWh!==null&&reservedKWh!==null?Math.max(0,lower-houseKWh-reservedKWh):null,uncertainty,providerKWh:Object.fromEntries(providerWh),night:parts.every(({r})=>r?.night===true||r?.wh===0&&sunPosition(r.start+Q/2,config.location)?.elevation<=0),reservedCycles:reservation.cycles,houseSources:[...new Set(parts.map(p=>p.houseSource).filter(Boolean))],stale});
  }
  const future=rows.filter(r=>!r.past),sum=key=>future.length&&future.every(r=>valid(r[key]))?future.reduce((n,r)=>n+r[key],0):null;
  days.push({date,rows,pvKWh:sum('pvKWh'),houseKWh:sum('houseKWh'),availableKWh:sum('availableKWh'),reservedKWh:sum('reservedKWh'),complete:future.length>0&&future.every(r=>r.pvKWh!==null&&r.houseKWh!==null&&r.reservedKWh!==null)});
 }
 return {version:1,at:now,forecastAt:forecast.calculatedAt,houseAt:houseForecast?.at||null,sourceAt,stale,scope:'remaining_hour_after_house_and_approved_cycles',days};
}
