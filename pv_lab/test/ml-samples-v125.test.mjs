import test from 'node:test';import assert from 'node:assert/strict';
import {defaults} from '../src/defaults.mjs';
import {experimentalProviderDays} from '../src/forecast-lab.mjs';
import {forecastErrorGroups,mlSharedCohorts} from '../public/lab-comparison.js';
import {comparisonCohorts} from '../public/report-summary.js';
import {comparisonOverview} from '../public/comparison.js';
const H=3600000,DAY=24*H,t=Date.parse('2026-11-29T10:00:00Z');
test('current ML day totals convert Wh once and cap each quarter without calibrating or changing weights',()=>{
 const c=structuredClone(defaults),source={status:'ready',rows:[{start:t,p50:2000},{start:t+900000,p50:500},{start:t+DAY,p50:0}]},before=JSON.stringify([c,source]);c.inverter.limitW=4000;
 const rows=experimentalProviderDays(source,c);assert.equal(rows[0].originalKWh,2.5);assert.equal(rows[0].limitedKWh,1.5);assert.equal(rows[0].correctedKWh,null);assert.equal(rows[0].averageWeightPercent,0);assert.equal(rows[0].complete,false);assert.equal(rows[1].originalKWh,0);
 assert.deepEqual(source,JSON.parse(before)[1]);assert.deepEqual(experimentalProviderDays({...source,status:'stale'},c),[]);assert.deepEqual(experimentalProviderDays(null,c),[]);
});
function fixture(){
 const hours=Array.from({length:6},(_,i)=>({start:t-(5-i)*DAY,at:t-(5-i)*DAY-H,mode:'rolling',date:new Date(t-(5-i)*DAY).toISOString().slice(0,10),providers:['solar'],actualKWh:1,predictions:{pv_lab:i<3?2:1.1,solar:i<3?1:1.2}}));
 const days=hours.map(r=>({mode:r.mode,date:r.date,expectedHours:1,cohorts:comparisonCohorts([r],{hourly:true})}));
 return {config:{providers:[{id:'solar',enabled:true}]},reports:{hours,days},forecastLab:{comparison:hours.slice(-2).map(r=>({start:r.start,mode:r.mode,date:r.date,issuedAt:r.start-H,baseline:r.predictions.pv_lab,predictions:{ml:{p50:1.05}}}))}};
}
test('adding short ML history preserves the six-day provider sample and scores every ML member on the same two hours',()=>{
 const d=fixture(),before=JSON.stringify(d),groups=forecastErrorGroups(d,'rolling','2026-11-01','2026-11-30');
 assert.equal(groups[0].days,6);assert.equal(groups[0].hours,6);assert.equal(groups[1].days,2);assert.equal(groups[1].hours,2);assert.equal(groups[1].from,'2026-11-28');assert.equal(groups[1].to,'2026-11-29');
 assert.ok(groups[0].scores.every(s=>s.n===6));assert.ok(groups[1].scores.every(s=>s.n===2));assert.ok(Math.abs(groups[0].scores.find(s=>s.id==='pv_lab').mae-.55)<1e-9);assert.ok(Math.abs(groups[1].scores.find(s=>s.id==='pv_lab').mae-.1)<1e-9);assert.equal(JSON.stringify(d),before);
 const h={card:(a,b,c)=>a+b+c,esc:String,n:v=>Number.isFinite(v)?v.toFixed(3):'—',name:String},html=comparisonOverview(d,h,'2026-11-01','2026-11-30');assert.match(html,/Bez źródeł eksperymentalnych — pełna dostępna historia/);assert.match(html,/2026-11-24 – 2026-11-29 · 6 dni/);assert.match(html,/2026-11-28 – 2026-11-29 · 2 dni/);assert.doesNotMatch(html,/<summary>Pełna dostępna historia bez ML/);
});
test('missing actuals, later-issued ML and a different forecast horizon cannot leak into the common sample',()=>{
 const d=fixture();d.forecastLab.comparison[0].issuedAt=d.forecastLab.comparison[0].start;d.reports.hours.at(-1).actualKWh=null;
 const groups=forecastErrorGroups(d,'rolling','2026-11-01','2026-11-30');assert.equal(groups[0].hours,5);assert.equal(groups[1].hours,0);assert.equal(groups[1].from,null);assert.equal(forecastErrorGroups(d,'day_ahead','2026-11-01','2026-11-30')[0].hours,0);assert.deepEqual(mlSharedCohorts(d,'rolling','2026-11-01','2026-11-30'),{});
});
