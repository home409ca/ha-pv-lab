import {dayBounds} from '../public/presentation.js';
import {localParts,DAY} from './time.mjs';
const H=3600000,valid=x=>Number.isFinite(x)&&x>=0;
const shift=(date,n)=>new Date(Date.parse(date+'T12:00:00Z')+n*DAY).toISOString().slice(0,10);
function comparison(report){
 const score=report?.paired?.pv_lab;
 if(!score?.n||!valid(score.actualKWh)||!valid(score.forecastKWh))return null;
 return {hours:score.n,expectedHours:report.expectedHours,complete:score.n===report.expectedHours,forecastKWh:score.forecastKWh,actualKWh:score.actualKWh,differenceKWh:score.actualKWh-score.forecastKWh};
}
function observed(date,zone,whole,report){
 const [begin,end]=dayBounds(date,zone),expected=(end-begin)/H,rows=[];
 for(let t=begin;t<end;t+=H){const row=whole.get(t);if(row&&row.length===5&&row.every(Number.isFinite)&&row.slice(1).every(v=>v>=0))rows.push(row);}
 const complete=rows.length===expected,reportComplete=report?.expectedHours>0&&report.actualHours===report.expectedHours&&valid(report.actualSum);
 return {expectedHours:expected,hours:rows.length,complete,pvKWh:complete?rows.reduce((n,r)=>n+r[2],0):reportComplete?report.actualSum:null,houseKWh:complete?rows.reduce((n,r)=>n+r[1],0):null,availableKWh:complete?rows.reduce((n,r)=>n+Math.max(0,r[2]-r[1]),0):null,importKWh:complete?rows.reduce((n,r)=>n+r[3],0):null,exportKWh:complete?rows.reduce((n,r)=>n+r[4],0):null,pvSource:complete?'statystyki energii AC':reportComplete?'raport energii AC — godziny produkcyjne':null};
}
function uncertainty(day){
 const rows=day.rows.filter(r=>!r.past),ids=[...new Set(rows.flatMap(r=>Object.keys(r.providerKWh||{})))],sums=[];
 for(const id of ids){if(rows.length&&rows.every(r=>valid(r.providerKWh?.[id])||r.night))sums.push(rows.reduce((n,r)=>n+(r.providerKWh?.[id]??0),0));}
 const ready=valid(day.pvKWh)&&sums.length>=2;
 return {kind:ready?'providers':'missing',lower:ready?Math.min(day.pvKWh,...sums):null,upper:ready?Math.max(day.pvKWh,...sums):null,providers:sums.length,hoursWithHistoricalBand:rows.filter(r=>r.uncertainty?.kind==='history').length};
}
export function buildDaySummary({outlook,forecast,reports,wholeHourRows=[],dailyFinal={},zone,now=Date.now()}){
 const today=localParts(now,zone).date,byDay=new Map(),whole=new Map(wholeHourRows.map(r=>[r[0],r]));
 for(const report of reports?.days||[])byDay.set(report.mode+'|'+report.date,report);
 const upcoming=(outlook?.days||[]).map(day=>{
  const isToday=day.date===today,actual=isToday&&valid(forecast.actualTodayKWh)?forecast.actualTodayKWh:null,remaining=day.pvKWh,total=isToday?(actual!==null&&valid(remaining)?actual+remaining:null):remaining,reserved=day.reservedKWh;
  return {date:day.date,scope:isToday?'remaining':'full_day',from:isToday?now:dayBounds(day.date,zone)[0],until:dayBounds(day.date,zone)[1],pvKWh:remaining,houseKWh:day.houseKWh,reservedKWh:reserved,demandKWh:valid(day.houseKWh)&&valid(reserved)?day.houseKWh+reserved:null,availableKWh:day.availableKWh,totalPVKWh:total,actualPVSoFarKWh:actual,actualPVThrough:isToday&&actual!==null?dailyFinal[today]?.at??null:null,uncertainty:uncertainty(day),houseSources:[...new Set(day.rows.filter(r=>!r.past).flatMap(r=>r.houseSources||[]))],complete:day.complete,missing:[...(!valid(day.pvKWh)?['prognozy PV']:[]),...(!valid(day.houseKWh)?['prognozy domu']:[]),...(!valid(reserved)?['profilu zatwierdzonego cyklu']:[])],stale:outlook.stale,comparison:comparison(byDay.get('day_ahead|'+day.date)),pvHours:day.rows.filter(r=>!r.past&&valid(r.pvKWh)).length,expectedHours:day.rows.filter(r=>!r.past).length};
 });
 const previous=[];
 for(let n=1;n<=7;n++){
  const date=shift(today,-n),dayAhead=byDay.get('day_ahead|'+date),rolling=byDay.get('rolling|'+date),actual=observed(date,zone,whole,[dayAhead,rolling].find(r=>r?.expectedHours>0&&r.actualHours===r.expectedHours)||dayAhead||rolling);
  if(!dayAhead&&!rolling&&!actual.hours)continue;
  previous.push({date,actual,comparisons:{day_ahead:comparison(dayAhead),rolling:comparison(rolling)}});
 }
 return {version:1,at:now,upcoming,previous,scope:'remaining_or_full_local_day',forecastAt:outlook?.forecastAt??null,houseAt:outlook?.houseAt??null};
}
