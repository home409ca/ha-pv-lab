import test from 'node:test';
import assert from 'node:assert/strict';
import {readExperimentalPVStrings,pvStringsDefaults} from '../src/experimental-pvstrings.mjs';
import {modelConsensus} from '../src/model-consensus.mjs';
import {hourComparison,alignedForecastRows} from '../public/hour-comparison.js';
import {WeatherVerification} from '../src/weather-verification.mjs';
import {WeatherLab} from '../src/weather-lab.mjs';
import {weatherDefaults,weatherSettings} from '../src/weather-data.mjs';
import {weatherSourceLabel,weatherFields} from '../public/weather-sources.js';
import {sectionGroup} from '../public/module-tabs.js';
const H=3600000,now=Date.parse('2026-12-09T10:00:00Z'),start=now+H;
const ac=(date,partial=false)=>({state:'1',last_reported:new Date(now).toISOString(),attributes:{semantics:'Hardware potential behind the inverter, capped at its rated AC power only.',partial,unconverted_strings:[],storage_strings:[],unit_of_measurement:'kWh',forecast:[{datetime:new Date(date).toISOString(),potential_kwh:1}]}});
test('plant AC auto-discovery ignores multi-day remaining inverter curves, preserves explicit choices and rejects ambiguity',()=>{
 const states=new Map([['sensor.plant_today',ac(start)],['sensor.plant_tomorrow',ac(start+24*H)],['sensor.inverter',ac(start)]]);states.get('sensor.inverter').attributes.forecast.push({datetime:new Date(start+24*H).toISOString(),potential_kwh:1});delete states.get('sensor.inverter').attributes.partial;
 const settings=pvStringsDefaults(),config={timezone:'Europe/Warsaw',inverter:{limitW:5500}},r=readExperimentalPVStrings(states,settings,config,now);assert.equal(r.status,'ready');assert.equal(r.rows.length,2);assert.equal(r.entities[0].entity,'sensor.plant_today');
 states.set('sensor.other_plant',ac(start));assert.equal(readExperimentalPVStrings(states,settings,config,now).issues[0].status,'waiting');
 const explicit={...settings,todayEntity:'sensor.plant_today',tomorrowEntity:'sensor.plant_tomorrow'};assert.equal(readExperimentalPVStrings(states,explicit,config,now).issues.length,0);states.get('sensor.plant_today').attributes.partial=true;assert.equal(readExperimentalPVStrings(states,explicit,config,now).issues[0].status,'invalid');
});
test('ML ranks using captured contemporaneous providers and baseline, never a later main report curve',()=>{
 const d={now:start+2*H,config:{providers:[{id:'a',enabled:true}]},reports:{hours:[{date:'2026-12-09',mode:'rolling',start,at:start-60000,actualKWh:1,predictions:{a:2,pv_lab:2,without_history:2},providers:['a']}]},forecastLab:{comparison:[{date:'2026-12-09',mode:'rolling',start,issuedAt:now,baseline:1.5,providerPredictions:{a:1.8},providers:['a'],predictions:{ml:{p50:1.01},pvstrings:{p50:1.1}}}]}},copy=JSON.stringify(d),r=hourComparison({start,end:start+H,providers:[]},d,[{id:'a'}]);
 assert.equal(r.mlComparable,true);assert.equal(r.classes.ml,'forecast-best');assert.equal(r.predictions.a,1.8);assert.equal(r.predictions.pv_lab,1.5);assert.equal(r.comparisonAt,now);assert.equal(alignedForecastRows(d,'rolling')[0].predictions.without_history,null);assert.equal(JSON.stringify(d),copy);
 delete d.forecastLab.comparison[0].providerPredictions;assert.equal(hourComparison({start,end:start+H,providers:[]},d,[{id:'a'}]).mlComparable,false);
 d.forecastLab.comparison[0].issuedAt=start;assert.equal(hourComparison({start,end:start+H,providers:[]},d,[{id:'a'}]).predictions.ml,null);
});
test('own model median requires two valid fresh inputs; missing, stale and future sources never become zero',()=>{
 const curve=(p50,at=now)=>({at,rows:[{start,p50}]}),models={a:curve(1),b:curve(3),c:curve(5),stale:curve(50,now-9*H),future:curve(90,now+1),missing:curve(null)};let r=modelConsensus(models,now);assert.equal(r.length,1);assert.equal(r[0].p50,3);assert.equal(r[0].low,1);assert.equal(r[0].high,5);assert.deepEqual(r[0].members,['a','b','c']);delete models.c;assert.equal(modelConsensus(models,now)[0].p50,2);delete models.b;assert.equal(modelConsensus(models,now).length,0);
});
class Store{data=new Map();async read(k,f){return structuredClone(this.data.get(k)??f);}async atomic(k,v){this.data.set(k,structuredClone(v));}async files(){return [];}async load(){return [];}async journal(){}}
test('weather learning reference is the same hourly mean of both sensors, with independent quality confirmations',async()=>{
 const settings=weatherDefaults();settings.references.temperature.confirmed=true;settings.checks.parcelTemperature.confirmed=true;const v=await new WeatherVerification(new Store()).init(now),t=now-H,date='2026-12-09',home=settings.references.temperature.entity,parcel=settings.checks.parcelTemperature.entity,measurement=value=>({param:'temperature',basis:'hourly_mean',value,knownAt:now,source:'statistics'});
 v.days.set(date,{measurements:{[t]:{[home]:measurement(0),[parcel]:measurement(4)}},forecasts:{}});let r=v.referenceAt(t,settings,'Europe/Warsaw',now);assert.equal(r.value,2);assert.equal(r.reference.confirmed,true);settings.checks.parcelTemperature.confirmed=false;assert.equal(v.referenceAt(t,settings,'Europe/Warsaw',now).reference.confirmed,false);delete v.days.get(date).measurements[t][parcel];assert.equal(v.referenceAt(t,settings,'Europe/Warsaw',now),null);settings.temperatureReference='home';assert.equal(v.referenceAt(t,settings,'Europe/Warsaw',now).value,0);assert.equal(v.referenceAt(t,settings,'Europe/Warsaw',now-1),null);
 const saved=weatherSettings({...settings,sources:{'weather.absent':{enabled:false,interval:'unknown'}}});assert.equal(saved.temperatureReference,'home');assert.equal(saved.checks.parcelTemperature.confirmed,false);assert.equal(saved.sources['weather.absent'].enabled,false);
});
test('absent weather source is excluded from current feed without deleting its archive; it returns automatically',async()=>{
 const w=await new WeatherLab(new Store()).init(now),entry={state:'cloudy',last_reported:new Date(now).toISOString(),attributes:{temperature:5,temperature_unit:'°C'}},states=new Map([['weather.dom',entry]]);w.state.sources['weather.dom']={info:{id:'weather.dom',family:'a'},fetchedAt:now,rows:[{start,values:{temperature:5}}]};assert.equal(w.feed(states,now).hourly.length,1);assert.equal(w.feed(new Map(),now).hourly.length,0);assert.ok(w.state.sources['weather.dom']);assert.equal(w.feed(states,now).hourly.length,1);
});
test('source labels identify service and entity; unknown measurements do not expose empty radiation/rain rankings',()=>{
 assert.match(weatherSourceLabel('weather.dom'),/Open-Meteo.*weather.dom/);assert.match(weatherSourceLabel('weather.dom_2'),/Gismeteo.*weather.dom_2/);assert.match(weatherSourceLabel({id:'model.icon',name:'DWD ICON'}),/DWD ICON|Model/);const fields=weatherFields(weatherDefaults());assert.ok(fields.temperature);assert.equal(fields.precipitation,undefined);assert.equal(fields.radiation,undefined);
 assert.equal(sectionGroup('reports','Czy PV Lab poprawia wynik?'),'Ocena PV Lab');assert.equal(sectionGroup('reports','Czy korekta na jutro poprawia wynik?'),'Szczegóły');assert.equal(sectionGroup('reports','Czy historia poprawiła prognozę?'),'Wpływ historii');
});
test('hourly mean can settle weather trials even if live sampling missed the start of the hour; old trials are not rewritten',async()=>{
 const store=new Store(),w=await new WeatherLab(store).init(now),settings=w.state.settings,context=w.context(),t=now-H;
 w.state.pending['1–6:'+t]={start:t,date:'2026-12-09',context,bucket:'1–6',fetchedAt:t-H,sources:{'weather.a':{temperature:2}},candidates:{single:{temperature:2}}};
 w.referenceAt=()=>({value:3,reference:{entity:'mean',confirmed:false,basis:'hourly_mean',knownAt:now}});
 await w.observe(new Map(),{timezone:'Europe/Warsaw'},now);assert.equal(w.history.length,1);assert.equal(w.history[0].actual.temperature,3);assert.equal(w.history[0].reference.temperature.confirmed,false);assert.equal(Object.keys(w.state.pending).length,0);
});
