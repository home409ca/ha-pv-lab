import test from 'node:test';
import assert from 'node:assert/strict';
import {WeatherVerification} from '../src/weather-verification.mjs';
import {weatherTimeline,weatherPublicationExplanation} from '../public/weather-lab.js';
import {ownPVDayRows} from '../public/weather-pv.js';
import {experimentAvailability,comparisonOverview} from '../public/comparison.js';
import {forecastErrorGroups} from '../public/lab-comparison.js';
const H=3600000,start=Date.parse('2026-12-09T10:00:00Z'),now=start+2*H,date='2026-12-09';
test('weather chart uses latest original pre-hour record, including PV Lab; never a future revision',()=>{
 const v=new WeatherVerification({}),record=(mode,at,value,id='weather.dom')=>({mode,start,sources:{[id]:{temperature:value}},sourceTimes:{[id]:{fetchedAt:at}}});
 v.days.set(date,{date,forecasts:{a:record('day_ahead',start-24*H,3),b:record('today',start-H,4),c:record('afternoon',start+H,99),d:record('today',start-H,5,'derived.pv_lab')}});
 const chartHistory=v.chartHistory('Europe/Warsaw',now);assert.equal(chartHistory.rows[0].sources['weather.dom'].temperature,4);
 const w={chartHistory,forecasts:{'weather.dom':[{start,values:{temperature:99}},{start:now,values:{temperature:8}}]},feed:{hourly:[{start,temperature:100},{start:now,temperature:9}]}};
 assert.deepEqual(weatherTimeline(w,'weather.dom','temperature',now).map(p=>p.y),[4,8]);assert.deepEqual(weatherTimeline(w,'pv_lab','temperature',now).map(p=>p.y),[5,9]);
 assert.match(weatherTimeline(w,'pv_lab','temperature',now)[0].tooltip,/Zapisana prognoza/);
 const missing={...w,chartHistory:{rows:[]}};assert.equal(weatherTimeline(missing,'weather.dom','temperature',now)[0].y,null);
});
test('published weather explains explicit single-source setting and guarded mixture separately',()=>{
 const w={settings:{publish:'single'},feed:{hourly:[{temperature:4,methods:{temperature:'single'}}]}};
 assert.match(weatherPublicationExplanation(w,'temperature'),/W ustawieniach wybrano pojedyncze/);
 w.settings.publish='weighted';assert.match(weatherPublicationExplanation(w,'temperature'),/14 dni i 100/);
 w.feed.hourly[0].methods.temperature='weighted';assert.match(weatherPublicationExplanation(w,'temperature'),/potwierdzoną przewagą/);
});
test('PV models show measured AC with pre-hour archive and distinct partial hour, no rewritten old forecast',()=>{
 const d={now,reports:{hours:[{mode:'rolling',start,date,actualKWh:.1}]},currentHourProduction:{start:now,kWh:.02,through:now+60000},weatherModels:{consensus:[{start,p50:9},{start:now,p50:.3}],models:[{id:'a',selected:true,fresh:true,rows:[{start,p50:8},{start:now,p50:.4}]}]},forecastLab:{comparison:[{mode:'rolling',date,start,issuedAt:start-H,predictions:{model_consensus:{p50:.2},model_a:{p50:.25}}}]}};
 const rows=ownPVDayRows(d,date,()=>date);assert.equal(rows[0].actual,.1);assert.equal(rows[0].p50,.2);assert.equal(rows[0].models.a,.25);assert.equal(rows[1].partial,true);assert.equal(rows[1].actual,.02);
 d.forecastLab.comparison=[];assert.equal(ownPVDayRows(d,date,()=>date)[0].p50,null);
});
test('own PV has independent common-period cohort and PV Strings empty status explains missing prior forecast',()=>{
 const d={now,config:{providers:[{id:'solar',enabled:true}]},reports:{hours:[{start,date,mode:'rolling',at:start-H,actualKWh:.1,predictions:{solar:.4,pv_lab:.2},providers:['solar']}]},forecastLab:{comparison:[{mode:'rolling',date,start,issuedAt:start-H,baseline:.2,providerPredictions:{solar:.4},providers:['solar'],predictions:{model_consensus:{p50:.15}}}],pvStrings:{source:{status:'ready',reason:'Dostępna krzywa AC'}}}};
 const group=forecastErrorGroups(d,'rolling',date,date).find(g=>g.experiment==='model_consensus');assert.equal(group.hours,1);assert.equal(group.scores.find(s=>s.id==='model_consensus').mae,Math.abs(.15-.1));
 assert.match(experimentAvailability(d,'pvstrings','rolling',date,date),/Dostępna krzywa AC/);assert.match(experimentAvailability(d,'pvstrings','rolling',date,date),/Brak wcześniejszej prognozy/);
 const html=comparisonOverview(d,{card:(a,b,c)=>c,esc:String,n:String,name:String},date,date);assert.match(html,/Pogoda PV — własna prognoza/);
});
