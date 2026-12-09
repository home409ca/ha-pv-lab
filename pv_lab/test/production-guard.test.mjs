import test from 'node:test';
import assert from 'node:assert/strict';
import {productionGuard,guardedReviewForecast,executionReviewDue} from '../src/production-guard.mjs';
import {reviewAuto,AUTO_POLICY} from '../src/auto-policy.mjs';
import {defaults} from '../src/defaults.mjs';
import {armExecution,reviewInputs,acceptReview} from '../src/execution-plan.mjs';
import {planUnified} from '../src/unified-planner.mjs';
import {optimizerDefaults} from '../src/optimizer-settings.mjs';
import {emptyLoad} from '../src/optimizer-load.mjs';
const M=60000,H=60*M,Q=15*M,now=Date.parse('2026-12-09T10:00:00Z'),c={...structuredClone(defaults),location:{latitude:50.3,longitude:21.4}};
function fixture(ratio=.1){const rows=Array.from({length:40},(_,i)=>({start:now-H+i*Q,staticWh:250,wh:75}));return {published:[{at:now-H-Q,rows}],samples:Array.from({length:61},(_,i)=>({at:now-H+i*M,power:1000*ratio,status:'On-grid',voltageFlag:'normal',snowFresh:true})),forecast:{calculatedAt:now,fullRows:rows,rows:rows.filter(r=>r.start+Q>now)}};}
test('one hour at ten percent yields a ten-percent execution scenario from forecasts known before measurement',()=>{const x=fixture(),g=productionGuard(x.published,x.samples,c,now);assert.equal(g.active,true);assert.equal(g.severe,true);assert.equal(g.coveredMinutes,60);assert.ok(Math.abs(g.actualKWh-.1)<1e-8);assert.ok(Math.abs(g.expectedKWh-1)<1e-8);assert.ok(Math.abs(g.factor-.1)<1e-8);});
test('missing samples, sparse coverage, bad status, stale readings, missing original forecasts and little daylight energy cannot manufacture low production',()=>{
 const x=fixture();for(const samples of [[],x.samples.slice(5),x.samples.slice(0,-5),x.samples.map(s=>({...s,snowFresh:false})),x.samples.map(s=>({...s,status:'Fault'})),x.samples.map(s=>({...s,voltageFlag:'high'})),x.samples.filter((_,i)=>i%5===0)])assert.equal(productionGuard(x.published,samples,c,now).active,false);
 assert.equal(productionGuard([],x.samples,c,now).active,false);
 assert.equal(productionGuard([{at:now,rows:x.published[0].rows}],x.samples,c,now).eligible,false);
 assert.equal(productionGuard([{at:now-H-Q,rows:x.published[0].rows.map(r=>({...r,staticWh:5}))}],x.samples,c,now).eligible,false);
});
test('later forecasts never rewrite observed performance and valid zero is distinct from missing',()=>{const x=fixture(0),later={at:now,rows:x.published[0].rows.map(r=>({...r,staticWh:10000}))},g=productionGuard([...x.published,later],x.samples,c,now);assert.ok(Math.abs(g.expectedKWh-1)<1e-8);assert.equal(g.active,true);assert.equal(g.factor,0);assert.equal(productionGuard(x.published,x.samples.map(s=>({...s,power:null})),c,now).active,false);});
test('guard caps absolute production once, preserves stronger snow limits, does not alter tomorrow, history or the primary forecast',()=>{
 const x=fixture(),g=productionGuard(x.published,x.samples,c,now);x.forecast.fullRows.push({start:now+24*H,staticWh:250,wh:75});x.forecast.fullRows.find(r=>r.start===now+Q).wh=5;const before=JSON.stringify(x.forecast),f=guardedReviewForecast(x.forecast,g,c,now);
 assert.ok(Math.abs(f.fullRows.find(r=>r.start===now).wh-25)<1e-8);assert.equal(f.fullRows.find(r=>r.start===now+Q).wh,5);assert.equal(f.fullRows.find(r=>r.start===now-H).wh,75);assert.equal(f.fullRows.at(-1).wh,75);assert.equal(JSON.stringify(x.forecast),before);assert.equal(guardedReviewForecast(x.forecast,{active:false},c,now),x.forecast);
});
test('recovered production releases the review-only cap instead of preserving a false snow diagnosis',()=>{const x=fixture(.8),g=productionGuard(x.published,x.samples,c,now);assert.equal(g.active,false);assert.equal(g.factor,1);});
const execution=(minutes,mode='flexible')=>({enabled:true,mode,lastReviewAt:now-2*M,cycles:[{status:'pending',start:now+minutes*M}]});
test('preflight wakes at twenty minutes despite a recent ordinary check and never bypasses fixed mode or the fifteen-minute lock',()=>{
 assert.equal(executionReviewDue(execution(20),now),true);assert.equal(executionReviewDue(execution(19),now),true);assert.equal(executionReviewDue(execution(15),now),false);assert.equal(executionReviewDue(execution(25),now),false);assert.equal(executionReviewDue(execution(19,'fixed'),now),false);assert.equal(executionReviewDue({...execution(19),lastReviewAt:now-1000},now),false);assert.equal(executionReviewDue({...execution(19),lastCheck:{at:now-2*M,preflight:true}},now),false);assert.equal(executionReviewDue({...execution(80),lastReviewAt:now-30*M},now),true);
});
const plan=(start,cost,stress=cost)=>({devices:[{id:'dish_1_1',scheduled:{start,end:start+H}}],schedule:{requested:1,devices:1,cost,pessimisticCost:stress,startsAt:start}});
test('severe measured deterioration can confirm a worthwhile preflight change without another thirty-minute delay',()=>{
 const x=fixture(),g=productionGuard(x.published,x.samples,c,now),base=plan(now+20*M,1.3,1.5),cheap=plan(now+3*H,.7,.7),evidence={preflight:true,productionGuard:g};cheap.comparisonLabel='Start tania strefa';
 const r=reviewAuto(base,[cheap],null,now,AUTO_POLICY,evidence);assert.equal(r.chosen,cheap);assert.equal(r.event.decision,'confirmed_production_drop');assert.equal(r.event.cheap[0].cost,.7);
 assert.equal(reviewAuto(base,[cheap],null,now,AUTO_POLICY).chosen,null);assert.equal(reviewAuto(base,[cheap],null,now,AUTO_POLICY,{...evidence,preflight:false}).chosen,null);assert.equal(reviewAuto(base,[cheap],null,now+3*M,AUTO_POLICY,evidence).chosen,null);
});
test('production shortfall does not waive saving thresholds, risk protection or complete-plan requirements',()=>{const x=fixture(),e={preflight:true,productionGuard:productionGuard(x.published,x.samples,c,now)},base=plan(now+20*M,1,1.2);assert.equal(reviewAuto(base,[plan(now+H,.95,1)],null,now,AUTO_POLICY,e).event.decision,'kept_threshold');assert.equal(reviewAuto(base,[plan(now+H,.6,2)],null,now,AUTO_POLICY,e).event.decision,'kept_risk');assert.equal(reviewAuto(null,[plan(now+H,.6)],null,now,AUTO_POLICY,e).chosen,null);});

test('real planner can move an 11:45 approved start to the winter cheap period after a measured ten-percent shortfall',()=>{
 const x=fixture(),check=now+25*M,start=now+45*M,appliance=c.appliances.find(a=>a.id==='zmywarka'),cycle={id:'dish_1',deviceId:appliance.id,name:'Zmywarka',powerEntity:appliance.powerEntity,start,end:start+H,energyKWh:1},input={version:1,preset:'custom',earliest:check,latest:now+7*H,mode:'hourly',entries:[{id:'dish',deviceId:appliance.id,powerEntity:appliance.powerEntity,name:'Zmywarka',count:1,profileId:null,variant:'typical',energyKWh:1,durationMinutes:60,finishBy:'',finishDate:'',template:null}]},source={settings:input,range:{earliest:check,latest:now+7*H}},state=armExecution({approvedId:'p0',proposals:[{id:'p0',complete:true,cycles:[cycle]}]},source,c,'flexible',true,{profiles:[]},check-2*H),g=productionGuard(x.published,x.samples.map(s=>({...s,at:s.at+25*M})),c,check),o=optimizerDefaults(c);
 o.load.baseW=300;o.load.uncertainty=0;o.riskWeight=0;
 const measuredConfig=structuredClone(c);measuredConfig.grid.confirmed=true;
 const measured=[{at:check,gridBalance:-.0833333333,gridBalanceReported:check}],forecast={fullRows:Array.from({length:196},(_,i)=>({start:now-H+i*Q,staticWh:500,wh:500}))},f=guardedReviewForecast(forecast,g,c,check),inputs=reviewInputs(state.execution,check),run=input=>planUnified(f,measured,measuredConfig,input,o,emptyLoad(),null,new Map(),{},{profiles:[]},check,null,{auto:true}),before=run(inputs.baseline),after=run(inputs.candidate);
 assert.equal(g.active,true);assert.ok(before.analyses.cost[0].schedule.cost>=1.29,JSON.stringify({guard:g,before:before.analyses.cost[0].schedule,errors:before.analyses.cost[0].devices}));assert.equal(acceptReview(state,before,after,check,{preflight:true,productionGuard:g}),true);assert.ok(state.execution.cycles[0].start>=now+2*H);assert.ok(state.execution.cycles[0].start<now+4*H);assert.ok(state.execution.expectedTotal.cost<.7);assert.equal(state.execution.lastCheck.productionGuard.ratio,g.ratio);
});
