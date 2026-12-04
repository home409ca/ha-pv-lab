import {actualInterval} from './engine.mjs';
const H=3600000,Q=900000;
export function qualifyHour(samples,start,c,statistic=null,source='statystyki HA'){
 const periods=Array.from({length:4},(_,i)=>actualInterval(samples,start+i*Q,c));
 const measurementReasons=[...new Set(periods.flatMap(p=>p.measurementReasons))],trainingReasons=[...new Set(periods.flatMap(p=>p.reasons))],warnings=[...new Set(periods.flatMap(p=>p.warnings))];
 const fromStatistics=Number.isFinite(statistic)&&statistic>=0&&statistic<=c.inverter.limitW/1000*1.25;
 const integrated=measurementReasons.length===0?periods.reduce((n,p)=>n+p.wh,0)/1000:null;
 const actualKWh=fromStatistics?statistic:integrated;
 return {version:1,start,end:start+H,actualKWh,actualSource:fromStatistics?source:integrated!==null?'całkowanie pomiarów AC':'brak poprawnego pomiaru',fromStatistics,coverage:periods.reduce((n,p)=>n+p.coverage,0)/4,measurementReasons,trainingReasons,warnings,trainEligible:actualKWh!==null&&trainingReasons.length===0};
}
