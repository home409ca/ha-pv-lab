import test from 'node:test';
import assert from 'node:assert/strict';
import {defaults} from '../src/defaults.mjs';
import {optimizerDefaults} from '../src/optimizer-settings.mjs';
import {emptyLoad} from '../src/optimizer-load.mjs';
import {batchDefaults} from '../src/batch-planner.mjs';
import {migrateUnified,expandUnified,planUnified} from '../src/unified-planner.mjs';
import {washerFinishTime,laundryWindows,fitsLaundryWindow} from '../src/laundry-window.mjs';
import {dashboardInput,dashboardProposals} from '../src/dashboard-plan.mjs';
import {armExecution,reviewInputs,acceptReview} from '../src/execution-plan.mjs';
import {createAutoWatch} from '../src/auto-watch.mjs';
const H=3600000,Q=900000,now=Date.parse('2026-12-17T08:00:00Z'),lib={profiles:[]};
function fixture(){const c=structuredClone(defaults),o=optimizerDefaults(c,lib);c.location={latitude:52,longitude:21};o.load.baseW=0;o.load.uncertainty=0;o.riskWeight=0;const s=migrateUnified(batchDefaults(c,lib),o,c,lib);s.preset='today';s.entries.forEach(e=>e.count=0);const e=s.entries.find(e=>e.deviceId==='pralka');e.count=1;e.durationMinutes=60;e.energyKWh=1;e.unloadBy='16:00';const f={fullRows:Array.from({length:3*96},(_,i)=>({start:now+i*Q,wh:400}))};return {c,o,s,e,f};}
const run=(x,input=x.s,at=now)=>planUnified(x.f,[],x.c,input,x.o,emptyLoad(),null,new Map(),{},lib,at);
const ends=result=>[...result.analyses.cost,...result.analyses.pv,...result.autoPlans||[],...(result.comparisons||[]).map(r=>r.result)].flatMap(p=>p.devices.filter(d=>d.scheduled).map(d=>d.scheduled.end));
test('16:00 means completion from 13:00 to 16:00, all alternatives and references obey actual program duration',()=>{
 const x=fixture(),r=run(x),from=Date.parse('2026-12-17T12:00:00Z'),to=Date.parse('2026-12-17T15:00:00Z');assert.ok(ends(r).length>3);assert.ok(ends(r).every(t=>t>=from&&t<=to));
 assert.ok(fitsLaundryWindow([[from,to]],from));assert.ok(fitsLaundryWindow([[from,to]],to));assert.equal(fitsLaundryWindow([[from,to]],from-1),false);assert.equal(fitsLaundryWindow([[from,to]],to+1),false);
 x.e.durationMinutes=65;assert.ok(ends(run(x)).every(t=>t>=from&&t<=to));
});
test('both days has two separate windows, no overnight gap; past window cannot move to tomorrow without permission',()=>{
 const x=fixture();x.s.preset='both';const p=expandUnified(x.s,x.c,lib,x.o,now),windows=p.settings.devices[0].finishWindows;assert.equal(windows.length,2);assert.equal(fitsLaundryWindow(windows,Date.parse('2026-12-18T07:00:00Z')),false);
 const late=Date.parse('2026-12-17T16:00:00Z');x.s.preset='today';assert.equal(run(x,x.s,late).analyses.cost[0]?.schedule.devices??0,0);x.s.preset='tomorrow';assert.equal(run(x,x.s,late).analyses.cost[0].schedule.devices,1);
 for(const iso of ['2026-03-29T05:00:00Z','2026-10-25T05:00:00Z']){const t=Date.parse(iso),w=laundryWindows({unloadBy:'16:00'},{earliest:t,latest:t+16*H},'Europe/Warsaw');assert.equal(w[0][1]-w[0][0],3*H);}
});
test('request and saved settings retain limit independently; explicit clear restores unconstrained operation',()=>{
 const x=fixture(),raw={counts:{pralka:1,zmywarka:0},range:'today',goal:'cost',washer_finish_by:'16:30'},before=JSON.stringify(x.s),input=dashboardInput(raw,x.s,x.c,now,lib);assert.equal(input.entries.find(e=>e.deviceId==='pralka').unloadBy,'16:30');assert.equal(JSON.stringify(x.s),before);
 const result=run(x,input),state=dashboardProposals(result,raw,x.c,now);assert.equal(state.request.washer_finish_by,'16:30');assert.equal(dashboardInput({...raw,washer_finish_by:''},x.s,x.c,now,lib).entries.find(e=>e.deviceId==='pralka').unloadBy,'');
 const watch=createAutoWatch({washer_finish_by:'16:30',range:'today'},x.c,new Map(),now);assert.equal(watch.washer_finish_by,'16:30');assert.equal(JSON.parse(JSON.stringify(watch)).washer_finish_by,'16:30');
 for(const v of ['16:15','24:00',16,{},'evil'])assert.throws(()=>washerFinishTime(v));assert.equal(washerFinishTime(undefined),'');
});
test('Auto and both unlocked modes preserve windows through restart and every replan; locked plans remain fixed',()=>{
 for(const mode of ['fixed','finish','flexible']){const x=fixture(),result=run(x),state=dashboardProposals(result,{counts:{pralka:1,zmywarka:0},range:'today',goal:'cost'},x.c,now);state.approvedId=state.proposals[0].id;state.approvedAt=now;const armed=armExecution(state,result,x.c,mode,mode==='flexible',lib,now),restored=JSON.parse(JSON.stringify(armed)),windows=restored.execution.cycles[0].finishWindows;assert.equal(windows.length,1);
 const inputs=reviewInputs(restored.execution,now);for(const input of [inputs.baseline,inputs.candidate]){assert.equal(input.entries[0].unloadBy,'16:00');assert.ok(ends(run(x,input)).every(t=>fitsLaundryWindow(windows,t)));}}
});
test('execution refuses even a cheaper synthetic replan outside the saved laundry window',()=>{
 const x=fixture(),r=run(x),state=dashboardProposals(r,{counts:{pralka:1,zmywarka:0},range:'today',goal:'cost'},x.c,now);state.approvedId=state.proposals[0].id;state.approvedAt=now;const armed=armExecution(state,r,x.c,'flexible',true,lib,now),c=armed.execution.cycles[0];
 const scored=(start,cost)=>({analyses:{cost:[{schedule:{devices:1,requested:1,cost,pessimisticCost:cost,additionalImportKWh:cost,surplusKWh:1},devices:[{id:c.key+'_1',scheduled:{start,end:start+H}}]}]}});
 const before=scored(c.start,1),outside=scored(now+H,.2);assert.equal(acceptReview(armed,before,outside,now),false);assert.equal(acceptReview(armed,before,outside,now+30*60000),false);assert.match(armed.execution.reviewMessage,/trzygodzinne okno/);
});
