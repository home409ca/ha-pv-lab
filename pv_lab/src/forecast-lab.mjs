import {modelConsensus} from './model-consensus.mjs';
import {pvStringsDefaults,validatePVStrings,readExperimentalPVStrings} from './experimental-pvstrings.mjs';
import {liveRoofLoss} from './roof-loss.mjs';
import {measurementStates} from './execution-measurements.mjs';
import {loadKey as measuredLoadKey} from './optimizer-settings.mjs';
import {memoryFactor,memoryView} from './adaptive-memory.mjs';
import {coverage} from './forecast.mjs';
import {createHash} from 'node:crypto';
import {experimentDefaults,validateExperiment,readExperimentalML,readWeatherObservation,parseWeatherForecast} from './experimental-ml.mjs';
import {H,DAY,weatherFactor,empiricalBand,integral,loadTemperatureModel,predictLoad,summarizeExperiment,roofDiagnostics} from './lab-models.mjs';
import {qualifyHour} from './measurement-quality.mjs';
import {localParts,sunPosition} from './time.mjs';
import {clearSkyHour,solarHour} from './clear-sky.mjs';
const Q=900000;
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex').slice(0,20);
export const loadDefinition=s=>hash(s?.load||{});
export function freshLabBase(states,live,settings,c,now){if(!live?.clean)return null;states=measurementStates(states,c,now,settings.load.maxGapSeconds*1000);const direct=states.get(settings.load.powerEntity),ids=[...(direct&&!['unavailable','unknown'].includes(direct.state)?[settings.load.powerEntity]:[settings.measurements?.netPower,c.entities.power]),...settings.load.excludeEntities];if(!ids.length||ids.some(id=>{const e=states.get(id),at=Date.parse(e?.last_reported||e?.last_updated);return !Number.isFinite(at)||at>now+60000||now-at>settings.load.maxGapSeconds*1000;}))return null;return Number.isFinite(live.baseW)?live.baseW:null;}
const empty=()=>({schema:1,settings:experimentDefaults(),pvStrings:{settings:pvStringsDefaults(),source:{status:'waiting',rows:[],entities:[],issues:[],influence:0,reason:'Oczekiwanie na odczyt HA.'}},pending:{},days:{},lastCapture:null,weather:{rows:[],at:0,entity:null,error:null},source:{status:'waiting',rows:[],reason:'Oczekiwanie na pierwszy odczyt HA.',influence:0}});
const sumHour=(rows,start,key)=>{const map=new Map(rows.map(r=>[r.start,r]));let sum=0;for(let i=0;i<4;i++){const x=map.get(start+i*Q)?.[key];if(!Number.isFinite(x)||x<0)return null;sum+=x;}return sum;};
// Display-only summaries of the current ML curve. No provider registration.
export function experimentalProviderDays(source,c){
 if(source?.status!=='ready'||!Array.isArray(source.rows))return [];
 const rows=source.rows.filter(r=>Number.isFinite(r.start)&&Number.isFinite(r.p50)&&r.p50>=0),dates=[...new Set(rows.map(r=>localParts(r.start,c.timezone).date))];
 return dates.map(date=>{const day=rows.filter(r=>localParts(r.start,c.timezone).date===date);return {provider:'ml',date,originalKWh:day.reduce((n,r)=>n+r.p50,0)/1000,limitedKWh:day.reduce((n,r)=>n+Math.min(r.p50,c.inverter.limitW/4),0)/1000,correctedKWh:null,correctionPercent:null,averageWeightPercent:0,experimental:true,...coverage(day,date,c)};});
}
// Only coverage positions are expanded here; energy stays in its native hourly rows.
export function pvStringsProviderDays(source,c){
 if(source?.status!=='ready')return [];
 return [...new Set(source.rows.map(r=>localParts(r.start,c.timezone).date))].map(date=>{const rows=source.rows.filter(r=>localParts(r.start,c.timezone).date===date),positions=rows.flatMap(r=>Array.from({length:4},(_,i)=>({start:r.start+i*Q}))),total=rows.reduce((n,r)=>n+r.p50,0);return {provider:'pvstrings',label:'PV Strings — eksperyment AC',experimental:true,originalKWh:total,limitedKWh:total,correctedKWh:null,averageWeightPercent:0,date,...coverage(positions,date,c)};});
}
export class ForecastLab{
 constructor(store){this.store=store;this.state=empty();this.records=[];this.files=new Map();this.inflight=false;this.lastAttempt=0;}
 async init(now=Date.now()){
  try{const stored=await this.store.read('forecast-lab.json',empty());if(stored.schema!==1||!stored.pending||typeof stored.pending!=='object'||!stored.days||typeof stored.days!=='object')throw new Error('schema');this.state={...empty(),...stored,settings:validateExperiment(stored.settings),pvStrings:{...empty().pvStrings,...stored.pvStrings,settings:validatePVStrings(stored.pvStrings?.settings||pvStringsDefaults())}};
   for(const file of await this.store.files()){if(!/^lab-day-\d{4}-\d{2}-\d{2}\.json$/.test(file.name)||Date.parse(file.name.slice(8,18)+'T12:00:00Z')<now-92*DAY)continue;const data=await this.store.read(file.name,null);if(data?.schema!==1||data.date!==file.name.slice(8,18)||!Array.isArray(data.records)||data.records.some(r=>!r||!Number.isFinite(r.start)||r.date!==data.date||typeof r.context!=='string'||!r.predictions))throw new Error('archive');this.files.set(data.date,data);this.records.push(...data.records);}
  }catch{this.writable=false;this.state=empty();this.state.settings.enabled=false;this.state.error='Nie można odczytać plików eksperymentu. Zachowano je do odzyskania; główna prognoza i Auto działają niezależnie.';this.state.source={...this.state.source,status:'error',reason:this.state.error};this.records=[];this.files.clear();}return this;
 }
 async settings(raw){if(this.writable===false)throw new Error(this.state.error);const settings=validateExperiment(raw),pvStrings=raw.pvStrings===undefined?this.state.pvStrings.settings:validatePVStrings(raw.pvStrings);this.state.settings=settings;this.state.pvStrings.settings=pvStrings;this.state.lastCapture=null;this.lastAttempt=0;await this.save();}
 async save(){if(this.writable===false)return;await this.store.atomic('forecast-lab.json',this.state);}
 async refreshWeather(ha,states,snow,now=Date.now()){
  if(this.writable===false)return;
  const entity=this.state.settings.weatherEntity||snow?.weatherEntity;if(!this.state.settings.enabled||!entity||this.inflight||now-this.lastAttempt<30*60000)return;
  this.lastAttempt=now;this.inflight=true;try{const response=await ha.request('/services/weather/get_forecasts?return_response',{entity_id:entity,type:'hourly'}),rows=parseWeatherForecast(response,entity,states.get(entity)?.attributes?.temperature_unit,now);this.state.weather={entity,at:now,rows,error:rows.length?null:'Brak godzinowej prognozy pogody w odpowiedzi HA.'};}catch(e){this.state.weather={...this.state.weather,error:'Nie udało się odczytać godzinowej pogody. Podstawowy PV Lab działa niezależnie.'};}finally{this.inflight=false;await this.save();}}
 // Recover comparison metadata only from original source snapshots known before issuance.
 // The context includes provider configuration and inverter limit; never cross configurations.
 async recoverProviderCaptures(snapshots,c,context,now){
  if(this.writable===false||!snapshots.length||this.recoveryAttempt&&now-this.recoveryAttempt<30*60000)return 0;this.recoveryAttempt=now;
  const ids=c.providers.filter(p=>p.enabled).map(p=>p.id),byProvider=new Map(ids.map(id=>[id,snapshots.filter(s=>s.provider===id&&Number.isFinite(s.at)&&s.at>=(c.calibrationFrom||0)).sort((a,b)=>a.at-b.at)])),changed=new Set();let count=0;
  for(const record of this.records){
   if(record.context!==context||record.providerPredictions||!Number.isFinite(record.issuedAt)||record.issuedAt>=record.start||!ids.length)continue;
   const values={},issued={};
   for(const id of ids){
    const sources=byProvider.get(id);let lo=0,hi=sources.length;while(lo<hi){const mid=(lo+hi)>>>1;if(sources[mid].at<=record.issuedAt)lo=mid+1;else hi=mid;}
    const source=sources[lo-1];if(!source||record.issuedAt-source.at>6*H)continue;
    const rows=source.rows.filter(r=>r.start>=record.start&&r.start<record.start+H);if(rows.length!==4||new Set(rows.map(r=>r.start)).size!==4||rows.some(r=>r.start%Q||!Number.isFinite(r.wh)||r.wh<0))continue;
    values[id]=rows.reduce((n,r)=>n+Math.min(r.wh,c.inverter.limitW/4),0)/1000;issued[id]=source.at;
   }
   if(ids.some(id=>!Number.isFinite(values[id])))continue;
   Object.assign(record,{providers:ids,providerPredictions:values,providerIssued:issued,providerCaptureRecoveredAt:now,providerCaptureOrigin:'oryginalne archiwum prognoz dostawców'});changed.add(record.date);count++;
  }
  for(const date of changed)await this.store.atomic('lab-day-'+date+'.json',this.files.get(date));
  this.state.providerCaptureRecovery={at:now,records:count};return count;
 }
 async observe({states,forecast,samples,config,loadSettings,houseForecast,statistics={},baseStatistics={},snow,appVersion=null,modelWeather={},snapshots=[],now=Date.now(),force=false}){
  if(this.writable===false)return;
  this.state.source=readExperimentalML(states,this.state.settings,now);
  this.state.pvStrings.source=readExperimentalPVStrings(states,{...this.state.pvStrings.settings,enabled:this.state.settings.enabled&&this.state.pvStrings.settings.enabled},config,now);
  const entity=this.state.settings.weatherEntity||snow?.weatherEntity||'',observation=readWeatherObservation(states,entity,now);this.state.observation=observation;
  if(!this.state.settings.enabled)return;
  if(!force&&this.state.lastCapture!==null&&Math.floor(this.state.lastCapture/Q)===Math.floor(now/Q))return;
  const context=hash([1,config.calibrationFrom,config.entities,config.location,config.strings,config.providers,config.historyProfile,config.quality,config.tomorrowForecast,loadDefinition(loadSettings),entity,this.state.settings.curveEntity,this.state.settings.statusEntity]);this.state.context=context;
  await this.settle(samples,config,loadSettings,statistics,now,baseStatistics);
  await this.recoverProviderCaptures(snapshots,config,context,now);
  const consensus=new Map(modelConsensus(modelWeather,now).map(r=>[r.start,r]));
  const ml=this.state.source.rows,base=forecast.fullRows||[],weather=this.state.weather.entity===entity&&now-this.state.weather.at<=H?this.state.weather.rows:[],load=loadTemperatureModel(this.records,context,now),history=this.records;
  const recent=history.filter(r=>r.mode==='rolling'&&r.context===context&&r.trainEligible&&r.settledAt<=now&&r.start+H<=now&&now-r.start<4*H),actual=recent.reduce((n,r)=>n+r.actual,0),expected=recent.reduce((n,r)=>n+r.baseline,0),recentFactor=recent.length>=2&&expected>=.2?Math.max(.5,Math.min(1.5,actual/expected)):null;
  const starts=[...new Set(base.map(r=>Math.floor(r.start/H)*H))].filter(t=>t>=now&&t<=now+72*H).sort((a,b)=>a-b),minute=Number(localParts(now,config.timezone).hour)*60+Number(localParts(now,config.timezone).minute),freeze=(config.reports?.freezeTime||'20:00').split(':').map(Number),freezeM=freeze[0]*60+freeze[1];
  for(const start of starts){const raw=sumHour(base,start,'wh');if(raw===null)continue;const baseline=raw/1000,date=localParts(start,config.timezone).date,w=weather.find(r=>r.start===start),weatherRow=w?{temperature:w.temperature,cloud:w.cloud,condition:w.condition,issuedAt:w.issuedAt,source:w.entity}:null,previous=new Date(Date.parse(date+'T12:00:00Z')-DAY).toISOString().slice(0,10),modes=['rolling'];if(localParts(now,config.timezone).date===previous&&minute<=freezeM&&minute>=freezeM-360)modes.push('day_ahead');
   for(const mode of modes){const key=mode+':'+start,old=this.state.pending[key];if(old&&old.issuedAt>now)continue;const leadHours=(start-now)/H,predictions={},clamp=x=>Math.min(config.inverter.limitW/1000,Math.max(0,x));
    if(this.state.source.status==='ready'){const mid=sumHour(ml,start,'p50'),lo=sumHour(ml,start,'p10'),hi=sumHour(ml,start,'p90');if([lo,mid,hi].every(Number.isFinite))predictions.ml={p10:clamp(lo/1000),p50:clamp(mid/1000),p90:clamp(hi/1000),originalP50:mid/1000,sourceAt:this.state.source.reportedAt,model:this.state.source.model,modelAt:this.state.source.modelAt,variant:this.state.source.variant,modelState:this.state.source.modelState};}
    const pvStrings=this.state.pvStrings.source,ps=pvStrings.rows.find(r=>r.start===start);if(pvStrings.status==='ready'&&ps)predictions.pvstrings={p50:ps.p50,sourceAt:ps.sourceAt,entity:ps.entity,basis:'AC',resolution:'hourly_kWh',definition:pvStrings.definition,adapterVersion:1};
    const memory=memoryFactor(history,{context,mode,start,issuedAt:now,config});if(memory.ready)predictions.memory={p50:clamp(baseline*memory.factor),factor:memory.factor,n:memory.n,days:memory.days,version:1};
    for(const [id,source] of Object.entries(modelWeather)){const point=source.rows.find(r=>r.start===start);if(Number.isFinite(point?.p50)&&source.at<=now&&now-source.at<=8*H)predictions['model_'+id]={p50:clamp(point.p50),sourceAt:source.at,version:1};}
    const own=consensus.get(start);if(own)predictions.model_consensus={p50:clamp(own.p50),low:clamp(own.low),high:clamp(own.high),members:own.members,sourceAt:now,version:1};
    const f=weatherFactor(history,weatherRow,start,now,config.timezone,context,mode);if(f&&f.n>=20&&f.days>=7)predictions.weather={p50:clamp(baseline*f.factor),factor:f.factor,n:f.n};
    if(recentFactor!==null&&leadHours<=6&&date===localParts(now,config.timezone).date)predictions.nowcast={p50:clamp(baseline*(1+(recentFactor-1)*Math.exp(-leadHours/3))),factor:recentFactor,n:recent.length};
    const band=empiricalBand(history,baseline,context,mode,leadHours,now);if(band)predictions.band={p50:baseline,p10:clamp(Math.min(baseline,band.p10)),p90:clamp(Math.max(baseline,band.p90)),n:band.n};
    const providerPredictions={},providerIssued={};for(const provider of config.providers.filter(p=>p.enabled)){const detail=forecast.details?.find(d=>d.provider===provider.id),at=detail?.receivedAt;if(!Number.isFinite(at)||at>now||now-at>6*H)continue;const rows=base.map(row=>({start:row.start,value:row.sources?.find(s=>s.provider===provider.id)?.rawWh})),wh=sumHour(rows,start,'value');if(wh!==null){providerPredictions[provider.id]=wh/1000;providerIssued[provider.id]=at;}}
    const baseWh=sumHour(houseForecast?.rows||[],start,'baseWh'),houseBase=baseWh===null?null:baseWh/1000,temp=predictLoad(load,houseBase,weatherRow?.temperature);if(temp!==null)predictions.temperature={p50:temp,n:load.n};
    // Capture all targets, including missing ML, so later arrivals never backfill earlier forecasts.
    this.state.pending[key]={start,date,mode,issuedAt:now,baseline,providerPredictions,providerIssued,providers:config.providers.filter(p=>p.enabled).map(p=>p.id),base:houseBase,loadKey:loadDefinition(loadSettings),baseMeasurementKey:measuredLoadKey(loadSettings,config),predictions,weather:weatherRow,leadHours,context,appVersion,hourBucket:Math.floor(Number(localParts(start,config.timezone).hour)/3),solarHour:solarHour(start+H/2,config.location.longitude||0)};
   }
  }
  this.state.lastCapture=now;this.state.lastModel={temperature:load?{days:load.days,n:load.n,coefficients:load.coefficients}:null,recentHours:recent.length};await this.save();
 }
 async settle(samples,c,loadSettings,statistics,now,baseStatistics={}){const changed=new Set(),loadKey=loadDefinition(loadSettings);for(const [key,r] of Object.entries(this.state.pending)){
   if(r.start+H>now)continue;const near=samples.filter(s=>s.at>=r.start-c.quality.maxGapSeconds*1000&&s.at<=r.start+H+c.quality.maxGapSeconds*1000&&s.at<=now),qualification=qualifyHour(near,r.start,c,statistics[r.start]),actual=qualification.actualKWh;
   if(actual===null&&now-r.start<7*DAY)continue;
   const trainEligible=qualification.trainEligible,baseActual=r.loadKey===loadKey?integral(near,r.start,r.start+H,s=>s.labBaseKey===r.loadKey?s.labBaseW:null,c.quality.maxGapSeconds*1000).kWh:null,roofs={};
   if(trainEligible)for(const id of c.strings.map(s=>s.id)){const dc=integral(near,r.start,r.start+H,s=>s.strings?.[id],c.quality.maxGapSeconds*1000).kWh;roofs[id]={dc,reference:clearSkyHour(r.start,id,c,'DC')};}
   const record={...r,actual,actualBase:baseActual,actualSource:qualification.actualSource,qualification,settledAt:now,trainEligible,roofs};const day=this.files.get(r.date)||{schema:1,date:r.date,records:[]};day.records=day.records.filter(x=>x.mode!==r.mode||x.start!==r.start);day.records.push(record);this.files.set(r.date,day);this.records=this.records.filter(x=>x.mode!==r.mode||x.start!==r.start);this.records.push(record);changed.add(r.date);delete this.state.pending[key];
  }
   for(const r of this.records){const x=baseStatistics[r.start];if(r.actualBase!==null||!x||r.baseMeasurementKey!==x.key||r.loadKey!==loadKey||!Number.isFinite(x.kWh)||x.kWh<0||x.knownAt>now||r.start+H>now)continue;r.actualBase=x.kWh;r.baseSettledAt=now;r.actualBaseSource='zamknięte statystyki energii: PV + import − eksport − urządzenia';changed.add(r.date);}
   for(const date of changed){const day=this.files.get(date);await this.store.atomic('lab-day-'+date+'.json',day);this.state.days[date]={hours:day.records.filter(r=>r.mode==='rolling'&&r.actual!==null).length,excluded:day.records.filter(r=>r.actual===null).length};}
  this.records=this.records.filter(r=>r.start>=now-92*DAY);for(const [date] of this.files)if(Date.parse(date+'T12:00:00Z')<now-92*DAY)this.files.delete(date);
 }
 view(c,now=Date.now()){
  const context=this.state.context,visible=r=>{const prediction=r.predictions?.pvstrings;if(!prediction||prediction.definition===this.state.pvStrings.source.definition)return r;const {pvstrings,...rest}=r.predictions;return {...r,predictions:rest};},comparisonRecords=this.records.map(visible),metrics=['rolling','day_ahead'].flatMap(mode=>['ml','pvstrings','weather','band','nowcast','temperature','memory','model_consensus',...['ecmwf_ifs025','ncep_gfs_global','icon_seamless','meteofrance_seamless','ukmo_seamless','ecmwf_aifs025_single'].map(id=>'model_'+id)].map(method=>summarizeExperiment(comparisonRecords,method,context,mode))),latest=Object.values(this.state.pending).filter(r=>r.context===context&&r.mode==='rolling'&&r.start>=now-H).sort((a,b)=>a.start-b.start),past=this.records.filter(r=>r.context===context&&r.mode==='rolling'&&now-r.start<3*DAY).map(r=>({start:r.start,actual:r.actual,baseline:r.baseline,ml:r.predictions.ml?.p50??null,pvstrings:visible(r).predictions.pvstrings?.p50??null}));
  const readiness=Object.fromEntries(['rolling','day_ahead'].map(mode=>{const rows=this.records.filter(r=>r.context===context&&r.mode===mode&&r.start+H<=now&&Number.isFinite(r.actual)),qualified=rows.filter(r=>r.trainEligible&&r.baseline>=.05);const reasons={};for(const r of rows)for(const reason of r.qualification?.trainingReasons||[])reasons[reason]=(reasons[reason]||0)+1;return [mode,{reasons,legacy:rows.filter(r=>!r.qualification).length,measured:rows.length,qualified:qualified.length,withWeather:qualified.filter(r=>r.weather?.cloud).length,baseMeasured:rows.filter(r=>Number.isFinite(r.actualBase)).length}];}));
  return {pvStrings:{settings:this.state.pvStrings.settings,source:{...this.state.pvStrings.source,rows:undefined,periods:this.state.pvStrings.source.rows?.length||0}},readiness,lossMap:liveRoofLoss(this.records,context,c,now),memory:memoryView(this.records,context,c,now),providerDays:[...experimentalProviderDays(this.state.source,c),...pvStringsProviderDays(this.state.pvStrings.source,c)],schema:1,enabled:this.state.settings.enabled,settings:this.state.settings,influence:0,readOnly:true,source:{...this.state.source,rows:undefined,periods:this.state.source.rows?.length||0},weather:{entity:this.state.weather.entity,at:this.state.weather.at,error:this.state.weather.error,periods:this.state.weather.rows?.length||0,observation:this.state.observation},lastCapture:this.state.lastCapture,metrics,models:this.state.lastModel,roofs:roofDiagnostics(this.records,context,c.strings.map(s=>s.id)),archivedDays:Object.keys(this.state.days).length,pendingHours:latest.length,comparison:[...this.records,...Object.values(this.state.pending)].map(visible).filter(r=>r.context===context).map(r=>({start:r.start,date:r.date,mode:r.mode,issuedAt:r.issuedAt,baseline:r.baseline,actual:r.actual??null,actualSource:r.actualSource??null,providerPredictions:r.providerPredictions,providerIssued:r.providerIssued,providers:r.providers,predictions:r.predictions})),curves:latest.map(visible).map(r=>({start:r.start,baseline:r.baseline,base:r.base,...r.predictions})),past,history:this.records.filter(r=>r.context===context&&r.actual!==null).sort((a,b)=>b.start-a.start).slice(0,120).map(({roofs,...r})=>r)};
 }
 async export(){if(this.writable===false)return {...this.state,archiveError:this.state.error};const days=[];for(const file of await this.store.files())if(/^lab-day-\d{4}-\d{2}-\d{2}\.json$/.test(file.name))days.push(await this.store.read(file.name,null));return {...this.state,archivedDays:days};}
}
