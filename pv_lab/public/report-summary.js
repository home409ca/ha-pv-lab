// The signed error and absolute error suffice to recover both error directions.
export function riskError(s,underWeight=.5){return Math.max(0,(s.absErrorKWh+(s.biasKWh||0))/2)+underWeight*Math.max(0,(s.absErrorKWh-(s.biasKWh||0))/2);}
export function scoreError(actual,predicted,underWeight=.5){return predicted>=actual?predicted-actual:(actual-predicted)*underWeight;}
// A timestamp identifies one measured hour per mode, including the repeated DST hour.
export function commonHourRows(records){
 const unique=new Map();
 for(const row of records){
  const ids=[...new Set(['pv_lab',...(row.providers||[])])].sort();
  if(!Number.isFinite(row.start)||!Number.isFinite(row.actualKWh)||row.actualKWh<0||Number.isFinite(row.at)&&row.at>row.start||!ids.every(id=>Number.isFinite(row.predictions?.[id])&&row.predictions[id]>=0))continue;
  const key=row.mode+'|'+row.start,old=unique.get(key);
  if(!old||(row.at??0)>(old.at??0))unique.set(key,{...row,providers:ids.filter(id=>id!=='pv_lab')});
 }
 return [...unique.values()];
}
export function comparisonCohorts(records,{hourly=false,days=[],underWeight=.5}={}){
 const cohorts={};
 const merge=(key,id,s)=>{const x=(cohorts[key]??={})[id]??={n:0,actualKWh:0,forecastKWh:0,absErrorKWh:0,biasKWh:0,squaredError:0,dailyN:0,dailyAbsErrorKWh:0};for(const k of Object.keys(x))x[k]+=Number.isFinite(s[k])?s[k]:k==='biasKWh'?(s.forecastKWh||0)-(s.actualKWh||0):0;};
 if(hourly){
  const groups=new Map(),expected=new Map(days.map(d=>[d.mode+'|'+d.date,d.expectedHours]));
  for(const row of commonHourRows(records)){
   const ids=['pv_lab',...row.providers].sort(),cohort=ids.join('|');
   for(const id of ids){const e=row.predictions[id]-row.actualKWh;merge(cohort,id,{n:1,actualKWh:row.actualKWh,forecastKWh:row.predictions[id],absErrorKWh:Math.abs(e),biasKWh:e,squaredError:e*e});}
   const key=row.mode+'|'+row.date+'|'+cohort,group=groups.get(key)||{ids,cohort,rows:[],expected:expected.get(row.mode+'|'+row.date)};group.rows.push(row);groups.set(key,group);
  }
  // Recompute from selected hours; a complete cached day must not promote a partial selection.
  for(const group of groups.values())if(group.expected>0&&group.rows.length===group.expected){
   const actual=group.rows.reduce((n,r)=>n+r.actualKWh,0);
   for(const id of group.ids){const score=cohorts[group.cohort][id];score.dailyN++;score.dailyAbsErrorKWh+=Math.abs(group.rows.reduce((n,r)=>n+r.predictions[id],0)-actual);}
  }
 }else for(const r of records)for(const [key,scores] of Object.entries(r.cohorts||{}))for(const [id,s] of Object.entries(scores))merge(key,id,s);
 for(const scores of Object.values(cohorts))for(const s of Object.values(scores)){s.overKWh=Math.max(0,(s.absErrorKWh+s.biasKWh)/2);s.underKWh=Math.max(0,(s.absErrorKWh-s.biasKWh)/2);s.riskErrorKWh=riskError(s,underWeight);}
 return cohorts;
}
