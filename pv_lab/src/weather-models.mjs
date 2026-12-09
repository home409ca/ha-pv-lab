import {modelConsensus} from './model-consensus.mjs';
import {createHash} from 'node:crypto';
import {sunPosition} from './time.mjs';
import {convert} from './weather-data.mjs';
export const weatherModels=[
 ['ecmwf_ifs025','ECMWF IFS'],['ncep_gfs_global','NOAA GFS'],['icon_seamless','DWD ICON'],
 ['meteofrance_seamless','Météo-France'],['ukmo_seamless','UK Met Office'],['ecmwf_aifs025_single','ECMWF AIFS']
];
export const modelDefaults=()=>({enabled:false,models:weatherModels.slice(0,3).map(([id])=>id)});
export function modelSettings(x){if(typeof x?.enabled!=='boolean'||!Array.isArray(x.models)||!x.models.length||x.models.length>6||new Set(x.models).size!==x.models.length||x.models.some(id=>!weatherModels.some(([key])=>key===id)))throw new Error('Wybierz od jednego do sześciu dostępnych modeli pogody.');return {enabled:x.enabled,models:[...x.models]};}
const H=3600000,R=Math.PI/180,digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex').slice(0,24);
export function modelURL(id,location){if(!weatherModels.some(([key])=>key===id)||!Number.isFinite(location.latitude)||!Number.isFinite(location.longitude)||Math.abs(location.latitude)>90||Math.abs(location.longitude)>180)throw new Error('Brak poprawnej lokalizacji lub modelu.');const u=new URL('https://api.open-meteo.com/v1/forecast');u.search=new URLSearchParams({latitude:String(location.latitude),longitude:String(location.longitude),models:id,hourly:'temperature_2m,cloud_cover,shortwave_radiation,diffuse_radiation,direct_normal_irradiance',forecast_days:'4',timezone:'UTC',timeformat:'unixtime',temperature_unit:'celsius'});return u;}
export function parseModel(data,id,now){
 if(!weatherModels.some(([key])=>key===id)||!Array.isArray(data?.hourly?.time)||data.hourly.time.length>120||data.utc_offset_seconds!==0)throw new Error('Niepoprawna odpowiedź modelu pogody.');
 const a=data.hourly,u=data.hourly_units||{},rows=[],seen=new Set();
 for(let i=0;i<a.time.length;i++){const start=a.time[i]*1000;if(typeof a.time[i]!=='number'||!Number.isFinite(start)||start%H||seen.has(start))throw new Error('Niepoprawne lub powtórzone godziny modelu.');seen.add(start);if(start<=now||start>now+96*H)continue;
  const temperature=convert(a.temperature_2m?.[i],u.temperature_2m,'temperature'),cloud=convert(a.cloud_cover?.[i],u.cloud_cover,'cloud'),ghi=convert(a.shortwave_radiation?.[i],u.shortwave_radiation,'radiation'),dhi=convert(a.diffuse_radiation?.[i],u.diffuse_radiation,'radiation'),dni=convert(a.direct_normal_irradiance?.[i],u.direct_normal_irradiance,'radiation');
  // Open-Meteo radiation is the mean of the preceding hour; temperature is at the timestamp.
  rows.push({start,values:{temperature,cloud,radiation:ghi},ghi,dhi,dni,radiationStart:start-H,accumulationStart:null,issuedAt:null});
 }
 if(!rows.length||!rows.some(r=>Number.isFinite(r.values.temperature)))throw new Error('Model nie zwrócił przyszłej temperatury z poprawną jednostką.');return rows;
}
export function modelPV(row,c){
 if(![row.ghi,row.dhi,row.dni].every(v=>Number.isFinite(v)&&v>=0))return null;
 let kWh=0;for(let i=0;i<12;i++){const sun=sunPosition(row.radiationStart+(i+.5)*300000,c.location);if(!sun)return null;let dc=0;for(const s of c.strings){const tilt=s.tilt*R,incidence=Math.max(0,Math.sin(sun.elevation*R)*Math.cos(tilt)+Math.cos(sun.elevation*R)*Math.sin(tilt)*Math.cos((sun.azimuth-s.azimuth)*R)),poa=sun.elevation>0?row.dni*incidence+row.dhi*(1+Math.cos(tilt))/2+row.ghi*.2*(1-Math.cos(tilt))/2:0;dc+=s.panels*s.panelW*poa/1000*(c.historyProfile?.dcFactor??.9);}kWh+=Math.min(c.inverter.limitW,dc*(c.historyProfile?.acEfficiency??.97))/12000;}return kWh;
}
const empty=()=>({schema:1,settings:modelDefaults(),sources:{},nextAttempt:0});
export class ModelWeatherExperiment{
 constructor(store,fetcher=globalThis.fetch){this.store=store;this.fetcher=fetcher;this.state=empty();this.busy=false;this.curveCache=new Map();}
 async init(){try{const x=await this.store.read('weather-models.json',empty());if(x.schema!==1||!x.sources)throw new Error('schema');this.state={...empty(),...x,settings:modelSettings(x.settings)};}catch{this.readOnly=true;this.error='Nie można odczytać eksperymentu modeli. Plik zachowano.';}return this;}
 async save(){if(!this.readOnly)await this.store.atomic('weather-models.json',this.state);}
 async settings(x){if(this.readOnly)throw new Error(this.error);this.state.settings=modelSettings(x);this.state.nextAttempt=0;await this.save();}
 async refresh(c,now=Date.now()){
  if(this.readOnly||this.busy||!this.state.settings.enabled||now<this.state.nextAttempt)return;
  this.busy=true;this.state.nextAttempt=now+6*H;const selected=[...this.state.settings.models],locationKey=digest(c.location);
  try{const results=await Promise.allSettled(selected.map(async id=>{const response=await this.fetcher(modelURL(id,c.location),{signal:AbortSignal.timeout(15000),redirect:'error'});if(!response.ok)throw new Error('HTTP '+response.status);const text=await response.text();if(text.length>2*1024*1024)throw new Error('Za duża odpowiedź.');return parseModel(JSON.parse(text),id,now);}));
   for(let i=0;i<selected.length;i++){const id=selected[i],result=results[i],old=this.state.sources[id]||{};if(result.status==='rejected'){this.state.sources[id]={...old,attemptAt:now,error:String(result.reason?.message||'Błąd odczytu').slice(0,160)};continue;}
    const source={id:'model.'+id,model:weatherModels.find(([key])=>key===id)[1],family:id,interval:'start',radiationInterval:'start',radiationQuantity:'GHI',experimental:true},snapshot={schema:1,at:now,locationKey,source,rows:result.value},hash=digest([locationKey,result.value]);
    // Archive one compact real snapshot per model/run, never reconstruct past forecasts.
    if(hash!==old.digest){await this.store.journal('weather-model',snapshot);}else await this.store.journal('weather-model',{at:now,source:source.id,locationKey,digest:hash,reusesEarlierSnapshot:true});
    this.state.sources[id]={rows:result.value,at:now,attemptAt:now,error:null,locationKey,digest:hash};if(this.onSnapshot)await this.onSnapshot(snapshot);
   }
   await this.save();
  }finally{this.busy=false;}
 }
 curves(c,now){if(!this.state.settings.enabled)return {};const key=digest(c.location);return Object.fromEntries(this.state.settings.models.flatMap(id=>{const s=this.state.sources[id];if(!s||s.locationKey!==key||s.at>now||now-s.at>8*H||s.error)return [];const cacheKey=digest([s.digest,c.location,c.strings,c.inverter.limitW,c.historyProfile?.dcFactor,c.historyProfile?.acEfficiency]),cached=this.curveCache.get(id);if(cached?.key!==cacheKey)this.curveCache.set(id,{key:cacheKey,rows:s.rows.map(r=>({start:r.radiationStart,p50:modelPV(r,c)}))});return [[id,{at:s.at,rows:this.curveCache.get(id).rows.filter(r=>r.start>now)}]];}));}
 view(c,now=Date.now()){const curves=this.curves(c,now);return {consensus:modelConsensus(curves,now),settings:this.state.settings,busy:this.busy,error:this.error||null,influence:0,models:weatherModels.map(([id,name])=>{const s=this.state.sources[id];return {id,name,at:s?.at??null,error:s?.error??null,selected:this.state.settings.models.includes(id),fresh:!!curves[id],rows:curves[id]?.rows||[],weather:s?.locationKey===digest(c.location)?(s.rows||[]).filter(r=>r.start>=now).map(r=>({start:r.start,values:{temperature:r.values.temperature,radiation:r.ghi,cloud:r.values.cloud}})):[]};})};}
 async export(){return {state:this.state,snapshots:await this.store.loadJournalSnapshot('weather-model',36500)};}
}
