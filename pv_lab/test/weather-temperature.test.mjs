import test from 'node:test';import assert from 'node:assert/strict';
import {WeatherVerification} from '../src/weather-verification.mjs';
import {temperatureReferences,temperatureSettings,weatherMeasurement} from '../src/weather-temperature.mjs';
import {temperatureComparisonPanel,historicalWeatherScores} from '../public/weather-history.js';
const H=3600000,DAY=24*H,t=Date.parse('2026-11-29T13:00:00Z'),date='2026-11-29';
const settings={enabled:true,references:{temperature:{entity:'sensor.home',kind:'local',confirmed:true},humidity:{entity:'sensor.humidity',kind:'regional',confirmed:false}},checks:{parcelTemperature:{entity:'sensor.parcel',param:'temperature',kind:'regional'}}};
class Store{constructor(){this.data=new Map();}async read(n,f){return structuredClone(this.data.get(n)??f);}async atomic(n,v){this.data.set(n,structuredClone(v));}async files(){return [...this.data.keys()].map(name=>({name}));}async loadJournalSnapshot(){return [];}}
function fixture(){const v=new WeatherVerification(new Store()),day={schema:1,date,forecasts:{},measurements:{}};for(let i=0;i<2;i++){const start=t+i*H;day.forecasts['today:'+start]={start,date,mode:'today',sources:{'weather.a':{temperature:0},'weather.b':{temperature:10}},sourceTimes:{'weather.a':{fetchedAt:start-H},'weather.b':{fetchedAt:start-H}}};}day.measurements[t]={'sensor.home':{param:'temperature',value:0,basis:'hourly_mean',knownAt:t+H},'sensor.parcel':{param:'temperature',value:10,basis:'hourly_mean',knownAt:t+H}};day.measurements[t+H]={'sensor.home':{param:'temperature',value:2,basis:'hourly_mean'}};v.days.set(date,day);return v;}

test('three references can reverse provider rankings; average keeps ties on one identical measured sample',()=>{
 const v=fixture(),before=JSON.stringify([...v.days]),d=v.day(date,'today',settings,t+3*H),c=d.temperatureComparison;
 assert.equal(c.hours,1);assert.equal(c.days,1);assert.equal(c.from,date);
 assert.equal(c.scores.home[0].id,'weather.a');assert.equal(c.scores.parcel[0].id,'weather.b');assert.ok(c.scores.mean.every(s=>s.mae===5&&s.rank===1&&s.n===1));
 assert.equal(d.rankings.temperature[0].n,2);assert.equal(v.day(date,'today',settings,t+3*H,'parcel').rankings.temperature[0].n,1);
 assert.equal(JSON.stringify([...v.days]),before);assert.equal(v.day(date,'today',settings,t+H/2).temperatureComparison.hours,0);
});
test('mean requires both distinct hourly sensors, keeps zero and negative values, never fills a missing sensor',()=>{
 const v=fixture(),day=v.days.get(date),ref=temperatureReferences(settings).mean;
 day.measurements[t]['sensor.home'].value=-10;assert.equal(weatherMeasurement(day,t,'temperature',ref).value,0);
 assert.equal(weatherMeasurement(day,t+H,'temperature',ref),null);day.measurements[t]['sensor.parcel'].basis='instant';assert.equal(weatherMeasurement(day,t,'temperature',ref),null);
 const same={...settings,checks:{parcelTemperature:{entity:'sensor.home'}}};assert.equal(weatherMeasurement(day,t,'temperature',temperatureReferences(same).mean),null);
});
test('reference selection changes graph actuals, daily scores and horizon scores consistently without editing settings',()=>{
 const v=fixture(),before=JSON.stringify(settings),home=v.day(date,'today',settings,t+3*H,'home'),parcel=v.day(date,'today',settings,t+3*H,'parcel'),mean=v.day(date,'today',settings,t+3*H,'mean');
 assert.equal(home.rows[0].actual.temperature,0);assert.equal(parcel.rows[0].actual.temperature,10);assert.equal(mean.rows[0].actual.temperature,5);
 assert.equal(mean.rows[1].actual.temperature,undefined);assert.equal(historicalWeatherScores(parcel,'temperature')[0].id,'weather.b');assert.equal(mean.rows[0].reference.temperature.confirmed,false);assert.equal(mean.rows[0].reference.temperature.measurementSource,'two_sensor_mean');assert.equal(JSON.stringify(settings),before);for(const invalid of ['other','constructor','toString','__proto__'])assert.throws(()=>temperatureSettings(settings,invalid));assert.throws(()=>v.day(date,'today',settings,t,'../../private'));
});
test('changing either entity cannot reuse measurements of the previously configured sensor',()=>{
 const v=fixture(),changed={...settings,checks:{parcelTemperature:{entity:'sensor.new_parcel'}}},d=v.day(date,'today',changed,t+3*H,'mean');assert.equal(d.temperatureComparison.hours,0);assert.ok(d.rows.every(r=>r.actual.temperature===undefined));assert.ok(d.rankings.temperature.every(s=>s.n===0));assert.equal(v.day(date,'today',changed,t+3*H,'home').rankings.temperature[0].n,2);
});
test('upgrade imports both sensors in one statistics request, converts units, persists originals and derives the mean on demand',async()=>{
 const store=new Store();store.data.set('weather-verification.json',{schema:1,calendarVersion:2,migrated:true,status:{at:t}});const v=await new WeatherVerification(store).init(t);v.days=fixture().days;let ids,requestedStart;
 const ha={metadata:async list=>{ids=list;return [{statistic_id:'sensor.home',has_mean:true,unit_of_measurement:'°C'},{statistic_id:'sensor.parcel',has_mean:true,unit_of_measurement:'°F'}];},websocket:async q=>{requestedStart=Date.parse(q.start_time);return {'sensor.home':[{start:t,end:t+H,mean:0}],'sensor.parcel':[{start:t,end:t+H,mean:50}]};}};
 await v.refresh(ha,settings,{timezone:'Europe/Warsaw'},t+2*H,false,2);
 assert.ok(ids.includes('sensor.home')&&ids.includes('sensor.parcel'));assert.equal(requestedStart,t+2*H-7*DAY);assert.equal(v.days.get(date).measurements[t]['sensor.parcel'].value,10);assert.equal(store.data.get('weather-verification.json').temperatureVersion,1);
 const restored=await new WeatherVerification(store).init(t+3*H);assert.equal(restored.temperatureImported,true);assert.equal(restored.day(date,'today',settings,t+3*H,'mean').rows[0].actual.temperature,5);assert.ok(!Object.keys(restored.days.get(date).measurements[t]).some(id=>id.startsWith('średnia:')));
});
test('side by side UI explains shared hours, ranks, derived average and missing common data without changing other parameters',()=>{
 const v=fixture(),d=v.day(date,'today',settings,t+3*H),h={esc:String,n:n=>Number.isFinite(n)?n.toFixed(2):'—'},html=temperatureComparisonPanel(d,'temperature',h);
 assert.match(html,/1 identycznych godzin/);assert.match(html,/Miejsce 1/);assert.match(html,/Średnia obu czujników/);assert.match(html,/nie dowód rzeczywistej temperatury/);assert.equal(temperatureComparisonPanel(d,'humidity',h),'');
 delete v.days.get(date).measurements[t]['sensor.parcel'];assert.match(temperatureComparisonPanel(v.day(date,'today',settings,t+3*H),'temperature',h),/Brak wspólnej próbki/);
});
