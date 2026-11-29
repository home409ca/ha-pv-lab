import {H,convert} from './weather-data.mjs';

export const preferredWeatherSources=['weather.imgw_prognoza_podleszany','weather.mielec'];
export const rainEntities=[
 ['sensor.mielec_intensywnosc_opadow','Opad całkowity — intensywność','total'],
 ['sensor.mielec_opad','Opad — suma lub licznik','amount'],
 ['sensor.mielec_intensywnosc_opadow_deszczu','Deszcz — intensywność','rain'],
 ['sensor.mielec_intensywnosc_opadow_sniegu','Śnieg — intensywność','snow']
];
const rateUnits=['mm/h','in/h'],amountUnits=['mm','in','cm'];
export function rainInventory(states){
 return rainEntities.map(([id,label,kind])=>{const e=states.get(id),a=e?.attributes||{},unit=a.unit_of_measurement||null,raw=typeof e?.state==='string'&&e.state.trim()!==''?Number(e.state):NaN,value=convert(raw,unit,'precipitation'),mode=rateUnits.includes(unit)?'rate':amountUnits.includes(unit)&&a.state_class==='total_increasing'?'counter':null;
 const usable=Number.isFinite(value)&&mode!==null&&['total','amount'].includes(kind);
 return {id,label,kind,present:!!e,unit,value:Number.isFinite(value)?raw:null,mode,stateClass:a.state_class||null,reportedAt:Date.parse(e?.last_reported||e?.last_updated)||null,usable,
  note:!e?'Brak encji w HA':!Number.isFinite(value)?'Brak poprawnej wartości lub obsługiwanej jednostki':kind==='snow'?'Osobny wskaźnik śniegu; nie potwierdzono równoważnika wodnego. Nie dodajemy go do opadu całkowitego.':kind==='rain'?'Składowa opadu; nie dodajemy jej ponownie do opadu całkowitego.':!mode?'Nieznany okres sumowania. Sama jednostka mm nie potwierdza licznika.':'Możliwy pomiar regionalny. Pochodzenie i montaż wymagają potwierdzenia.'};
 });
}

// The rate is held until its next Recorder change. Counter increments are
// attributed only between two known readings no more than 15 minutes apart.
// Resets, gaps, unsupported units and partial hours never become dry hours.
export function weatherRainHours(rows,mode,start,end,unit=null){
 let lastUnit=unit;
 const points=rows.map(r=>{lastUnit=r.attributes?.unit_of_measurement||lastUnit;const raw=typeof r.state==='string'&&r.state.trim()!==''?Number(r.state):NaN;return {at:Date.parse(r.last_updated||r.last_changed),value:convert(raw,lastUnit,'precipitation'),unit:lastUnit};}).filter(p=>Number.isFinite(p.at)).sort((a,b)=>a.at-b.at),hours=new Map();
 for(let i=0;i<points.length;i++){
  const p=points[i],next=points[i+1];if(!Number.isFinite(p.value)||!(mode==='rate'?rateUnits:amountUnits).includes(p.unit))continue;
  const rawEnd=next?.at??(mode==='rate'?end:p.at),a=Math.max(start,p.at),b=Math.min(end,rawEnd);
  if(b<=a)continue;
  if(mode==='counter'&&(!next||!Number.isFinite(next.value)||next.unit!==p.unit||rawEnd-p.at>15*60000||next.value<p.value))continue;
  for(let t=Math.floor(a/H)*H;t<b;t+=H){const length=Math.min(t+H,b)-Math.max(t,a),r=hours.get(t)||{amount:0,coverage:0};r.amount+=mode==='rate'?p.value*length/H:(next.value-p.value)*length/(rawEnd-p.at);r.coverage+=length;hours.set(t,r);}
 }
 return [...hours].filter(([t,r])=>t>=start&&t+H<=end&&r.coverage>=.95*H).map(([start,r])=>({start,value:r.amount,coverage:r.coverage/H,unit:'mm'}));
}
