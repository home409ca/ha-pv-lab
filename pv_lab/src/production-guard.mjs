import {localParts,sunPosition} from './time.mjs';
const M=60000,H=60*M,Q=15*M;
// Review-only risk scenario. Never feeds production calibration, Energy or ML.
export function productionGuard(published,samples,c,now){
 const from=now-H,date=localParts(now,c.timezone).date,maxGap=c.quality.maxGapSeconds*1000,cache=new Map(),versions=published.filter(p=>p.at<=now&&p.at>=from-6*H).sort((a,b)=>b.at-a.at);
 const reference=start=>{if(cache.has(start))return cache.get(start);let found=null;for(const p of versions){if(p.at>start||start-p.at>6*H)continue;const r=p.rows?.find(r=>r.start===start);if(Number.isFinite(r?.staticWh)&&r.staticWh>=0){found={wh:r.staticWh,at:p.at};break;}}cache.set(start,found);return found;};
 const good=s=>s.snowFresh===true&&!s.imported&&!s.historyUnverified&&Number.isFinite(s.power)&&s.power>=0&&s.power<=c.inverter.limitW*1.25&&c.quality.normalStatuses.includes(s.status)&&s.voltageFlag==='normal';
 const points=samples.filter(s=>s.at>=from-maxGap&&s.at<=now).sort((a,b)=>a.at-b.at);let duration=0,actualWh=0,expectedWh=0;
 for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i];if(!good(a)||!good(b)||b.at<=a.at||b.at-a.at>maxGap)continue;
  for(let t=Math.max(from,a.at);t<b.at;){const start=Math.floor(t/Q)*Q,end=Math.min(b.at,start+Q),r=reference(start);if(r&&sunPosition((t+end)/2,c.location)?.elevation>=5){const dt=end-t;duration+=dt;actualWh+=(a.power+b.power)/2*dt/H;expectedWh+=r.wh*4*dt/H;}t=end;}
 }
 const last=points.at(-1),fresh=!!last&&good(last)&&now-last.at<=maxGap,ratio=expectedWh>0?actualWh/expectedWh:null,eligible=fresh&&duration>=57*M&&expectedWh>=200,active=eligible&&ratio<=.35;
 return {version:1,at:now,date,from,through:last?.at??null,coveredMinutes:duration/M,actualKWh:actualWh/1000,expectedKWh:expectedWh/1000,reference:'oryginalna prognoza po kalibracji, przed korektami bieżącymi; znana przed kwadransem',ratio,fresh,eligible,active,factor:active?Math.max(0,Math.min(1,ratio)):1,severe:active&&ratio<=.2,reason:active?'Produkcja znacznie poniżej prognozy — ostrożna ocena wykonania planu. Nie jest to rozpoznanie śniegu.':!eligible?'Brak pełnej godziny wiarygodnych pomiarów i wcześniejszych prognoz — bez nowej korekty.':'Brak dużego niedoboru produkcji w ostatniej godzinie.'};
}
export function guardedReviewForecast(f,guard,c,now){
 if(!guard?.active)return f;
 const cap=r=>{if(r.start+Q<=now||localParts(r.start,c.timezone).date!==guard.date||!Number.isFinite(r.staticWh))return r;return {...r,wh:Math.min(r.wh,r.staticWh*guard.factor)};};
 return {...f,fullRows:f.fullRows.map(cap),rows:f.rows?.map(cap),executionGuard:guard};
}
// Review at least once in the 20-to-15-minute notice window, then at 5-minute
// intervals if still movable. A late restart never bypasses the 15-minute lock.
export function executionReviewDue(e,now){
 if(!e?.enabled||e.mode==='fixed')return false;
 const pending=e.cycles.filter(c=>c.status==='pending'),last=e.lastReviewAt||0;if(!pending.length)return false;
 return now-last>=30*M||pending.some(c=>c.start-now>15*M&&c.start-now<=20*M&&now-last>=M&&(!e.lastCheck?.preflight||now-e.lastCheck.at>=5*M));
}
