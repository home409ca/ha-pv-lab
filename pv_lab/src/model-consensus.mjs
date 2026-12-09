// Experimental median of independently calculated model AC curves. Not a forecast weight.
export function modelConsensus(curves,now){
 const byHour=new Map();
 for(const [id,source] of Object.entries(curves||{})){
  if(!Number.isFinite(source.at)||source.at>now||now-source.at>8*3600000)continue;
  for(const row of source.rows||[]){if(!Number.isFinite(row.start)||row.start<now||!Number.isFinite(row.p50)||row.p50<0)continue;const group=byHour.get(row.start)||new Map();group.set(id,row.p50);byHour.set(row.start,group);}
 }
 return [...byHour].filter(([,values])=>values.size>=2).map(([start,values])=>{const sorted=[...values.values()].sort((a,b)=>a-b),mid=Math.floor(sorted.length/2);return {start,p50:sorted.length%2?sorted[mid]:(sorted[mid-1]+sorted[mid])/2,low:sorted[0],high:sorted.at(-1),members:[...values.keys()].sort(),count:values.size};}).sort((a,b)=>a.start-b.start);
}
