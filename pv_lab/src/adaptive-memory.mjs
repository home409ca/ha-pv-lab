import {dayBounds} from '../public/presentation.js';
import {quantile,H,DAY,horizonKey} from './lab-models.mjs';
import {solarHour} from './clear-sky.mjs';
import {localParts} from './time.mjs';
const season=t=>{const d=new Date(t);return (Date.UTC(2000,d.getUTCMonth(),d.getUTCDate())-Date.UTC(2000,0,1))/DAY;};
const distance=(a,b,period)=>Math.min(Math.abs(a-b),period-Math.abs(a-b));
export function memoryFactor(records,{context,mode,start,issuedAt,config}){
 const lead=(start-issuedAt)/H,solar=solarHour(start+H/2,config.location.longitude||0);
 const rows=records.filter(r=>r.context===context&&r.mode===mode&&r.trainEligible===true&&Number.isFinite(r.actual)&&r.actual>=0&&r.baseline>=.05&&r.issuedAt<r.start&&r.settledAt<=issuedAt&&r.start+H<=issuedAt&&issuedAt-r.start<90*DAY&&horizonKey(r.leadHours)===horizonKey(lead)&&distance(season(r.start),season(start),366)<=45&&distance(r.solarHour??solarHour(r.start+H/2,config.location.longitude||0),solar,24)<=1.5);
 const days=new Set(rows.map(r=>r.date)).size,ready=rows.length>=20&&days>=7&&lead>=0&&lead<=72;
 if(!ready)return {ready:false,factor:1,n:rows.length,days,halfLifeDays:21};
 const ratios=rows.map(r=>({value:Math.max(.25,Math.min(2,r.actual/r.baseline)),weight:2**(-(issuedAt-r.start)/(21*DAY))})).sort((a,b)=>a.value-b.value),total=ratios.reduce((n,r)=>n+r.weight,0);let sum=0,median=1;for(const r of ratios){sum+=r.weight;if(sum>=total/2){median=r.value;break;}}
 const strength=Math.min(1,rows.length/60)*Math.min(1,days/21),factor=1+strength*(Math.max(.75,Math.min(1.15,median))-1);
 return {ready:true,factor,median,spread:quantile(ratios.map(r=>r.value),.9)-quantile(ratios.map(r=>r.value),.1),n:rows.length,days,weight:strength,halfLifeDays:21};
}
export function memoryView(records,context,c,now){
 const date=localParts(now,c.timezone).date,tomorrow=new Date(Date.parse(date+'T12:00Z')+DAY).toISOString().slice(0,10),bounds=dayBounds(tomorrow,c.timezone),starts=Array.from({length:(bounds[1]-bounds[0])/H},(_,i)=>bounds[0]+i*H);
 return {influence:0,version:1,halfLifeDays:21,rows:starts.map(start=>({start,...memoryFactor(records,{context,mode:'day_ahead',start,issuedAt:now,config:c})})).filter(r=>r.n>0)};
}
