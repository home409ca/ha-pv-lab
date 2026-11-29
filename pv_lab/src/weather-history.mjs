// Read-only historical projection. Never reevaluates forecasts with today's model.
const H=3600000;
export const weatherBuckets=['1–6','6–24','24–48','48+'];
export function weatherHistoryDay(records,pending,settingsContext,sources,date,bucket='1–6',requestedContext='',now=Date.now()){
 if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date+'T00:00:00Z'))||new Date(date+'T00:00:00Z').toISOString().slice(0,10)!==date)throw new Error('Wybierz poprawny dzień pogody.');
 if(!weatherBuckets.includes(bucket))throw new Error('Wybierz dostępne wyprzedzenie prognozy pogody.');
 if(typeof requestedContext!=='string'||requestedContext&&!/^[a-f0-9]{24}$/.test(requestedContext))throw new Error('Niepoprawna konfiguracja archiwum pogody.');
 const all=[...records,...Object.values(pending)].filter(r=>r.date===date&&r.bucket===bucket&&typeof r.context==='string'&&Number.isFinite(r.start)&&Number.isFinite(r.fetchedAt)&&r.fetchedAt<r.start&&r.sources&&typeof r.sources==='object'),contexts=[...new Set(all.map(r=>r.context))].map(id=>{const rows=all.filter(r=>r.context===id);return {id,current:id===settingsContext,from:Math.min(...rows.map(r=>r.fetchedAt)),to:Math.max(...rows.map(r=>r.fetchedAt))};}).sort((a,b)=>b.to-a.to),context=requestedContext||(contexts.some(r=>r.current)?settingsContext:contexts[0]?.id)||null;
 const unique=new Map();for(const r of all.filter(r=>r.context===context)){const old=unique.get(r.start);if(!old||r.fetchedAt>old.fetchedAt||r.fetchedAt===old.fetchedAt&&(r.settledAt||0)>(old.settledAt||0))unique.set(r.start,r);}
 const rows=[...unique.values()].sort((a,b)=>a.start-b.start).map(r=>({start:r.start,end:r.start+H,fetchedAt:r.fetchedAt,settledAt:r.settledAt??null,complete:r.start+H<=now&&Number.isFinite(r.settledAt)&&r.settledAt<=now,actual:r.actual||{},reference:r.reference||{},sources:r.sources,sourceTimes:r.sourceTimes||{}})),ids=[...new Set(rows.flatMap(r=>Object.keys(r.sources)))].filter(id=>id!=='weather.pv_lab'&&!id.startsWith('weather.pv_lab_'));
 return {schema:1,date,bucket,context,contexts,asOf:now,readOnly:true,sources:ids.map(id=>({id,name:sources[id]?.info?.name||id})),rows};
}
