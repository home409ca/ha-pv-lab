const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const washerFinishChoices=()=>Array.from({length:48},(_,i)=>String(Math.floor(i/2)).padStart(2,'0')+':'+(i%2?'30':'00'));
export function washerFinishHint(time){if(!/^([01]\d|2[0-3]):(00|30)$/.test(time||''))return 'Bez ograniczenia godziny zakończenia.';const [h,m]=time.split(':').map(Number),from=(h*60+m-180+1440)%1440;return 'Koniec '+String(Math.floor(from/60)).padStart(2,'0')+':'+String(from%60).padStart(2,'0')+'–'+time+' · do 3 h na wyjęcie';}
export function washerSelected(request,state){
 if(request?.counts?.pralka>0)return true;
 if(state?.autoSetup?.active||state?.autoWatch?.active)return true;
 const execution=state?.execution;
 return !!(execution&&!execution.finishedAt&&(execution.enabled||execution.monitoring||execution.auto)&&execution.cycles?.some(c=>c.deviceId==='pralka'&&!['completed','not_started'].includes(c.observedStatus)));
}
export function laundryHTML({style,value='',disabled=false,capable=true,open=false,cycles=1,draft='16:00'}){
 const label=cycles>1?'Ostatnie pranie do':'Pranie zakończ do';
 const off=disabled||!capable?'disabled':'',hint=capable?washerFinishHint(value):'Wymagana aplikacja PV Lab 0.15.10 lub nowsza.',attr='data-laundry';
 const button=(action,label,extra='')=>`<button type="button" ${attr} data-finish-action="${action}" ${off} ${extra}>${label}</button>`;
 const note=`<small class="laundry-note" aria-live="polite">${esc(hint)}</small>`;
 const presets=()=>`<div class="laundry-presets">${[['','Bez limitu'],...Array.from({length:5},(_,i)=>{const t=String(14+Math.floor(i/2)).padStart(2,'0')+':'+(i%2?'30':'00');return [t,t];})].map(([time,label])=>button('preset',label,`data-time="${time}" aria-pressed="${value===time}"`)).join('')}${button('toggle','Inna',`aria-expanded="${open}"`)}</div>`;
 const stepper=()=>`<div class="laundry-editor"><div class="laundry-stepper">${button('minus','−','aria-label="Pół godziny wcześniej"')}<output aria-live="polite">${esc(draft)}</output>${button('plus','+','aria-label="Pół godziny później"')}</div><small>${esc(washerFinishHint(draft))}</small><div class="laundry-actions">${button('clear','Bez limitu')}${button('apply','Gotowe')}</div></div>`;
 if(style==='chips')return `<div class="laundry-box"><span class="laundry-label">${label}</span>${presets()}${open?stepper():note}</div>`;
 if(style==='input'||style==='select'){
  const control=style==='input'?`<input ${attr} id="washer-finish-by" type="time" step="1800" value="${esc(value)}" ${off} aria-label="Pralka — zakończ do godziny">`:`<select ${attr} id="washer-finish-by" ${off} aria-label="Pralka — zakończ do godziny"><option value="">Bez limitu</option>${[...washerFinishChoices().filter(t=>t>='14:00'&&t<='16:00'),...washerFinishChoices().filter(t=>t<'14:00'||t>'16:00')].map(time=>`<option value="${time}" ${time===value?'selected':''}>${time}</option>`).join('')}</select>`;
  return `<div class="laundry-box"><label class="laundry-label" for="washer-finish-by">${label}</label><div class="laundry-title">${control}${value?button('clear','Bez limitu'):''}</div>${note}</div>`;
 }
 if(style==='slider'){
  const [h,m]=(value||draft).split(':').map(Number),minutes=h*60+m;
  return `<div class="laundry-box laundry-slider"><div class="laundry-title"><span>${label}</span>${button('limit',value?esc(value):'Bez limitu',`aria-pressed="${!!value}"`)}</div>${value?`<input ${attr} id="washer-finish-range" type="range" min="0" max="1410" step="30" value="${minutes}" ${off} aria-label="Godzina zakończenia prania"><div class="laundry-ticks"><span>00:00</span><span>12:00</span><span>23:30</span></div>`:''}${note}</div>`;
 }
 return `<div class="laundry-compact"><div class="laundry-title"><span>Koniec prania</span>${button('toggle',value?'Do '+esc(value)+' ⌄':'Dodaj godzinę +',`aria-expanded="${open}"`)}</div>${open?stepper():value?note:!capable?note:''}</div>`;
}
export function adjustFinishTime(value,direction){const [h,m]=(washerFinishChoices().includes(value)?value:'16:00').split(':').map(Number),minutes=Math.max(0,Math.min(1410,h*60+m+direction*30));return String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');}
