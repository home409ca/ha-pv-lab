import test from 'node:test';import assert from 'node:assert/strict';
import {memoryFactor,memoryView} from '../src/adaptive-memory.mjs';
import {roofLossMap,liveRoofLoss} from '../src/roof-loss.mjs';
import {ModelWeatherExperiment,modelDefaults,modelSettings,modelURL,parseModel,modelPV} from '../src/weather-models.mjs';
import {defaults} from '../src/defaults.mjs';import {solarHour} from '../src/clear-sky.mjs';
import {ForecastLab} from '../src/forecast-lab.mjs';import {optimizerDefaults} from '../src/optimizer-settings.mjs';
import {WeatherVerification} from '../src/weather-verification.mjs';import {weatherDefaults} from '../src/weather-data.mjs';
import {outlookGrid} from '../public/energy-outlook.js';
import {renderRoofLoss,renderMemory,renderModelWeather,lossColor} from '../public/stage-two.js';import {labSeries,labLegend,labAvailability,renderLabReport} from '../public/lab-comparison.js';
import {historicalWeatherSeries,historicalWeatherScores} from '../public/weather-history.js';
const H=3600000,DAY=24*H,t=Date.parse('2026-12-01T10:00:00Z'),c=structuredClone(defaults);c.location={latitude:52,longitude:21};
class Store{constructor(){this.data=new Map();this.journals=[];}async read(n,f){return structuredClone(this.data.get(n)??f);}async atomic(n,v){this.data.set(n,structuredClone(v));}async files(){return [...this.data.keys()].map(name=>({name}));}async journal(kind,v){this.journals.push({kind,...structuredClone(v)});}async loadJournalSnapshot(kind){return this.journals.filter(r=>r.kind===kind);}}
const target={context:'same',mode:'rolling',start:t+H,issuedAt:t,config:c};
const memories=()=>Array.from({length:28},(_,day)=>[0,1,2].map(hour=>{const start=t-(day+1)*DAY+hour*H;return {context:'same',mode:'rolling',trainEligible:true,start,date:new Date(start).toISOString().slice(0,10),issuedAt:start-H,settledAt:start+H,baseline:1,actual:.7,solarHour:solarHour(start+H/2,c.location.longitude),leadHours:1};})).flat();
const response=(now=t)=>({utc_offset_seconds:0,hourly_units:{time:'unixtime',temperature_2m:'°C',cloud_cover:'%',shortwave_radiation:'W/m²',diffuse_radiation:'W/m²',direct_normal_irradiance:'W/m²'},hourly:{time:[now+H,now+2*H,now+3*H].map(x=>x/1000),temperature_2m:[0,-2,3],cloud_cover:[0,50,100],shortwave_radiation:[500,400,0],diffuse_radiation:[100,100,0],direct_normal_irradiance:[600,400,0]}});
test('adaptive memory uses prior clean same-context settled observations and bounds its residual correction',()=>{
 const records=memories(),before=JSON.stringify(records),m=memoryFactor(records,target);assert.equal(m.ready,true);assert.ok(m.factor>=.75&&m.factor<1);assert.equal(m.halfLifeDays,21);assert.equal(JSON.stringify(records),before);
 for(const change of [{context:'other'},{trainEligible:false},{settledAt:t+DAY},{issuedAt:t+DAY},{mode:'day_ahead'},{leadHours:40},{start:t+DAY}]){assert.equal(memoryFactor(records.map(r=>({...r,...change})),target).ready,false);}
 assert.equal(memoryFactor(records.slice(0,10),target).ready,false);assert.equal(memoryFactor(records,{...target,start:t+100*H}).ready,false);
 assert.equal(memoryFactor(records.map(r=>({...r,actual:100})),target).factor<=1.15,true);assert.equal(memoryFactor(records.map(r=>({...r,actual:0})),target).factor>=.75,true);
 assert.equal(memoryView(records,'same',c,t).influence,0);
});
test('adaptive memory gives greater weight to recent conditions rather than accumulating stale bias forever',()=>{
 const records=memories().map(r=>({...r,actual:r.start>t-12*DAY?.8:1.2})),a=memoryFactor(records,target),reverse=memoryFactor(records.map(r=>({...r,actual:r.actual===.8?1.2:.8})),target);assert.ok(a.factor<1);assert.ok(reverse.factor>1);
});
test('roof map keeps channels and AC/DC bases separate, requires independent days and rejects unknown quality and geometry',()=>{
 const records=Array.from({length:3},(_,i)=>({at:t-(i+1)*DAY,date:'2026-11-'+String(30-i).padStart(2,'0'),solar:11,quality:'valid',bright:true,kWh:.8,clear:1})),map=roofLossMap([{id:'pv1',basis:'AC',estimated:true,records},{id:'pv2',basis:'DC',records:records.map(r=>({...r,kWh:1.1}))}],c,t);
 assert.ok(Math.abs(map.roofs[0].cells[0].deficitPercent-20)<1e-8);assert.ok(map.roofs[1].cells[0].deficitPercent<0);assert.equal(map.roofs[0].estimated,true);assert.equal(map.roofs[0].cells[0].days,3);
 assert.equal(roofLossMap([{id:'pv1',records:records.map(r=>({...r,quality:'unknown'}))}],c,t).roofs[0].cells.length,0);assert.equal(roofLossMap([{id:'pv1',records}],c,t,false).roofs[0].cells.length,0);
 assert.equal(roofLossMap([{id:'pv1',records:records.slice(0,2)}],c,t).roofs[0].cells[0].ratio,null);
 assert.equal(liveRoofLoss([{context:'other',mode:'rolling',trainEligible:true}],'same',c,t).roofs[0].cells.length,0);
 assert.equal(lossColor(null),'');assert.notEqual(lossColor(20),lossColor(-20));
});
test('explicit weather model endpoint and UTC units preserve zero, negative temperature and preceding-hour radiation',()=>{
 assert.equal(modelDefaults().enabled,false);assert.throws(()=>modelSettings({enabled:true,models:['unknown']}));assert.throws(()=>modelSettings({enabled:true,models:['icon_seamless','icon_seamless']}));assert.throws(()=>modelURL('http://other',c.location));assert.throws(()=>modelURL('icon_seamless',{latitude:null,longitude:null}));
 const url=modelURL('icon_seamless',c.location);assert.equal(url.hostname,'api.open-meteo.com');assert.equal(url.searchParams.get('timezone'),'UTC');assert.equal(url.searchParams.get('timeformat'),'unixtime');
 const r=parseModel(response(),'icon_seamless',t);assert.equal(r[0].values.temperature,0);assert.equal(r[1].values.temperature,-2);assert.equal(r[0].radiationStart,t);assert.equal(r[0].start,t+H);assert.equal(r[0].issuedAt,null);assert.equal(r[2].ghi,0);
 const x=response();x.hourly.shortwave_radiation[0]=null;assert.equal(parseModel(x,'icon_seamless',t)[0].ghi,null);x.hourly.time[1]=x.hourly.time[0];assert.throws(()=>parseModel(x,'icon_seamless',t));x.hourly.time[1]=(t+2*H)/1000;x.hourly_units.temperature_2m='W';assert.throws(()=>parseModel(x,'icon_seamless',t));
});
test('independent model PV projection uses hour energy and AC clipping without inventing missing radiation',()=>{
 const row=parseModel(response(),'icon_seamless',t)[0],kWh=modelPV(row,c);assert.ok(kWh>0&&kWh<=c.inverter.limitW/1000);assert.equal(modelPV({...row,ghi:null},c),null);assert.equal(modelPV({...row,radiationStart:Date.parse('2026-12-01T00:00Z')},c),0);
 const limited={...c,inverter:{...c.inverter,limitW:100}};assert.ok(Math.abs(modelPV(row,limited)-.1)<1e-8);
});
test('weather collection is opt-in, rate limited, durable, isolated per model and unavailable after stale data or location change',async()=>{
 const store=new Store();let calls=0,snapshots=0;const api=async u=>{calls++;return {ok:true,text:async()=>JSON.stringify(response())};},m=await new ModelWeatherExperiment(store,api).init();m.onSnapshot=async s=>{snapshots++;assert.equal(s.rows[0].issuedAt,null);};
 await m.refresh(c,t);assert.equal(calls,0);await m.settings({enabled:true,models:['ecmwf_ifs025','icon_seamless']});await m.refresh(c,t);assert.equal(calls,2);assert.equal(snapshots,2);assert.equal(store.journals.length,2);assert.equal(Object.keys(m.curves(c,t)).length,2);assert.equal(Object.keys(m.curves(c,t+9*H)).length,0);assert.equal(Object.keys(m.curves({...c,location:{latitude:51,longitude:21}},t)).length,0);
 await m.refresh(c,t+H);assert.equal(calls,2);const restored=await new ModelWeatherExperiment(store,api).init();await restored.refresh(c,t+H);assert.equal(calls,2);assert.equal(Object.keys(restored.curves(c,t)).length,2);assert.equal((await restored.export()).snapshots.length,2);
 restored.fetcher=async u=>{if(u.searchParams.get('models')==='icon_seamless')throw new Error('test outage');return {ok:true,text:async()=>JSON.stringify(response(t+6*H))};};await restored.refresh(c,t+6*H);assert.equal(Object.keys(restored.curves(c,t+6*H)).length,1);assert.ok(restored.state.sources.icon_seamless.error);assert.equal(restored.state.sources.icon_seamless.at,t);
});
test('original model snapshots enter the five weather horizons without affecting published weather configuration',async()=>{
 const store=new Store(),verification=await new WeatherVerification(store).init(t),settings=weatherDefaults(),before=JSON.stringify(settings),model=await new ModelWeatherExperiment(store,async()=>({ok:true,text:async()=>JSON.stringify(response())})).init();model.onSnapshot=s=>verification.capture(s,c.timezone,t);await model.settings({enabled:true,models:['icon_seamless']});await model.refresh(c,t);
 const date='2026-12-01',rows=verification.day(date,'today',settings,t+4*H).rows;assert.ok(rows.some(r=>r.sources['model.icon_seamless']?.temperature===0));assert.equal(JSON.stringify(settings),before);assert.equal(verification.day(date,'day_ahead',settings,t+4*H).rows.length,0);
});
test('memory and weather PV variants are frozen before measurement, survive restart and never mutate primary forecasts',async()=>{
 const store=new Store(),lab=await new ForecastLab(store).init(t),settings=optimizerDefaults(c),forecast={fullRows:Array.from({length:12},(_,i)=>({start:t+H+i*900000,wh:250}))},before=JSON.stringify([forecast,c,settings]),args={states:new Map(),forecast,samples:[],config:c,loadSettings:settings,houseForecast:{rows:[]},snow:{},now:t,modelWeather:{icon_seamless:{at:t,rows:[{start:t+H,p50:.7}]}}};await lab.observe(args);const record=lab.state.pending['rolling:'+(t+H)];assert.equal(record.predictions.model_icon_seamless.p50,.7);assert.equal(JSON.stringify([forecast,c,settings]),before);
 const restored=await new ForecastLab(store).init(t);assert.equal(restored.state.pending['rolling:'+(t+H)].predictions.model_icon_seamless.p50,.7);assert.equal(restored.view(c,t).influence,0);await restored.observe({...args,now:t+2*H+60000,statistics:{[t+H]:.5},force:true});const settled=restored.records.find(r=>r.start===t+H);assert.equal(settled.predictions.model_icon_seamless.p50,.7);assert.equal(settled.actual,.5);assert.equal(settled.trainEligible,false);assert.equal(restored.view(c,t+3*H).readiness.rolling.measured,1);assert.equal(restored.view(c,t+3*H).readiness.rolling.qualified,0);
 const lines=labSeries(restored.view(c,t+3*H),'2026-12-01','rolling','kWh',{lab_model_icon_seamless:true},c.timezone);assert.equal(lines[0].points[0].y,.7);assert.match(labLegend({},String),/lab_memory/);
});
test('new views clearly distinguish unknown data, shadow influence and model attribution',()=>{
 const h={card:(a,b,c)=>a+b+c,esc:String,n:v=>Number.isFinite(v)?v.toFixed(2):'—',date:t=>String(t),plot:(s,o)=>JSON.stringify(o)},map=roofLossMap([],c,t),html=renderRoofLoss({roofLoss:map},h);assert.match(html,/Brak danych nie jest stratą/);assert.match(html,/AC i DC/);
 const m=awaitableModel();assert.match(renderModelWeather({weatherModels:m},h),/Open-Meteo/);assert.match(renderModelWeather({weatherModels:m},h),/lokalizację/);assert.match(renderMemory({forecastLab:{memory:{rows:[]},metrics:[]}},h),/wpływ na Auto i wynik: 0%/);
});
function awaitableModel(){return {settings:modelDefaults(),models:[{id:'icon_seamless',name:'DWD ICON',selected:true,fresh:true,at:t,weather:[{start:t+H,values:{temperature:-5}}],rows:[]}],busy:false,error:null};}

test('energy map keeps a wider default window through 17 and retains horizontal/full-day navigation',()=>{
 const rows=Array.from({length:24},(_,i)=>({start:Date.parse('2026-12-01T00:00Z')+i*H,pvKWh:i>=8&&i<14?1:0})),grid=outlookGrid([{date:'2026-12-01',rows}],c.timezone);assert.ok(grid.columns.some(r=>r.hour===7));assert.ok(grid.columns.some(r=>r.hour===17));assert.ok(outlookGrid([{date:'2026-12-01',rows}],c.timezone,true).columns.some(r=>r.hour===23));
});
test('mean weather reference uses both same-hour sensors and plots each separately; missing parcel never becomes a one-sensor mean',async()=>{
 const v=await new WeatherVerification(new Store()).init(t),settings=weatherDefaults(),home=settings.references.temperature.entity,parcel=settings.checks.parcelTemperature.entity,start=t-H,date='2026-12-01',measurement=(entity,value)=>({entity,value,param:'temperature',basis:'hourly_mean',unit:'°C',source:'statistics',knownAt:t});
 v.days.set(date,{schema:1,date,forecasts:{a:{start,date,mode:'today',sources:{'weather.full_entity_name':{temperature:2}},sourceTimes:{'weather.full_entity_name':{fetchedAt:start-H,issuedAt:null}}}},measurements:{[start]:{[home]:measurement(home,0),[parcel]:measurement(parcel,4)}}});
 const d=v.day(date,'today',settings,t+H,'mean');assert.equal(d.rows[0].actual.temperature,2);assert.equal(d.rows[0].temperatureMeasurements.home,0);assert.equal(d.rows[0].temperatureMeasurements.parcel,4);assert.equal(historicalWeatherScores(d,'temperature')[0].mae,0);const lines=historicalWeatherSeries(d,'temperature');assert.equal(lines.find(s=>s.id==='measurement:home').points[0].y,0);assert.equal(lines.find(s=>s.id==='measurement:parcel').points[0].y,4);assert.match(lines.find(s=>s.id==='weather.full_entity_name').label,/weather.full_entity_name/);assert.equal(v.referenceSeries(settings,t).rows[0].mean,2);
 delete v.days.get(date).measurements[start][parcel];assert.equal(v.day(date,'today',settings,t+H,'mean').rows[0].actual.temperature,undefined);assert.equal(v.referenceSeries(settings,t).rows[0].mean,null);assert.equal(v.referenceSeries(settings,t).rows[0].home,0);
});
test('empty experiments explain prerequisites, the band median is not a competing central forecast, and night zeros do not dilute MAE',()=>{
 assert.match(labAvailability({},'weather',0),/20.*7 dni/);assert.match(labAvailability({},'band',0),/70.*14 dni/);assert.match(labAvailability({},'band',5),/Mediana = PV Lab/);assert.match(labAvailability({},'nowcast',0),/2.*4 godzin/);
 const h={card:(a,b,c)=>a+b+c,esc:String,n:v=>Number.isFinite(v)?v.toFixed(3):'—',date:String,plot:()=>'<svg/>'},row=(start,actual,baseline,p)=>({start,date:'2026-12-01',mode:'rolling',issuedAt:start-H,actual,baseline,predictions:{ml:{p50:p}}}),html=renderLabReport({config:c,forecastLab:{comparison:[row(t,1,1.3,1.2),row(t+H,0,0,0)]}},h,'rolling','2026-12-01','2026-12-01');assert.match(html,/<td>1<\/td><td>0.200 kWh<\/td><td>0.300 kWh/);assert.match(html,/zwykły średni błąd bezwzględny/);assert.match(html,/Co oznacza wynik/);
});
