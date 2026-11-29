import {comparisonCohorts} from './report-summary.js';
// Display-only: no provider registration, forecast weights, planner or Auto dependencies.
const H=3600000;
export const labMethods=[['ml','ML — eksperyment','#f28bc4'],['weather','Model pogody — eksperyment','#e9d16f'],['nowcast','Korekta bieżąca — eksperyment','#66bfb0'],['band','Przedział niepewności — mediana','#c5a57c']];
export function labRecords(lab,mode,from='',to='9999'){
 const unique=new Map();for(const r of lab?.comparison||[]){if(r.mode!==mode||r.date<from||r.date>to||!Number.isFinite(r.start)||!Number.isFinite(r.issuedAt)||r.issuedAt>=r.start)continue;const key=r.start,old=unique.get(key);if(!old||r.issuedAt>old.issuedAt)unique.set(key,r);}
 return [...unique.values()].sort((a,b)=>a.start-b.start);
}
export function labSeries(lab,date,mode,unit,visibility,zone){
 const records=labRecords(lab,mode,date,date),factor=unit==='W'?1000:1;
 return labMethods.filter(([id])=>visibility['lab_'+id]===true).map(([id,label,color])=>({id:'lab_'+id,label:label+(unit==='W'?' · średnia godzinowa':''),color,dashed:true,interval:true,maxGapMs:H,points:records.map(r=>({x:r.start+H/2,start:r.start,end:r.start+H,y:Number.isFinite(r.predictions?.[id]?.p50)?r.predictions[id].p50*factor:null,tooltip:label+' · '+new Intl.DateTimeFormat('pl-PL',{timeZone:zone,hour:'2-digit',minute:'2-digit'}).format(r.start)+' · zapis '+new Intl.DateTimeFormat('pl-PL',{timeZone:zone,dateStyle:'short',timeStyle:'short'}).format(r.issuedAt)}))}));
}
export function labLegend(visibility,esc,attribute='data-curve'){
 return '<div class="legend">'+labMethods.map(([id,label,color])=>`<label class="check-label"><input type="checkbox" ${attribute}="lab_${id}" ${visibility['lab_'+id]===true?'checked':''}><i style="background:${color}"></i>${esc(label)}</label>`).join('')+'</div><p class="hint">Laboratorium: oryginalne zapisy sprzed danej godziny. W kWh — energia pełnej godziny; w W — jej średnia moc. Braki nie są zerami. Przedział pokazujemy jako medianę P50. Wpływ na końcową prognozę i Auto: 0%. Diagnostyka połaci i zużycia domu pozostaje w laboratorium.</p>';
}
export function renderLabReport(d,h,mode,from,to){
 const records=labRecords(d.forecastLab,mode,from,to),paired=records.filter(r=>Number.isFinite(r.actual)&&Number.isFinite(r.baseline)&&Number.isFinite(r.predictions?.ml?.p50)),summary=labMethods.map(([id,label])=>{const matched=records.filter(r=>Number.isFinite(r.actual)&&Number.isFinite(r.baseline)&&Number.isFinite(r.predictions?.[id]?.p50)),n=matched.length,mae=key=>n?matched.reduce((s,r)=>s+Math.abs(r.actual-key(r)),0)/n:null;return `<tr><td>${h.esc(label)}</td><td>${n}</td><td>${h.n(mae(r=>r.predictions[id].p50),3)} kWh</td><td>${h.n(mae(r=>r.baseline),3)} kWh</td></tr>`;}).join('');
 const day=[...new Set(records.map(r=>r.date))].at(-1),series=day?labSeries(d.forecastLab,day,mode,'kWh',Object.fromEntries(labMethods.map(([id])=>['lab_'+id,true])),d.config.timezone):[];
 if(day){const rows=records.filter(r=>r.date===day);series.unshift({label:'PV Lab zapisane',color:'#bcf46b',maxGapMs:H,points:rows.map(r=>({x:r.start+H/2,y:r.baseline}))},{label:'Produkcja',color:'#72b8ff',maxGapMs:H,points:rows.map(r=>({x:r.start+H/2,y:r.actual}))});}
 return h.card('Laboratorium a produkcja','Eksperymenty, bez udziału w końcowej prognozie i Auto. Ten sam tryb oceny i zakres dat co powyżej.',`<p class="hint">${mode==='day_ahead'?'Plan na jutro':'Prognoza bieżąca sprzed godziny'}. Błąd każdej metody porównujemy z PV Lab wyłącznie na tych samych godzinach z pomiarem. Poszczególne metody mogą mieć różne pokrycie, więc to nie wspólny ranking dostawców. Nie odtwarzamy wcześniejszych prognoz z nowych odczytów.</p><div class="table-scroll"><table><thead><tr><th>Model</th><th>Wspólne godziny</th><th>Średni błąd modelu</th><th>Błąd PV Lab na tych samych godzinach</th></tr></thead><tbody>${summary}</tbody></table></div>${day?`<h3>Ostatni zapisany dzień: ${h.esc(day)}</h3>`+h.plot(series,{unit:'kWh',hourRanges:true,max:Math.max(.1,...series.flatMap(s=>s.points).filter(p=>Number.isFinite(p.y)).map(p=>p.y))*1.12}):'<p class="hint">Brak zapisanych prognoz w tym zakresie. Dane pojawią się po ich otrzymaniu i zakończeniu godziny.</p>'}<details><summary>Godziny i oryginalne zapisy (${records.length})</summary><div class="table-scroll"><table><thead><tr><th>Godzina</th><th>Zapis</th><th>Produkcja</th><th>PV Lab</th>${labMethods.map(([,label])=>`<th>${h.esc(label)}</th>`).join('')}</tr></thead><tbody>${[...records].reverse().map(r=>`<tr><td>${h.date(r.start)} → ${h.date(r.start+H)}</td><td>${h.date(r.issuedAt)}</td><td>${h.n(r.actual,3)} kWh</td><td>${h.n(r.baseline,3)} kWh</td>${labMethods.map(([id])=>`<td>${h.n(r.predictions?.[id]?.p50,3)} kWh</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`);
}

export function mlSharedHours(d,mode,from='',to='9999'){
 const ml=new Map(labRecords(d.forecastLab,mode,from,to).map(r=>[r.start,r]));
 return (d.reports?.hours||[]).filter(r=>r.mode===mode&&r.date>=from&&r.date<=to&&Number.isFinite(r.actualKWh)&&Number.isFinite(ml.get(r.start)?.predictions?.ml?.p50)&&['pv_lab',...(r.providers||[])].every(id=>Number.isFinite(r.predictions?.[id]))).map(r=>({...r,providers:[...(r.providers||[]),'ml'],predictions:{...r.predictions,ml:ml.get(r.start).predictions.ml.p50}}));
}
export function mlSharedCohorts(d,mode,from,to,underWeight=.5){
 const records=mlSharedHours(d,mode,from,to),cohorts=comparisonCohorts(records,{hourly:true,underWeight}),days=(d.reports?.days||[]).filter(r=>r.mode===mode&&r.date>=from&&r.date<=to);
 for(const [key,scores] of Object.entries(cohorts)){const ids=key.split('|');for(const day of days){const rows=records.filter(r=>r.date===day.date&&['pv_lab',...r.providers].sort().join('|')===key);if(!day.expectedHours||rows.length!==day.expectedHours)continue;const actual=rows.reduce((n,r)=>n+r.actualKWh,0);for(const id of ids){scores[id].dailyN++;scores[id].dailyAbsErrorKWh+=Math.abs(rows.reduce((n,r)=>n+r.predictions[id],0)-actual);}}}
 return cohorts;
}

// Two independent display samples: adding a new model never shortens the
// established providers' sample. All members of each sample share every hour.
export function forecastErrorGroups(d,mode,from,to){
 const ids=['pv_lab',...(d.config?.providers||[]).filter(p=>p.enabled).map(p=>p.id)],base=(d.reports?.hours||[]).filter(r=>r.mode===mode&&r.date>=from&&r.date<=to&&Number.isFinite(r.actualKWh)&&ids.every(id=>Number.isFinite(r.predictions?.[id]))),ml=mlSharedHours(d,mode,from,to).filter(r=>ids.every(id=>Number.isFinite(r.predictions?.[id])));
 return [[false,base,ids],[true,ml,[...ids,'ml']]].map(([withML,rows,members])=>{const dates=[...new Set(rows.map(r=>r.date))].sort();return {withML,from:dates[0]||null,to:dates.at(-1)||null,days:dates.length,hours:rows.length,scores:members.map(id=>({id,n:rows.length,mae:rows.length?rows.reduce((n,r)=>n+Math.abs(r.actualKWh-r.predictions[id]),0)/rows.length:null})).filter(s=>s.n).sort((a,b)=>a.mae-b.mae)};});
}
