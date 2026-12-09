export const modelMethods=[['ecmwf_ifs025','ECMWF IFS','#eaa169'],['ncep_gfs_global','NOAA GFS','#4cbdca'],['icon_seamless','DWD ICON','#c3a0eb'],['meteofrance_seamless','Météo-France','#efc95e'],['ukmo_seamless','UK Met Office','#90c284'],['ecmwf_aifs025_single','ECMWF AIFS','#ec91b7']].map(([id,name,color])=>['model_'+id,name+' — eksperyment',color]);
import {comparisonCohorts} from './report-summary.js';
// Display-only: no provider registration, forecast weights, planner or Auto dependencies.
const H=3600000;
export const labMethods=[['model_consensus','Własna prognoza PV — mediana modeli','#f6c85f'],['ml','ML — eksperyment','#f28bc4'],['pvstrings','PV Strings — eksperyment AC','#52c9e8'],['weather','Model pogody — eksperyment','#e9d16f'],['nowcast','Korekta bieżąca — eksperyment','#66bfb0'],['band','Przedział niepewności — mediana','#c5a57c'],['memory','Pamięć korekt — eksperyment','#ff9f80'],...modelMethods];
export function labRecords(lab,mode,from='',to='9999'){
 const unique=new Map();for(const r of lab?.comparison||[]){if(r.mode!==mode||r.date<from||r.date>to||!Number.isFinite(r.start)||!Number.isFinite(r.issuedAt)||r.issuedAt>=r.start)continue;const key=r.start,old=unique.get(key);if(!old||r.issuedAt>old.issuedAt)unique.set(key,r);}
 return [...unique.values()].sort((a,b)=>a.start-b.start);
}
export function labSeries(lab,date,mode,unit,visibility,zone){
 const records=labRecords(lab,mode,date,date),factor=unit==='W'?1000:1;
 return labMethods.filter(([id])=>visibility['lab_'+id]===true).map(([id,label,color])=>({id:'lab_'+id,label:label+(unit==='W'?' · średnia godzinowa':''),color,dashed:true,interval:true,maxGapMs:H,points:records.map(r=>({x:r.start+H/2,start:r.start,end:r.start+H,y:Number.isFinite(r.predictions?.[id]?.p50)?r.predictions[id].p50*factor:null,tooltip:label+' · '+new Intl.DateTimeFormat('pl-PL',{timeZone:zone,hour:'2-digit',minute:'2-digit'}).format(r.start)+' · zapis '+new Intl.DateTimeFormat('pl-PL',{timeZone:zone,dateStyle:'short',timeStyle:'short'}).format(r.issuedAt)}))}));
}
export function labLegend(visibility,esc,attribute='data-curve'){
 const control=([id,label,color])=>`<label class="check-label"><input type="checkbox" ${attribute}="lab_${id}" ${visibility['lab_'+id]===true?'checked':''}><i style="background:${color}"></i>${esc(label)}</label>`;return '<div class="legend">'+labMethods.filter(([id])=>(id==='model_consensus'||!id.startsWith('model_'))).map(([id,label,color])=>`<label class="check-label"><input type="checkbox" ${attribute}="lab_${id}" ${visibility['lab_'+id]===true?'checked':''}><i style="background:${color}"></i>${esc(label)}</label>`).join('')+'</div><details data-details-key="model-curves"><summary>Eksperymentalne modele pogody</summary><div class="legend">'+modelMethods.map(control).join('')+'</div></details><p class="hint">Laboratorium: oryginalne zapisy sprzed danej godziny. W kWh — energia pełnej godziny; w W — jej średnia moc. Braki nie są zerami. Przedział pokazujemy jako medianę P50. Wpływ na końcową prognozę i Auto: 0%. Diagnostyka połaci i zużycia domu pozostaje w laboratorium.</p>';
}
export function labAvailability(lab,method,n,models=null){
 if(n)return method==='band'?'Mediana = PV Lab; ten wariant służy ocenie szerokości zakresu.':'Oryginalne prognozy i późniejszy pomiar na tych samych godzinach.';
 if(lab?.enabled===false)return 'Zbieranie eksperymentów jest wyłączone.';
 if(method==='pvstrings')return lab?.pvStrings?.source?.reason||'Potrzebna wcześniejsza prognoza AC PV Strings i późniejszy pomiar tej samej godziny.';
 if(method==='model_consensus')return 'Potrzebne co najmniej dwa świeże modele z promieniowaniem i zapis prognozy przed godziną produkcji. Zakres modeli nie jest przedziałem prawdopodobieństwa.';
 if(method==='ml')return 'Brak wcześniejszej krzywej ML i późniejszego pomiaru dla wspólnej godziny.';
 if(method==='weather')return 'Potrzebna zapisana prognoza zachmurzenia i minimum 20 zgodnych godzin z 7 dni w podobnych warunkach, porze i wyprzedzeniu.';
 if(method==='nowcast')return 'Potrzebne co najmniej 2 poprawne zakończone godziny z ostatnich 4 godzin; wariant dotyczy tylko najbliższych 6 godzin dzisiejszego dnia.';
 if(method==='band')return 'Potrzebne minimum 70 poprawnych godzin z 14 dni, osobno dla trybu i wyprzedzenia. Przedział oceniamy dopiero po zapisaniu go przed produkcją.';
 if(method==='memory')return 'Potrzebne minimum 20 poprawnych godzin z 7 dni w podobnym sezonie, porze słonecznej i wyprzedzeniu.';
 if(models&&!models.settings.enabled)return 'Pobieranie modeli w Pogodzie PV jest wyłączone.';
 if(models?.settings.enabled){const model=models.models.find(r=>'model_'+r.id===method);if(model?.error)return 'Odczyt modelu: '+model.error;if(model?.fresh)return 'Model został odczytany. Czekamy na zapis wariantu przed godziną i późniejszy pomiar produkcji.';}
 return 'Włącz wybrany model w Pogodzie PV. Ocena pojawi się po odczycie modelu przed godziną i po późniejszym pomiarze produkcji.';
}
export function renderLabReport(d,h,mode,from,to){
 const records=labRecords(d.forecastLab,mode,from,to),paired=records.filter(r=>Number.isFinite(r.actual)&&Number.isFinite(r.baseline)&&Number.isFinite(r.predictions?.ml?.p50)),summary=labMethods.filter(([id])=>(id==='model_consensus'||!id.startsWith('model_'))||d.weatherModels?.models.some(m=>m.selected&&'model_'+m.id===id)||records.some(r=>Number.isFinite(r.predictions?.[id]?.p50))).map(([id,label])=>{const matched=records.filter(r=>Number.isFinite(r.actual)&&Number.isFinite(r.baseline)&&Number.isFinite(r.predictions?.[id]?.p50)&&Math.max(r.actual,r.baseline,r.predictions[id].p50)>=.02),n=matched.length,mae=key=>n?matched.reduce((s,r)=>s+Math.abs(r.actual-key(r)),0)/n:null;return `<tr><td>${h.esc(label)}</td><td>${n}</td><td>${h.n(mae(r=>r.predictions[id].p50),3)} kWh</td><td>${h.n(mae(r=>r.baseline),3)} kWh</td><td>${h.esc(labAvailability(d.forecastLab,id,n,d.weatherModels))}</td></tr>`;}).join('');
 const day=[...new Set(records.map(r=>r.date))].at(-1),series=day?labSeries(d.forecastLab,day,mode,'kWh',Object.fromEntries(labMethods.map(([id])=>['lab_'+id,true])),d.config.timezone):[];
 if(day){const rows=records.filter(r=>r.date===day);series.unshift({label:'PV Lab zapisane',color:'#bcf46b',maxGapMs:H,points:rows.map(r=>({x:r.start+H/2,y:r.baseline}))},{label:'Produkcja',color:'#72b8ff',maxGapMs:H,points:rows.map(r=>({x:r.start+H/2,y:r.actual}))});}
 return h.card('Laboratorium a produkcja','Eksperymenty, bez udziału w końcowej prognozie i Auto. Ten sam tryb oceny i zakres dat co powyżej.',`<p class="hint">${mode==='day_ahead'?'Plan na jutro':'Prognoza bieżąca sprzed godziny'}. Błąd każdej metody porównujemy z PV Lab wyłącznie na tych samych godzinach z pomiarem. Poszczególne metody mogą mieć różne pokrycie, więc to nie wspólny ranking dostawców. Błąd w tej tabeli to zwykły średni błąd bezwzględny (MAE), bez kar 100%/50%. Niższa wartość jest lepsza. Pomijamy nocne zera, gdy pomiar i obie prognozy są poniżej 0,02 kWh. Zero wspólnych godzin oznacza brak podstaw do oceny, a nie zerowy błąd. Nie odtwarzamy wcześniejszych prognoz z nowych odczytów.</p>${d.forecastLab?.readiness?.[mode]?`<p class="hint">Zapisane zakończone godziny z pomiarem: ${d.forecastLab.readiness[mode].measured}. Do uczenia korekt dopuszczone: ${d.forecastLab.readiness[mode].qualified}; z zapisaną prognozą zachmurzenia: ${d.forecastLab.readiness[mode].withWeather}. Oczyszczona baza domu z pomiaru: ${d.forecastLab.readiness[mode].baseMeasured??0} godzin. Powody pominięcia w uczeniu: ${h.esc(Object.entries(d.forecastLab.readiness[mode].reasons||{}).map(([reason,n])=>reason+': '+n).join('; ')||'brak nowych oznaczeń')}. Starsze godziny bez szczegółowej kwalifikacji: ${d.forecastLab.readiness[mode].legacy??0}. Pomiar energii może wystarczyć do oceny ML, ale własne korekty wymagają też poprawnej mocy, napięcia, statusu i niezerowej prognozy. To inne warunki niż dostępność krzywej ML.</p>`:''}<div class="table-scroll"><table><thead><tr><th>Model</th><th>Wspólne godziny</th><th>Średni błąd modelu</th><th>Błąd PV Lab na tych samych godzinach</th><th>Co oznacza wynik / dlaczego brak?</th></tr></thead><tbody>${summary}</tbody></table></div>${day?`<h3>Ostatni zapisany dzień: ${h.esc(day)}</h3>`+'<p class="hint">Wykres dotyczy ostatniego zapisanego dnia w wybranym zakresie. Punkt to energia całej godziny. Linia PV Lab to wcześniejsza prognoza, produkcja to pomiar, a pozostałe linie to wcześniejsze warianty. Kreski i przerwy oznaczają brak zapisu. Ocena tabeli obejmuje cały wybrany zakres, nie tylko ten dzień.</p>'+h.plot(series.filter(s=>s.points.some(p=>Number.isFinite(p.y))),{unit:'kWh',hourRanges:true,max:Math.max(.1,...series.flatMap(s=>s.points).filter(p=>Number.isFinite(p.y)).map(p=>p.y))*1.12}):'<p class="hint">Brak zapisanych prognoz w tym zakresie. Dane pojawią się po ich otrzymaniu i zakończeniu godziny.</p>'}<details><summary>Godziny i oryginalne zapisy (${records.length})</summary><div class="table-scroll"><table><thead><tr><th>Godzina</th><th>Zapis</th><th>Produkcja</th><th>PV Lab</th>${labMethods.map(([,label])=>`<th>${h.esc(label)}</th>`).join('')}</tr></thead><tbody>${[...records].reverse().map(r=>`<tr><td>${h.date(r.start)} → ${h.date(r.start+H)}</td><td>${h.date(r.issuedAt)}</td><td>${h.n(r.actual,3)} kWh</td><td>${h.n(r.baseline,3)} kWh</td>${labMethods.map(([id])=>`<td>${h.n(r.predictions?.[id]?.p50,3)} kWh</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`);
}

export const sameForecastIssue=(report,experiment)=>Number.isFinite(report?.at)&&report.at===experiment?.issuedAt;
export function mlSharedHours(d,mode,from='',to='9999'){return experimentSharedHours(d,'ml',mode,from,to);}
export function experimentSharedHours(d,method,mode,from='',to='9999'){
 const ml=new Map(labRecords(d.forecastLab,mode,from,to).map(r=>[r.start,r]));
 return (d.reports?.hours||[]).flatMap(r=>{
  const experiment=ml.get(r.start);if(r.mode!==mode||r.date<from||r.date>to||!Number.isFinite(r.actualKWh)||r.actualKWh<0||!Number.isFinite(experiment?.predictions?.[method]?.p50))return [];
  const ids=[...new Set(experiment.providers||r.providers||[])].filter(id=>id!=='pv_lab'&&id!=='ml'&&id!=='pvstrings'),captured=experiment.providerPredictions;
  // Legacy target-hour equality alone does not establish a common forecast issuance.
  if(!captured&&(!sameForecastIssue(r,experiment)))return [];
  const predictions={...(captured||r.predictions),pv_lab:experiment.baseline,[method]:experiment.predictions[method].p50};
  if(!['pv_lab',method,...ids].every(id=>Number.isFinite(predictions[id])&&predictions[id]>=0))return [];
  return [{...r,at:experiment.issuedAt,issued:{...experiment.providerIssued,pv_lab:experiment.issuedAt,[method]:experiment.predictions[method].sourceAt??experiment.issuedAt},providers:[...ids,method],predictions}];
 });
}
export function mlCohortStatus(d,mode,from='',to='9999'){
 const rows=new Map((d.reports?.hours||[]).filter(r=>r.mode===mode&&r.date>=from&&r.date<=to&&Number.isFinite(r.actualKWh)).map(r=>[r.start,r]));
 const candidates=labRecords(d.forecastLab,mode,from,to).filter(r=>rows.has(r.start)&&Number.isFinite(r.predictions?.ml?.p50));
 return {measured:candidates.length,aligned:mlSharedHours(d,mode,from,to).length,differentIssue:candidates.filter(r=>!r.providerPredictions&&!sameForecastIssue(rows.get(r.start),r)).length};
}
export function mlSharedCohorts(d,mode,from,to,underWeight=.5){
 return comparisonCohorts(mlSharedHours(d,mode,from,to),{hourly:true,days:d.reports?.days||[],underWeight});
}

// Two independent display samples: adding a new model never shortens the
// established providers' sample. All members of each sample share every hour.
export function forecastErrorGroups(d,mode,from,to){
 const ids=['pv_lab',...(d.config?.providers||[]).filter(p=>p.enabled).map(p=>p.id)],base=(d.reports?.hours||[]).filter(r=>r.mode===mode&&r.date>=from&&r.date<=to&&Number.isFinite(r.actualKWh)&&ids.every(id=>Number.isFinite(r.predictions?.[id]))),ml=mlSharedHours(d,mode,from,to).filter(r=>ids.every(id=>Number.isFinite(r.predictions?.[id])));
 const own=experimentSharedHours(d,'model_consensus',mode,from,to).filter(r=>ids.every(id=>Number.isFinite(r.predictions?.[id])));
 const ps=experimentSharedHours(d,'pvstrings',mode,from,to).filter(r=>ids.every(id=>Number.isFinite(r.predictions?.[id])));
 return [[false,base,ids,null],[true,ml,[...ids,'ml'],'ml'],[false,ps,[...ids,'pvstrings'],'pvstrings'],[false,own,[...ids,'model_consensus'],'model_consensus']].map(([withML,rows,members,experiment])=>{const dates=[...new Set(rows.map(r=>r.date))].sort();return {withML,experiment,from:dates[0]||null,to:dates.at(-1)||null,days:dates.length,hours:rows.length,scores:members.map(id=>({id,n:rows.length,mae:rows.length?rows.reduce((n,r)=>n+Math.abs(r.actualKWh-r.predictions[id]),0)/rows.length:null})).filter(s=>s.n).sort((a,b)=>a.mae-b.mae)};});
}
