import {labRecords,sameForecastIssue,experimentSharedHours} from './lab-comparison.js';
import {scoreError} from './report-summary.js';
export function comparisonIndex(d,mode){
 const shared=new Map();for(const id of ['ml','pvstrings','model_consensus'])for(const row of experimentSharedHours(d,id,mode))if(!shared.has(row.start))shared.set(row.start,row);
 return {reports:new Map((d.reports?.hours||[]).filter(r=>r.mode===mode).map(r=>[r.start,r])),lab:new Map(labRecords(d.forecastLab,mode).map(r=>[r.start,r])),shared};
}
export function hourComparison(row,d,providers,underWeight=.5,mode='rolling',index=comparisonIndex(d,mode)){
 const done=row.end<=d.now,current=row.start<=d.now&&row.end>d.now,report=index.reports.get(row.start),partial=d.currentHourProduction;
 const actual=done?(Number.isFinite(report?.actualKWh)?report.actualKWh:null):current&&partial?.start===row.start&&Number.isFinite(partial.kWh)?partial.kWh:null;
 const shared=done?index.shared.get(row.start):null;
 const basis=shared||report;
 const predictions=Object.fromEntries([...providers.map(p=>p.id),'pv_lab'].map(id=>[id,done?(basis?.predictions?.[id]??null):id==='pv_lab'?row.kWh:row.providers.find(p=>p.provider===id)?.kWh??null]));
 const ml=index.lab.get(row.start);predictions.ml=ml?.predictions?.ml?.p50??null;predictions.pvstrings=ml?.predictions?.pvstrings?.p50??null;predictions.model_consensus=ml?.predictions?.model_consensus?.p50??null;
 const comparable=Object.fromEntries(['ml','pvstrings','model_consensus'].map(id=>[id,Number.isFinite(predictions[id])&&(shared?shared.at===ml?.issuedAt:sameForecastIssue(report,ml))]));
 const mlComparable=comparable.ml;
 const scores=Object.entries(predictions).filter(([id,v])=>Number.isFinite(v)&&(!['ml','pvstrings','model_consensus'].includes(id)||comparable[id])).map(([id,p])=>({id,error:actual===null?null:scoreError(actual,p,underWeight)}));
 const best=done&&actual!==null&&scores.length>1?Math.min(...scores.map(s=>s.error)):null,worst=best===null?null:Math.max(...scores.map(s=>s.error));
 const classes=Object.fromEntries(scores.map(s=>[s.id,best===null?'':Math.abs(s.error-best)<1e-6?'forecast-best':worst-best>1e-6&&Math.abs(s.error-worst)<1e-6?'forecast-worst':'']));
 return {mlComparable,comparable,comparisonAt:basis?.at??null,experimentAt:ml?.issuedAt??null,sharedSnapshot:!!shared,actual,partial:current&&actual!==null,through:partial?.through??null,predictions,classes,archived:done,ranked:best!==null,source:done?report?.actualSource:null};
}

export function alignedForecastRows(d,mode){
 const core=(d.config?.providers||[]).filter(p=>p.enabled),records=d.reports?.hours||[],index=comparisonIndex(d,mode);
 return records.filter(r=>r.mode===mode).map(r=>{
  const c=hourComparison({start:r.start,end:r.start+3600000,providers:[]},d,core,.5,mode,index);
  if(!c.sharedSnapshot)return r;
  return {...r,originalAt:r.at,at:c.comparisonAt,sharedSnapshot:true,predictions:{...c.predictions,without_history:c.comparisonAt===r.at?r.predictions.without_history:null},providers:[...core.map(p=>p.id),...Object.entries(c.comparable).filter(([,ok])=>ok).map(([id])=>id)]};
 });
}
