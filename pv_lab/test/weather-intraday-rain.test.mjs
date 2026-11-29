import test from 'node:test';
import assert from 'node:assert/strict';
import {WeatherVerification,weatherCutoff,ingestWeatherSnapshot} from '../src/weather-verification.mjs';
import {WeatherLab} from '../src/weather-lab.mjs';
import {rainInventory,weatherRainHours} from '../src/weather-rain.mjs';
import {weatherDefaults} from '../src/weather-data.mjs';
import {intradayWeatherComparison} from '../public/weather-history.js';
const H=3600000,zone='Europe/Warsaw',date='2026-11-29',t=Date.parse(date+'T13:00:00Z');
const sample=(at,temperature,id='weather.a')=>({at,source:{id},rows:[{start:t,values:{temperature},issuedAt:null},{start:t+H,values:{temperature},issuedAt:null}]});
class Store{
 constructor(){this.data=new Map();this.logs=[];}
 async read(n,f){return structuredClone(this.data.get(n)??f);}
 async atomic(n,v){this.data.set(n,structuredClone(v));}
 async files(){return [...this.data.keys()].map(name=>({name}));}
 async load(){return [];}
 async loadJournalSnapshot(kind,days){this.requestedDays=days;return structuredClone(this.logs);}
}
const setting={enabled:true,references:{temperature:{entity:'sensor.t',kind:'local',confirmed:true}}};
test('morning and afternoon cutoffs stay separate from 20:00 and respect local summer time',()=>{
 assert.equal(weatherCutoff(t,'morning',zone),Date.parse(date+'T07:00:00Z'));
 assert.equal(weatherCutoff(t,'afternoon',zone),Date.parse(date+'T13:00:00Z'));
 assert.equal(weatherCutoff(t,'day_ahead',zone),Date.parse('2026-11-28T19:00:00Z'));
 const summer=Date.parse('2026-07-01T14:00:00Z');
 assert.equal(weatherCutoff(summer,'morning',zone),Date.parse('2026-07-01T06:00:00Z'));
 assert.equal(weatherCutoff(summer,'afternoon',zone),Date.parse('2026-07-01T12:00:00Z'));
});
test('morning/afternoon snapshots freeze originals and never evaluate hours already passed at cutoff',()=>{
 const days=new Map(),morning=weatherCutoff(t,'morning',zone),afternoon=weatherCutoff(t,'afternoon',zone);
 for(const s of [sample(morning-H,1),sample(morning,2),sample(morning+1,9),sample(afternoon-H/2,4),sample(afternoon,5),sample(afternoon+1,99)])ingestWeatherSnapshot(days,s,zone,t+3*H);
 const d=days.get(date);assert.equal(d.forecasts['morning:'+t].sources['weather.a'].temperature,2);
 assert.equal(d.forecasts['afternoon:'+t].sources['weather.a'].temperature,4);
 assert.equal(d.forecasts['afternoon:'+(t+H)].sources['weather.a'].temperature,5);
 const early=t-6*H;ingestWeatherSnapshot(days,{at:early-H,source:{id:'weather.a'},rows:[{start:early,values:{temperature:0}}]},zone,t);
 assert.equal(d.forecasts['afternoon:'+early],undefined);
});
test('intraday comparison uses identical afternoon hours for both versions and all providers',async()=>{
 const v=await new WeatherVerification(new Store()).init(t);
 for(const id of ['weather.a','weather.b']){await v.capture(sample(t-6*H,10,id),zone,t+3*H);await v.capture(sample(t-H/2,6,id),zone,t+3*H);}
 v.days.get(date).measurements[t]={'sensor.t':{param:'temperature',value:5}};
 v.days.get(date).measurements[t+H]={'sensor.t':{param:'temperature',value:8}};
 const d=v.day(date,'morning',setting,t+2*H),scores=d.intraday.scores.temperature;
 assert.deepEqual(scores.map(s=>[s.n,s.morningMAE,s.afternoonMAE]),[[2,3.5,1.5],[2,3.5,1.5]]);
 delete v.days.get(date).forecasts['afternoon:'+(t+H)].sources['weather.b'];
 assert.ok(v.day(date,'morning',setting,t+2*H).intraday.scores.temperature.every(s=>s.n===1));
 const h={esc:String,n:v=>Number.isFinite(v)?v.toFixed(2):'—',plot:()=>'<svg/>'},html=intradayWeatherComparison(d,'temperature',h);
 assert.match(html,/08:00 i do 14:00/);assert.match(html,/Błąd rano/);assert.match(html,/data-wx-history-line="intraday:morning:weather.a"/);
});
test('upgrade replays old raw archives once to add intraday modes without deleting existing records',async()=>{
 const s=new Store();s.data.set('weather-verification.json',{schema:1,migrated:true,status:{at:t-1000}});s.logs=[sample(t-6*H,7)];
 const v=await new WeatherVerification(s).init(t);await v.refresh({metadata:async()=>[]},{enabled:true,references:{}},{timezone:zone},t+2*H,false,2);
 assert.equal(s.requestedDays,7);assert.equal(v.day(date,'morning',setting,t+2*H).rows[0].sources['weather.a'].temperature,7);
 const restored=await new WeatherVerification(s).init(t);assert.equal(restored.imported,true);assert.equal(s.data.get('weather-verification.json').calendarVersion,2);
});
const point=(at,state,unit='mm/h')=>({entity_id:'sensor.rain',state:String(state),last_updated:new Date(at).toISOString(),attributes:{unit_of_measurement:unit}});
test('rain rates integrate to hourly mm, including zero; gaps, short coverage and incompatible units are not dry hours',()=>{
 assert.equal(weatherRainHours([point(t-H,2),point(t+H/2,0)],'rate',t,t+H)[0].value,1);
 assert.equal(weatherRainHours([point(t,0)],'rate',t,t+H)[0].value,0);
 assert.deepEqual(weatherRainHours([point(t,'unknown')],'rate',t,t+H),[]);
 assert.deepEqual(weatherRainHours([point(t,1,'mm')],'rate',t,t+H),[]);
 assert.deepEqual(weatherRainHours([point(t+H/2,2)],'rate',t,t+H),[]);
 assert.deepEqual(weatherRainHours([point(t,2),point(t+H/2,'unavailable')],'rate',t,t+H),[]);
});
test('rain counter increments preserve accumulation; resets and sparse or unknown intervals are excluded',()=>{
 const rows=Array.from({length:5},(_,i)=>point(t+i*H/4,i,'mm'));
 assert.equal(weatherRainHours(rows,'counter',t,t+H)[0].value,4);
 assert.deepEqual(weatherRainHours([point(t,0,'mm'),point(t+H,1,'mm')],'counter',t,t+H),[]);
 rows[2]=point(t+H/2,0,'mm');assert.deepEqual(weatherRainHours(rows,'counter',t,t+H),[]);
});
test('rain observations are imported as sums from Recorder, never as the average of a cumulative counter',async()=>{
 const s=new Store(),v=await new WeatherVerification(s).init(t),settings={enabled:true,references:{precipitation:{entity:'sensor.rain',mode:'rate',confirmed:false,kind:'regional'}}};
 await v.capture({at:t-6*H,source:{id:'weather.a'},rows:[{start:t,accumulationStart:t,values:{precipitation:2}}]},zone,t+2*H);
 const ha={metadata:async()=>[{statistic_id:'sensor.rain',has_mean:true,unit_of_measurement:'mm/h'}],websocket:async()=>{throw new Error('Rain must not request statistical means');},request:async()=>[[point(t,2),point(t+H,0)]]};
 await v.refresh(ha,settings,{timezone:zone},t+H+60000);
 const d=v.day(date,'morning',settings,t+2*H);assert.equal(d.rows[0].actual.precipitation,2);assert.equal(d.rows[0].reference.precipitation.basis,'hourly_sum');
 assert.equal(d.rankings.precipitation[0].mae,0);assert.equal(d.rankings.precipitation[0].verifiedReference,false);
});
test('new weather entities are prioritized within the bounded inventory without restoring disabled sources',async()=>{
 const lab=await new WeatherLab(new Store()).init(t),states=new Map(Array.from({length:15},(_,i)=>['weather.other_'+i,{attributes:{}}]));
 states.set('weather.imgw_prognoza_podleszany',{attributes:{}});states.set('weather.mielec',{attributes:{}});lab.state.settings.sources['weather.mielec']={enabled:false};
 const list=lab.inventory(states);assert.equal(list.length,12);assert.ok(list.some(s=>s.id==='weather.imgw_prognoza_podleszany'));assert.equal(list.find(s=>s.id==='weather.mielec').enabled,false);
});
test('rain discovery chooses total intensity only once, preserves user choices and never sums rain and snow',async()=>{
 const store=new Store(),lab=await new WeatherLab(store).init(t),states=new Map(['sensor.mielec_intensywnosc_opadow','sensor.mielec_opad','sensor.mielec_intensywnosc_opadow_deszczu','sensor.mielec_intensywnosc_opadow_sniegu'].map(id=>[id,{state:'2',attributes:{unit_of_measurement:id==='sensor.mielec_opad'?'mm':'mm/h'},last_reported:new Date(t).toISOString()}]));
 assert.equal(rainInventory(states).filter(s=>s.usable).length,1);await lab.observe(states,{timezone:zone},t);
 assert.equal(lab.state.settings.references.precipitation.entity,'sensor.mielec_intensywnosc_opadow');assert.equal(lab.state.settings.references.precipitation.confirmed,false);
 delete lab.state.settings.references.precipitation;await lab.save();const restored=await new WeatherLab(store).init(t);await restored.observe(states,{timezone:zone},t);assert.equal(restored.state.settings.references.precipitation,undefined);
 const custom=await new WeatherLab(new Store()).init(t);custom.state.settings.references.precipitation={entity:'sensor.custom',mode:'rate',confirmed:true,kind:'local'};await custom.observe(states,{timezone:zone},t);assert.equal(custom.state.settings.references.precipitation.entity,'sensor.custom');
 const onlyAmount=new Map([['sensor.mielec_opad',{state:'2',attributes:{unit_of_measurement:'mm',state_class:'measurement'}}]]);assert.equal(rainInventory(onlyAmount).some(s=>s.usable),false);
});
