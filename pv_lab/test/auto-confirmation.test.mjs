import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewAuto,compareAutoPlans,planSignature} from '../src/auto-policy.mjs';
const M=60000,H=60*M,now=Date.parse('2026-12-09T08:39:50Z'),early=Date.parse('2026-12-09T12:00:00Z');
function plan(start,cost=.62,stress=.62,imported=.92){return {devices:[{id:'dish_1_1',powerEntity:'sensor.test_dish',energyKWh:.92,scheduled:{start,end:start+H,energyKWh:.92}}],schedule:{devices:1,requested:1,cost,pessimisticCost:stress,additionalImportKWh:imported,surplusKWh:0,stressPeakImportW:1800,startsAt:start,finishesAt:start+H}};}
test('all-grid monetary ties prefer earlier starts despite machine-precision residues and incidental surplus',()=>{
 const a=plan(early,.6227932127333333,.6227932127333333),b=plan(early+15*M,.6227932127333332,.6227932127333333);b.schedule.surplusKWh=1e-14;
 assert.ok(compareAutoPlans(a,b)<0);assert.ok(compareAutoPlans(b,a)>0);assert.equal([b,a].sort(compareAutoPlans)[0],a);
 const cheaper=plan(early+15*M,.60,.60);assert.equal([a,cheaper].sort(compareAutoPlans)[0],cheaper);
 const differentEnergy=plan(early+15*M,.619,.619);differentEnergy.devices[0].energyKWh=1;differentEnergy.devices[0].scheduled.energyKWh=1;differentEnergy.schedule.additionalImportKWh=1;assert.equal([a,differentEnergy].sort(compareAutoPlans)[0],differentEnergy);
});
test('alternating equal-cost quarter-hour leaders do not restart confirmation until the original expensive start',()=>{
 let pending=null,decision;for(const [i,baseCost,aCost,bCost] of [[0,1.19,.6227932127333333,.6227932127333333],[1,1.05,.6227932127333333,.6227932127333332]]){
  const a=plan(early,aCost,.6227932127333333),b=plan(early+15*M,bCost,.6227932127333333);a.comparisonLabel='Start tania strefa';
  decision=reviewAuto(plan(now+126*M,baseCost,1.19),[b,a],pending,now+i*30*M+2*i*1000);pending=decision.pending;
 }
 assert.equal(decision.event.decision,'confirmed');assert.equal(decision.chosen.schedule.startsAt,early);assert.equal(decision.event.retainedCandidate,true);
});
test('a freshly re-evaluated pending candidate stays confirmable when a slightly cheaper leader appears',()=>{
 const base=plan(now+3*H,1.2,1.4),a=plan(early,.62,.62),first=reviewAuto(base,[a],null,now),b=plan(early+15*M,.60,.60),next=reviewAuto(base,[b,a],first.pending,now+30*M);
 assert.equal(next.chosen,a);assert.equal(next.event.bestAvailable.cost,.60);assert.equal(next.event.retainedCandidate,true);assert.equal(next.event.confirmation.firstAt,now);
});
test('a materially better new option, invalidated old risk or missing old slot does restart confirmation',()=>{
 const base=plan(now+3*H,1.4,1.4),a=plan(early,.8,.8),pending=reviewAuto(base,[a],null,now).pending,b=plan(early+15*M,.5,.5),at=now+29*M;
 const better=reviewAuto(base,[b,a],pending,at);assert.equal(better.chosen,null);assert.equal(better.pending.firstAt,at);assert.equal(better.event.candidate.cost,.5);
 const risky=plan(early,.8,2),risk=reviewAuto(base,[risky,b],pending,at);assert.equal(risk.chosen,null);assert.equal(risk.pending.firstAt,at);
 const absent=reviewAuto(base,[plan(early+15*M,.7,.7)],pending,at);assert.equal(absent.chosen,null);assert.equal(absent.pending.firstAt,at);
});
test('a mature and still safe confirmed improvement is executed instead of starting another wait for a new leader',()=>{
 const base=plan(now+3*H,1.4,1.4),a=plan(early,.8,.8),pending=reviewAuto(base,[a],null,now).pending,b=plan(early+15*M,.5,.5),result=reviewAuto(base,[b,a],pending,now+30*M);assert.equal(result.chosen,a);assert.equal(result.event.decision,'confirmed');assert.equal(result.event.bestAvailable.cost,.5);
});
test('time anomalies and stale confirmations cannot bypass the second fresh check',()=>{
 const base=plan(now+3*H,1.2,1.4),a=plan(early),signature=planSignature(a);
 for(const pending of [{signature,firstAt:now+M,lastAt:now+M},{signature,firstAt:now-60*M,lastAt:now-46*M},{signature,firstAt:now+M,lastAt:now-M}])assert.equal(reviewAuto(base,[a],pending,now).chosen,null);
});
