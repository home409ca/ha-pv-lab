import {localParts} from './time.mjs';
import {createHash} from 'node:crypto';
const H=3600000,DAY=86400000;
export const pvStringsDefaults=()=>({enabled:true,todayEntity:'',tomorrowEntity:''});
export function validatePVStrings(raw){
 if(!raw||typeof raw.enabled!=='boolean')throw new Error('Niepoprawne ustawienia PV Strings.');
 for(const key of ['todayEntity','tomorrowEntity'])if(typeof raw[key]!=='string'||raw[key]&&!/^sensor\.[a-z0-9_]+$/.test(raw[key]))throw new Error('Wskaż encje sensor prognozy AC PV Strings albo pozostaw puste pola.');
 if(raw.todayEntity&&raw.todayEntity===raw.tomorrowEntity)throw new Error('Prognozy na dziś i jutro wymagają osobnych encji.');
 return Object.fromEntries(['enabled','todayEntity','tomorrowEntity'].map(k=>[k,raw[k]]));
}
// PV Strings 1.28 plant AC contract. A plain potential_kwh curve is DC:
// neither its entity name nor the unit kWh alone establishes the AC basis.
const acSignature=a=>typeof a?.semantics==='string'&&a.semantics.startsWith('Hardware potential behind the inverter, capped at its rated AC power');
const stamp=value=>typeof value==='string'&&/(Z|[+-]\d\d:\d\d)$/.test(value)?Date.parse(value):NaN;
export function readExperimentalPVStrings(states,settings,config,now){
 const definition=createHash('sha256').update(JSON.stringify([1,settings.todayEntity,settings.tomorrowEntity])).digest('hex').slice(0,20);
 const base={status:'waiting',reason:'Oczekiwanie na prognozy AC PV Strings.',rows:[],entities:[],issues:[],influence:0,basis:'AC',representation:'hourly_kWh',receivedAt:now,definition};
 if(!settings.enabled)return {...base,status:'disabled',reason:'Odczyt PV Strings wyłączony.'};
 const today=localParts(now,config.timezone).date,tomorrow=new Date(Date.parse(today+'T12:00:00Z')+DAY).toISOString().slice(0,10),rows=[],entities=[],issues=[];
 for(const [key,date] of [['todayEntity',today],['tomorrowEntity',tomorrow]]){
  const explicit=settings[key],other=settings[key==='todayEntity'?'tomorrowEntity':'todayEntity'];
  // Plant AC entities contain exactly one local day and completeness metadata.
  // Inverter "remaining" curves also carry AC semantics, but span several days.
  // Never pick the first candidate or override a user's explicit assignment.
  const candidates=explicit?[[explicit,states.get(explicit)]]:[...states].filter(([id,s])=>id!==other&&id.startsWith('sensor.')&&acSignature(s?.attributes)&&Object.hasOwn(s.attributes,'partial')&&Array.isArray(s.attributes.forecast)&&s.attributes.forecast.length>0&&s.attributes.forecast.every(r=>{const t=stamp(r?.datetime);return Number.isFinite(t)&&localParts(t,config.timezone).date===date;}));
  if(candidates.length!==1){issues.push({date,status:'waiting',reason:candidates.length?'Kilka prognoz AC — wskaż encję całej instalacji.':'Brak encji prognozy AC dla tej daty.'});continue;}
  const [entity,s]=candidates[0],a=s?.attributes||{},at=stamp(s?.last_reported||s?.last_updated),fail=(status,reason)=>issues.push({date,entity,status,reason});
  if(!s||['unknown','unavailable'].includes(s.state)){fail('waiting','Encja niedostępna.');continue;}
  if(!acSignature(a)||a.unit_of_measurement!=='kWh'){fail('invalid','Potrzebna jest prognoza AC całej instalacji w kWh, nie potencjał DC ani suma dobowa bez krzywej.');continue;}
  if(a.partial!==false||!Array.isArray(a.unconverted_strings)||a.unconverted_strings.length||!Array.isArray(a.storage_strings)||a.storage_strings.length){fail('invalid','Prognoza AC nie potwierdza pełnej instalacji: partial, nieprzeliczone stringi lub magazyn.');continue;}
  if(!Number.isFinite(at)||at>now+60000||now-at>45*60000){fail('stale','Brak świeżego potwierdzenia krzywej AC (45 min).');continue;}
  const curve=a.forecast;if(!Array.isArray(curve)||!curve.length||curve.length>200){fail('invalid','Brak godzinowej krzywej AC lub zbyt duża odpowiedź.');continue;}
  const parsed=[],seen=new Set();let invalid=false;
  for(const r of curve){const start=stamp(r?.datetime),value=r?.potential_kwh;if(!Number.isFinite(start)||start%H||typeof value!=='number'||!Number.isFinite(value)||value<0||value>config.inverter.limitW/1000+.001||seen.has(start)||localParts(start,config.timezone).date!==date){invalid=true;break;}seen.add(start);parsed.push({start,p50:value,sourceAt:at,entity});}
  if(invalid){fail('invalid','Niepoprawne godziny, wartości, duplikaty, data encji lub limit AC różny od PV Lab.');continue;}
  rows.push(...parsed);entities.push({date,entity,reportedAt:at,hours:parsed.length});
 }
 const status=rows.some(r=>r.start+H>now)?'ready':issues.find(i=>i.status==='invalid')?'invalid':issues.find(i=>i.status==='stale')?'stale':'waiting';
 return {...base,status,reason:status==='ready'?'Prognoza AC do porównań; wpływ na wynik i Auto: 0%.':'Brak aktualnej, pełnej prognozy AC. Sprawdź encje i diagnostykę poniżej.',rows:rows.sort((a,b)=>a.start-b.start),entities,issues,definition};
}
