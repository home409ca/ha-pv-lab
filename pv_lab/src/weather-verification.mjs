import {temperatureReferences,temperatureSettings,temperatureModes,weatherMeasurement,temperatureRankComparison} from './weather-temperature.mjs';
import {H,DAY,convert} from './weather-data.mjs';
import {localParts} from './time.mjs';
import {weatherRainHours} from './weather-rain.mjs';
export const calendarModes={two_days:'Dwa dni wcześniej · do 20:00',day_ahead:'Dzień wcześniej · do 20:00',today:'Aktualna w tym dniu · przed godziną',morning:'Rano tego dnia · do 08:00',afternoon:'Po południu tego dnia · do 14:00'};
const cutoffCache=new Map();
const shifted=(date,n)=>new Date(Date.parse(date+'T12:00:00Z')+n*DAY).toISOString().slice(0,10);
export function weatherCutoff(start,mode,zone){
 if(!calendarModes[mode])throw new Error('Niepoprawna wersja prognozy pogody.');if(mode==='today')return start;
 const date=shifted(localParts(start,zone).date,mode==='two_days'?-2:mode==='day_ahead'?-1:0),hour=mode==='morning'?'08':mode==='afternoon'?'14':'20',key=zone+'|'+date+'|'+hour;
 if(cutoffCache.has(key))return cutoffCache.get(key);
 for(let t=Date.parse(date+'T00:00:00Z')-12*H;t<Date.parse(date+'T00:00:00Z')+36*H;t+=H){const p=localParts(t,zone);if(p.date===date&&p.hour===hour){if(cutoffCache.size>1000)cutoffCache.clear();cutoffCache.set(key,t);return t;}}
 throw new Error('Nie można określić czasu prognozy.');
}
export function ingestWeatherSnapshot(days,snapshot,zone,now=Date.now()){
 if(!snapshot?.source?.id||!Array.isArray(snapshot.rows)||snapshot.usableHourly===false||!Number.isFinite(snapshot.at))return new Set();const changed=new Set(),id=snapshot.source.id,at=snapshot.at,fetchDate=localParts(at,zone).date,byAccumulation=new Map(),byRadiation=new Map();for(const row of snapshot.rows){if(Number.isFinite(row.accumulationStart)&&!byAccumulation.has(row.accumulationStart))byAccumulation.set(row.accumulationStart,row);if(Number.isFinite(row.radiationStart)&&!byRadiation.has(row.radiationStart))byRadiation.set(row.radiationStart,row);}
 for(const row of snapshot.rows){const start=row.start;if(!Number.isFinite(start)||start<=at||start<now-92*DAY||start>now+8*DAY)continue;const date=localParts(start,zone).date,day=days.get(date)||{schema:1,date,forecasts:{},measurements:{}};
 for(const mode of Object.keys(calendarModes)){const cutoff=weatherCutoff(start,mode,zone),requiredDate=shifted(date,mode==='two_days'?-2:mode==='day_ahead'?-1:0);if(fetchDate!==requiredDate||at>cutoff||at>=start||['morning','afternoon'].includes(mode)&&start<cutoff)continue;const key=mode+':'+start,record=day.forecasts[key]||{start,date,mode,sources:{},sourceTimes:{}},old=record.sourceTimes[id];if(old?.fetchedAt>=at)continue;
 const values={...row.values};for(const param of ['precipitation','radiation','probability']){const candidate=(param==='radiation'?byRadiation:byAccumulation).get(start);values[param]=candidate?.values[param]??null;}
 record.sources[id]=values;record.sourceTimes[id]={fetchedAt:at,issuedAt:row.issuedAt??null,model:snapshot.source.model||null,family:snapshot.source.family||null};day.forecasts[key]=record;changed.add(date);}
 if(changed.has(date))days.set(date,day);
 }return changed;
}
const stamp=v=>typeof v==='number'?(v<1e12?v*1000:v):Date.parse(v);
export function weatherHistoryMeans(rows,param,start,end,unit=null){
 let lastUnit=unit;const points=rows.map(r=>{lastUnit=r.attributes?.unit_of_measurement||lastUnit;const raw=typeof r.state==='string'&&r.state.trim()!==''?Number(r.state):NaN;return {at:Date.parse(r.last_updated||r.last_changed),value:convert(raw,lastUnit,param),unit:lastUnit};}).filter(p=>Number.isFinite(p.at)).sort((a,b)=>a.at-b.at),hours=new Map();
 for(let i=0;i<points.length;i++){const p=points[i],a=Math.max(start,p.at),b=Math.min(end,points[i+1]?.at??end);if(!Number.isFinite(p.value)||b<=a)continue;for(let t=Math.floor(a/H)*H;t<b;t+=H){const length=Math.min(t+H,b)-Math.max(t,a),r=hours.get(t)||{sum:0,coverage:0,unit:p.unit};r.sum+=p.value*length;r.coverage+=length;hours.set(t,r);}}
 return [...hours].filter(([t,r])=>t>=start&&t+H<=end&&r.coverage>=.95*H).map(([start,r])=>({start,value:r.sum/r.coverage,coverage:r.coverage/H,unit:r.unit}));
}
export class WeatherVerification{
 constructor(store){this.store=store;this.days=new Map();this.status={busy:false,at:null,error:null,hours:0};this.nextAttempt=0;this.imported=false;this.temperatureImported=false;}
 async init(now=Date.now()){try{const state=await this.store.read('weather-verification.json',{});this.imported=state.migrated===true&&state.calendarVersion===2;this.temperatureImported=state.temperatureVersion===1;this.status={...this.status,...state.status,busy:false};for(const f of await this.store.files())if(/^weather-calendar-\d{4}-\d{2}-\d{2}\.json$/.test(f.name)&&Date.parse(f.name.slice(17,27)+'T12:00:00Z')>=now-92*DAY){const day=await this.store.read(f.name,null);if(day?.schema!==1||!day.forecasts||!day.measurements)throw new Error('archive');this.days.set(day.date,day);}}catch{this.readOnly=true;this.status.error='Błąd archiwum weryfikacji pogody. Pliki zachowano.';}return this;}
 async save(changed){if(this.readOnly)return;for(const date of changed)await this.store.atomic('weather-calendar-'+date+'.json',this.days.get(date));await this.store.atomic('weather-verification.json',{schema:1,calendarVersion:2,temperatureVersion:this.temperatureImported?1:0,migrated:this.imported,status:this.status});}
 async capture(snapshot,zone,now=Date.now()){if(this.readOnly)return;const changed=ingestWeatherSnapshot(this.days,snapshot,zone,now);if(changed.size)await this.save(changed);}
 async refresh(ha,settings,config,now=Date.now(),force=false,days=7){
 if(this.readOnly||this.status.busy||(!settings.enabled&&!force)||!force&&now<this.nextAttempt)return;this.nextAttempt=now+H;this.status={...this.status,busy:true,error:null};const changed=new Set();if(!this.temperatureImported&&!force)days=Math.max(days,7);try{
 if(!this.imported||force){const logs=await this.store.loadJournalSnapshot('weather-forecast',this.imported?days:Math.max(7,days)),byDigest=new Map();for(const raw of logs.sort((a,b)=>a.at-b.at)){let snapshot=raw;if(raw.rows&&raw.digest)byDigest.set(raw.digest,raw);else if(raw.reusesEarlierSnapshot&&byDigest.has(raw.digest))snapshot={...byDigest.get(raw.digest),at:raw.at};for(const date of ingestWeatherSnapshot(this.days,snapshot,config.timezone,now))changed.add(date);}this.imported=true;}
 const allowed=['temperature','humidity','pressure','dewPoint','cloud','windSpeed','radiation'],refs=[...Object.entries({...settings.references,temperature:temperatureReferences(settings).home}).filter(([p,r])=>allowed.includes(p)&&(p!=='radiation'||r.quantity==='GHI')),['temperature',temperatureReferences(settings).parcel]].filter(([p,r],i,a)=>a.findIndex(([q,s])=>p===q&&r.entity===s.entity)===i),ids=[...new Set(refs.map(([,r])=>r.entity))],metadataIds=[...new Set([...ids,...(settings.references.precipitation?[settings.references.precipitation.entity]:[])])],metadata=metadataIds.length?await ha.metadata(metadataIds):[],rawUnits=new Map(metadata.map(m=>[m.statistic_id,m.unit_of_measurement])),units=new Map(metadata.filter(m=>m.has_mean===true).map(m=>[m.statistic_id,m.unit_of_measurement])),valid=ids.filter(id=>units.has(id)),end=Math.floor(now/H)*H,start=end-days*DAY;
 const result=valid.length?await ha.websocket({type:'recorder/statistics_during_period',statistic_ids:valid,start_time:new Date(start).toISOString(),end_time:new Date(end).toISOString(),period:'hour',types:['mean']}):{};let hours=0;const unavailable=[];
 for(const [param,ref] of refs){if(!units.has(ref.entity)){unavailable.push(ref.entity+' — brak godzinowych średnich');continue;}for(const row of result[ref.entity]||[]){const at=stamp(row.start),to=stamp(row.end),value=convert(row.mean,units.get(ref.entity),param);if(!Number.isFinite(at)||at%H||at<start||at+H>end||Number.isFinite(to)&&to-at!==H||!Number.isFinite(value))continue;const date=localParts(at,config.timezone).date,day=this.days.get(date)||{schema:1,date,forecasts:{},measurements:{}},values=day.measurements[at]||{};values[ref.entity]={value,param,entity:ref.entity,unit:units.get(ref.entity),basis:'hourly_mean',source:'statistics',knownAt:now};day.measurements[at]=values;this.days.set(date,day);changed.add(date);hours++;}}
 // Recorder history fills recent gaps, without replacing authoritative hourly statistics.
 const recent=Math.max(start,end-(force?days:2)*DAY),historyIds=[...refs,...(settings.references.precipitation?[["precipitation",settings.references.precipitation]]:[])].filter(([p,ref])=>{for(let t=recent;t<end;t+=H){const d=this.days.get(localParts(t,config.timezone).date);if(!d?.measurements[t]?.[ref.entity])return true;}return false;});
 if(historyIds.length&&typeof ha.request==='function')try{const result=await ha.request('/history/period/'+new Date(recent).toISOString()+'?end_time='+encodeURIComponent(new Date(end).toISOString())+'&filter_entity_id='+encodeURIComponent(historyIds.map(([,r])=>r.entity).join(','))+'&significant_changes_only=0');if(Array.isArray(result))for(const [param,ref] of historyIds){const series=result.find(a=>Array.isArray(a)&&a[0]?.entity_id===ref.entity);if(!series){if(param==='precipitation')unavailable.push(ref.entity+' — brak szczegółowej historii opadu');continue;}if(series.length>100000){unavailable.push(ref.entity+' — za dużo szczegółów; wybierz krótszy zakres');continue;}for(const point of (param==='precipitation'?weatherRainHours(series,ref.mode,recent,end,rawUnits.get(ref.entity)):weatherHistoryMeans(series,param,recent,end,units.get(ref.entity)))){const date=localParts(point.start,config.timezone).date,day=this.days.get(date)||{schema:1,date,forecasts:{},measurements:{}},values=day.measurements[point.start]||{};if(values[ref.entity]?.source==='statistics')continue;values[ref.entity]={value:point.value,param,entity:ref.entity,unit:point.unit,basis:param==='precipitation'?'hourly_sum':'hourly_mean',source:'recorder_history',coverage:point.coverage,knownAt:now};day.measurements[point.start]=values;this.days.set(date,day);changed.add(date);hours++;}}}catch(e){unavailable.push('Historia szczegółowa: '+e.message);}
 this.temperatureImported=true;this.status={busy:false,at:now,hours,error:unavailable.length?unavailable.join('; '):null};await this.save(changed);
 }catch(e){this.status={...this.status,busy:false,error:e.message};try{await this.save(changed);}catch{}}finally{this.status.busy=false;}
 for(const [date] of this.days)if(Date.parse(date+'T12:00:00Z')<now-92*DAY)this.days.delete(date);
 }
 day(date,mode,settings,now=Date.now(),temperatureReference='home'){
 const originalSettings=settings;settings=temperatureSettings(settings,temperatureReference);
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date||'')||!Number.isFinite(Date.parse(date+'T00:00:00Z'))||new Date(date+'T00:00:00Z').toISOString().slice(0,10)!==date)throw new Error('Niepoprawny dzień pogody.');if(!calendarModes[mode])throw new Error('Niepoprawna wersja prognozy pogody.');const day=this.days.get(date),rows=Object.values(day?.forecasts||{}).filter(r=>r.mode===mode).sort((a,b)=>a.start-b.start).map(r=>{const actual={},reference={};for(const [p,ref] of Object.entries(settings.references)){const value=weatherMeasurement(day,r.start,p,ref);if(value){actual[p]=value.value;reference[p]={...ref,basis:value.basis,measurementSource:value.source,knownAt:value.knownAt};}}return {...r,temperatureMeasurements:Object.fromEntries(Object.entries(temperatureReferences(originalSettings)).map(([key,ref])=>[key,weatherMeasurement(day,r.start,'temperature',ref)?.value??null])),end:r.start+H,fetchedAt:Math.max(...Object.values(r.sourceTimes).map(t=>t.fetchedAt)),actual,reference,complete:r.start+H<=now};}),ids=[...new Set(rows.flatMap(r=>Object.keys(r.sources)))];return {schema:2,temperatureReference,temperatureModes,temperatureReferenceInfo:settings.references.temperature,temperatureComparison:temperatureRankComparison(this.days,mode,originalSettings,now),date,mode,bucket:calendarModes[mode],context:null,contexts:[],asOf:now,readOnly:true,sources:ids.map(id=>({id,name:id})),rankings:this.rankings(mode,settings,now),intraday:this.intraday(date,settings,now),rows};
 }
 intraday(date,settings,now){
  const day=this.days.get(date),records=Object.values(day?.forecasts||{}),morning=records.filter(r=>r.mode==='morning'),afternoon=new Map(records.filter(r=>r.mode==='afternoon').map(r=>[r.start,r])),ids=[...new Set(morning.flatMap(r=>Object.keys(r.sources)))],comparison={};
  for(const [param,ref] of Object.entries(settings.references)){
   const candidates=ids.filter(id=>morning.some(r=>Number.isFinite(r.sources[id]?.[param]))&&[...afternoon.values()].some(r=>Number.isFinite(r.sources[id]?.[param])));
   const paired=morning.filter(r=>r.start+H<=now&&weatherMeasurement(day,r.start,param,ref)!==null&&candidates.every(id=>Number.isFinite(r.sources[id]?.[param])&&Number.isFinite(afternoon.get(r.start)?.sources[id]?.[param])));
   comparison[param]=candidates.map(id=>{let a=0,b=0;for(const r of paired){const actual=weatherMeasurement(day,r.start,param,ref).value;a+=Math.abs(r.sources[id][param]-actual);b+=Math.abs(afternoon.get(r.start).sources[id][param]-actual);}return {id,n:paired.length,morningMAE:paired.length?a/paired.length:null,afternoonMAE:paired.length?b/paired.length:null,confirmed:ref.confirmed===true};});
  }
  return {hours:{morning:'08:00',afternoon:'14:00'},scores:comparison,rows:morning.filter(r=>afternoon.has(r.start)).map(r=>({start:r.start,morning:r.sources,afternoon:afternoon.get(r.start).sources,morningTimes:r.sourceTimes,afternoonTimes:afternoon.get(r.start).sourceTimes,actual:Object.fromEntries(Object.entries(settings.references).flatMap(([p,ref])=>{const v=weatherMeasurement(day,r.start,p,ref);return v?[[p,v.value]]:[];}))}))};
 }
 rankings(mode,settings,now){
 const rows=[];for(const day of this.days.values())for(const r of Object.values(day.forecasts)){if(r.mode!==mode||r.start+H>now||r.start<now-90*DAY)continue;rows.push({day,r});}
 const output={};for(const [param,ref] of Object.entries(settings.references)){const ids=[...new Set(rows.flatMap(({r})=>Object.keys(r.sources).filter(id=>Number.isFinite(r.sources[id]?.[param]))))],paired=rows.filter(({day,r})=>weatherMeasurement(day,r.start,param,ref)!==null&&ids.every(id=>Number.isFinite(r.sources[id]?.[param])));output[param]=ids.map(id=>{let abs=0,bias=0;for(const {day,r} of paired){const e=r.sources[id][param]-weatherMeasurement(day,r.start,param,ref).value;abs+=Math.abs(e);bias+=e;}return {id,n:paired.length,days:new Set(paired.map(x=>x.day.date)).size,mae:paired.length?abs/paired.length:null,bias:paired.length?bias/paired.length:null,verifiedReference:ref.confirmed===true};}).sort((a,b)=>(a.mae??Infinity)-(b.mae??Infinity));}return output;
 }
 referenceAt(start,settings,zone,now=Date.now()){
  if(start+H>now)return null;
  const day=this.days.get(localParts(start,zone).date),ref=temperatureReferences(settings)[settings.temperatureReference||'mean'],m=weatherMeasurement(day,start,'temperature',ref);
  return m&&m.knownAt<=now?{value:m.value,reference:{...ref,basis:m.basis,knownAt:m.knownAt,measurementSource:m.source}}:null;
 }
 chartHistory(zone,now=Date.now()){
  const rows=[];for(const day of this.days.values()){
   if(Date.parse(day.date+'T12:00:00Z')<now-4*DAY)continue;
   const records=Object.values(day.forecasts||{}),starts=[...new Set(records.map(r=>r.start))];
   for(const start of starts){if(start+H>now)continue;const sources={},sourceTimes={};
    // Choose only an original forecast known before this hour, never a later revision.
    for(const record of records.filter(r=>r.start===start))for(const [id,values] of Object.entries(record.sources||{})){
     const time=record.sourceTimes?.[id];if(!Number.isFinite(time?.fetchedAt)||time.fetchedAt>=start||Number.isFinite(time.issuedAt)&&time.issuedAt>=start)continue;
     if(!sourceTimes[id]||time.fetchedAt>sourceTimes[id].fetchedAt){sources[id]=values;sourceTimes[id]={...time,mode:record.mode};}
    }
    if(Object.keys(sources).length)rows.push({start,sources,sourceTimes});
   }
  }return {mode:'latest_before_hour',rows:rows.sort((a,b)=>a.start-b.start)};
 }
 referenceSeries(settings,now=Date.now()){const refs=temperatureReferences(settings),rows=[];for(const day of this.days.values())for(const start of Object.keys(day.measurements)){const at=Number(start);if(at+H>now||at<now-3*DAY)continue;rows.push({start:at,actual:Object.fromEntries(Object.entries(settings.references).map(([param,ref])=>[param,weatherMeasurement(day,at,param,ref)?.value??null])),...Object.fromEntries(Object.entries(refs).map(([key,ref])=>[key,weatherMeasurement(day,at,'temperature',ref)?.value??null]))});}return {refs,rows:rows.sort((a,b)=>a.start-b.start)};}
 async export(){try{const days=[];for(const file of await this.store.files())if(/^weather-calendar-\d{4}-\d{2}-\d{2}\.json$/.test(file.name))days.push(await this.store.read(file.name,null));return {schema:1,status:this.status,days};}catch{return {schema:1,status:this.status,error:'Nie można odczytać całego archiwum weryfikacji; pliki zachowano.'};}}
 overview(settings,now=Date.now()){return {dates:[...this.days.keys()].filter(d=>Date.parse(d+'T00:00:00Z')<=now).sort(),status:this.status,modes:calendarModes};}
}
