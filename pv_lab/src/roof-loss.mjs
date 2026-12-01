import {solarHour} from './clear-sky.mjs';
import {quantile} from './lab-models.mjs';
// Diagnostic only. Sources and AC/DC bases never share a percentile.
export function roofLossMap(channels,c,now=Date.now(),geometryMatches=true){
 return {at:now,geometryMatches,influence:0,roofs:c.strings.map(s=>{
  const channel=channels.find(ch=>ch.id===s.id),groups=new Map();let excluded=0;
  if(geometryMatches&&channel)for(const r of channel.records){if(r.quality!=='valid'||!r.bright||!Number.isFinite(r.clear)||r.clear<.05||!Number.isFinite(r.kWh)||r.kWh<0||r.at+3600000>now){excluded++;continue;}const month=Number(r.date.slice(5,7)),key=month+'|'+r.solar,group=groups.get(key)||{month,hour:r.solar,values:[],dates:new Set(),years:new Set()};group.values.push(r.kWh/r.clear);group.dates.add(r.date);group.years.add(r.date.slice(0,4));groups.set(key,group);}
  const cells=[...groups.values()].map(g=>{const ready=g.dates.size>=3,ratio=ready?quantile(g.values,.9):null;return {month:g.month,hour:g.hour,n:g.values.length,days:g.dates.size,years:g.years.size,ratio,deficitPercent:ratio===null?null:100*(1-ratio),ready};}).sort((a,b)=>a.month-b.month||a.hour-b.hour);
  return {id:s.id,name:s.name||s.id,basis:channel?.basis||null,estimated:channel?.estimated===true,source:channel?.source||null,excluded,cells};
 })};
}
export function liveRoofLoss(records,context,c,now){
 const rows=records.filter(r=>r.context===context&&r.mode==='rolling'&&r.trainEligible===true);
 return roofLossMap(c.strings.map(s=>({id:s.id,basis:'DC',estimated:false,source:'laboratorium — jasna pogoda w zapisanej prognozie',records:rows.map(r=>({at:r.start,date:r.date,solar:Math.floor(Number.isFinite(r.solarHour)?r.solarHour:solarHour(r.start+1800000,c.location.longitude||0)),kWh:r.roofs?.[s.id]?.dc,clear:r.roofs?.[s.id]?.reference,bright:r.weather?.cloud==='clear',quality:'valid'}))})),c,now);
}
