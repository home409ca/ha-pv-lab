import test from 'node:test';import assert from 'node:assert/strict';
import {autoCycleCounts,reconcileRuns,changeRunningProgramme,editRemaining,skipCycle,startCycleNow,remainingRequest} from '../src/flexible-execution.mjs';
import {syncExecutionRecord,observeExecution,archiveExecution} from '../src/execution-monitor.mjs';
import {executionActivity,runningWh} from '../src/appliance-live.mjs';
import {applyExecutionReceipt} from '../src/execution-plan.mjs';
const M=60000,t=Date.parse('2026-12-19T10:00:00Z');
function fixture(){
 const devices=['pralka','zmywarka'],config={timezone:'Europe/Warsaw',appliances:devices.map(id=>({id,name:id,powerEntity:'sensor.'+id,switchEntity:'switch.'+id,detection:{idleMinutes:3,minActiveMinutes:2}}))},library={profiles:devices.flatMap(id=>[30,60].map(minutes=>({id:id+minutes,name:id+' '+minutes,deviceId:id,defaultVariant:'typical',variants:{typical:{stepMinutes:5,name:id+' '+minutes,durationMinutes:minutes,energyKWh:minutes/60,wh:Array(minutes/5).fill(1000/12)}}})))},input={entries:devices.map(id=>({id,deviceId:id,powerEntity:'sensor.'+id,count:2,profileId:id+'60',variant:'typical'}))},cycles=devices.flatMap(id=>[1,2].map(n=>({key:id+'_'+n,id:id+'_'+n,name:id+' '+n,deviceId:id,powerEntity:'sensor.'+id,switchEntity:'switch.'+id,start:t+(n+1)*60*M,end:t+(n+2)*60*M,status:'pending',commandAt:null}))),state={request:{counts:{pralka:2,zmywarka:2},range:'today'},execution:{planId:'p',revision:1,enabled:true,mode:'flexible',auto:true,createdAt:t-M,plannerInput:input,library,cycles,horizon:{earliest:t-M,latest:t+10*60*M},changes:[]}},activity={devices:devices.map(id=>({id,powerEntity:'sensor.'+id,status:'idle',running:false,blockedUntil:t,idleSince:t-M}))};
 return {config,input,library,state,activity};
}
const run=(a,id,start=t)=>Object.assign(a.devices.find(d=>d.id===id),{status:'running',running:true,startedAt:start,observedSince:start,predictedEnd:start+60*M,blockedUntil:start+60*M,powerW:1000,activeMinutes:4});
test('2 washers and 2 dishwashers: each detected independent manual start consumes only its next cycle, once',()=>{
 const x=fixture();run(x.activity,'pralka');run(x.activity,'zmywarka');assert.equal(reconcileRuns(x.state,x.activity,x.config,x.input,x.library,t+4*M),true);assert.equal(x.state.runSessions.length,2);assert.deepEqual(remainingRequest(x.state).counts,{zmywarka:1,pralka:1});assert.equal(x.state.execution.cycles.filter(c=>c.status==='manual').length,2);
 reconcileRuns(x.state,x.activity,x.config,x.input,x.library,t+5*M);assert.equal(x.state.runSessions.length,2);assert.deepEqual(remainingRequest(x.state).counts,{zmywarka:1,pralka:1});
});
test('editing leaves physical cycles monitored and cancels all remaining timers in both Auto modes',()=>{
 for(const continuous of [false,true]){const x=fixture();run(x.activity,'pralka');reconcileRuns(x.state,x.activity,x.config,x.input,x.library,t+4*M);x.state.autoWatch={active:continuous,queue:{pralka:{}}};const q=editRemaining(x.state,t+5*M);assert.deepEqual(q.counts,{zmywarka:2,pralka:1});assert.equal(x.state.execution.cycles[0].status,'manual');assert.equal(x.state.execution.cycles.filter(c=>c.status==='cancelled').length,3);assert.equal(x.state.autoWatch.active,false);assert.equal(x.state.editingRemaining,true);assert.equal(archiveExecution(x.state).runSessions.length,1);}
});
test('actual programme changes keep original plan and pin the remaining future consumption shape',()=>{
 const x=fixture();run(x.activity,'pralka');reconcileRuns(x.state,x.activity,x.config,x.input,x.library,t+4*M);const session=x.state.runSessions[0];changeRunningProgramme(x.state,x.activity,x.config,x.input,x.library,{device_id:'pralka',session_id:session.id,profile_id:'pralka30',variant:'typical'},t+10*M);
 assert.equal(session.program.label,'pralka 30');assert.equal(session.changes.length,1);assert.equal(x.state.execution.plannerInput.entries[0].profileId,'pralka60');assert.equal(x.state.execution.cycles[0].actualProgram.label,'pralka 30');
 const live={snapshot:()=>structuredClone(x.activity)},view=executionActivity(live,x.config,x.input,x.library,[],t+10*M,x.state.runSessions),d=view.devices[0];assert.equal(d.blockedUntil,t+30*M);assert.ok(Math.abs(runningWh(d.curve,t+10*M,t+30*M)/1000-1/3)<1e-8);
 assert.throws(()=>changeRunningProgramme(x.state,x.activity,x.config,x.input,x.library,{device_id:'pralka',session_id:session.id,profile_id:'zmywarka30'},t+10*M),/program/);
});
test('finishing and starting a second cycle creates a new session and counts the remainder correctly',()=>{
 const x=fixture();run(x.activity,'pralka');reconcileRuns(x.state,x.activity,x.config,x.input,x.library,t+4*M);const d=x.activity.devices[0];Object.assign(d,{running:false,status:'idle',idleSince:t+60*M});reconcileRuns(x.state,x.activity,x.config,x.input,x.library,t+64*M);observeExecution(x.state,x.activity,t+64*M);run(x.activity,'pralka',t+70*M);reconcileRuns(x.state,x.activity,x.config,x.input,x.library,t+74*M);assert.equal(x.state.runSessions.length,2);assert.equal(x.state.runSessions[0].end,t+60*M);assert.equal(remainingRequest(x.state).counts.pralka,0);
});
test('skip affects just one pending cycle; explicit start respects availability, overlap and laundry deadline',()=>{
 const x=fixture();skipCycle(x.state,'zmywarka_2',t);assert.equal(remainingRequest(x.state).counts.zmywarka,1);startCycleNow(x.state,'zmywarka_1',x.activity,t);assert.equal(x.state.execution.cycles[2].start,t+5000);assert.equal(x.state.execution.cycles[0].start,t+120*M);
 run(x.activity,'pralka');assert.throws(()=>startCycleNow(x.state,'pralka_1',x.activity,t),/zakończenie/);x.activity.devices[0].status='idle';x.state.execution.cycles[0].finishWindows=[[t+180*M,t+240*M]];assert.throws(()=>startCycleNow(x.state,'pralka_1',x.activity,t),/termin/);
});
test('long actual programmes block due later cycles rather than overlapping physical work',()=>{
 const x=fixture();run(x.activity,'pralka',t-10*M);x.state.execution.cycles[0].status='sent';x.state.execution.cycles[0].commandAt=t-10*M;x.state.execution.cycles[1].start=t+30000;reconcileRuns(x.state,x.activity,x.config,x.input,x.library,t);assert.equal(x.state.execution.cycles[1].status,'blocked');assert.equal(remainingRequest(x.state).counts.pralka,1);
});
test('partially executed old plans retain the original set and get actual settlement only for completed cycles',()=>{
 const x=fixture(),original=structuredClone(x.state.execution.cycles),record={cycles:original.map(c=>({...c,id:c.key})),result:{schedule:{cost:2}}};run(x.activity,'pralka');reconcileRuns(x.state,x.activity,x.config,x.input,x.library,t+4*M);editRemaining(x.state,t+5*M);Object.assign(x.activity.devices[0],{running:false,status:'idle',idleSince:t+60*M});observeExecution(x.state,x.activity,t+64*M);syncExecutionRecord(record,x.state.lastExecution);assert.equal(record.confirmedExecuted,true);assert.equal(record.cycles.length,1);assert.equal(record.plannedCycles.length,4);assert.equal(record.result.schedule.cost,2);assert.equal(record.executionForecast.partial,true);
});
test('late receipts for an archived run never overwrite or arm the new plan',()=>{
 const x=fixture();const old=x.state.execution;old.cycles[0].status='sent';x.state.lastExecution=old;x.state.execution={planId:'new',enabled:true,cycles:[]};applyExecutionReceipt(x.state,{plan_id:'p',cycle_key:'pralka_1',status:'sent',at:t},t);assert.equal(x.state.execution.planId,'new');assert.equal(x.state.execution.enabled,true);
});

test('Auto keeps explicit cycle counts and rejects invalid requests without silently falling back to one',()=>{
 assert.deepEqual(autoCycleCounts({pralka:2,zmywarka:2}),{pralka:2,zmywarka:2});assert.equal(autoCycleCounts(undefined),undefined);for(const q of [{pralka:0,zmywarka:0},{pralka:8,zmywarka:1},{pralka:1.5,zmywarka:1}])assert.throws(()=>autoCycleCounts(q));
});
