import test from 'node:test';
import assert from 'node:assert/strict';
import {capturedExecutionCycles,observeExecution,executionBlocksPlanning,archiveExecution,syncExecutionRecord} from '../src/execution-monitor.mjs';
import {detectionDefaults} from '../src/appliances.mjs';
import {renderPlanVerification} from '../public/plan-verification.js';
const M=60000,now=Date.parse('2026-12-18T10:00:00Z'),entity='sensor.washer';
const config={appliances:[{id:'pralka',name:'Pralka',powerEntity:entity,energyEntity:'',detection:{...detectionDefaults,idleMinutes:3}}]};
function fixture(){
 const measurements=Array.from({length:50},(_,i)=>({at:now+i*M,values:{[entity]:i>=5&&i<35?1000:0},validUntil:{[entity]:now+(i+3)*M}}));
 const cycle={key:'pralka_1',id:'pralka_1',powerEntity:entity,start:now+5*M,end:now+45*M,commandAt:now+5*M,status:'sent',finishWindows:[[now+30*M,now+60*M]]};
 return {record:{id:'r',timezone:'Europe/Warsaw',cycles:[structuredClone(cycle)],measurements},state:{cancelledAt:now+48*M,execution:{planId:'p',enabled:false,auto:false,cycles:[cycle],expectedTotal:{cost:.2,importKWh:.1},horizon:{latest:now+60*M},changes:[]}}};
}
test('upgrade recovers a cancelled sent cycle from expiring saved power; preserves original schedule and deadline outcome',()=>{
 const {record,state}=fixture(),original=structuredClone(record.cycles),execution=state.execution;
 const history=capturedExecutionCycles(record,config,now+50*M);assert.equal(history.length,1);
 assert.equal(observeExecution(state,{devices:[]},now+50*M,history),true);assert.equal(state.execution,null);
 syncExecutionRecord(record,execution);assert.equal(record.confirmedExecuted,true);assert.equal(record.cycles[0].end,now+35*M);assert.deepEqual(record.plannedCycles,original);assert.equal(record.observedCycles[0].finishWindowMet,true);assert.match(record.observedCycles[0].source,/minutowe/);assert.equal(record.executionForecast.cost,.2);assert.equal(executionBlocksPlanning(state),false);
 assert.equal(observeExecution(state,{devices:[]},now+51*M,history),false);
});
test('missing telemetry or missing idle confirmation never creates a paid completed cycle',()=>{
 for(const variant of ['gap','ongoing','no-start']){const {record}=fixture();if(variant==='gap')record.measurements.splice(15,8);if(variant==='ongoing')record.measurements=record.measurements.slice(0,35);if(variant==='no-start')for(const p of record.measurements)p.values[entity]=0;assert.equal(capturedExecutionCycles(record,config,now+34*M).length,0,variant);}
 const {record}=fixture();record.measurements.splice(15,8);assert.equal(capturedExecutionCycles(record,config,now+50*M).length,0);
});
test('an uncertain start anchor after the command can be observed; an unrelated run tomorrow cannot',()=>{
 for(const delay of [M,24*60*M]){const {state}=fixture();delete state.cancelledAt;const cycle=state.execution.cycles[0];observeExecution(state,{devices:[{powerEntity:entity,status:'running',running:true,startedAt:null,observedSince:cycle.commandAt+delay}]},cycle.commandAt+delay+M);assert.equal(state.execution.cycles[0].observedStatus,delay===M?'running':undefined);}
});
test('future commands still block replacement, physical work does not; earlier running records survive multiple previews',()=>{
 const {state}=fixture();assert.equal(executionBlocksPlanning(state),false);delete state.cancelledAt;assert.equal(executionBlocksPlanning(state),false);state.execution.cycles[0].status='pending';assert.equal(executionBlocksPlanning(state),true);state.cancelledAt=now;assert.equal(executionBlocksPlanning(state),false);
 const previous={planId:'old',cycles:[],horizon:{latest:now}};state.lastExecution=previous;const copy=archiveExecution(state);assert.equal(copy.lastExecution.planId,'p');assert.equal(copy.previousExecutions[0].planId,'old');assert.equal(state.lastExecution,previous);
});
test('archived physical work finishes while a different future plan remains armed',()=>{
 const {state,record}=fixture(),older=state.execution,future={planId:'future',enabled:true,cycles:[{status:'pending'}]};const history=capturedExecutionCycles(record,config,now+50*M);
 const archived={lastExecution:older};assert.equal(observeExecution(archived,{devices:[]},now+50*M,history),true);assert.ok(older.finishedAt);assert.equal(future.enabled,true);
});
test('report shows actual deadline adherence and chronological Auto estimates even before settlement',()=>{
 const {record,state}=fixture(),execution=state.execution;observeExecution(state,{devices:[]},now+50*M,capturedExecutionCycles(record,config,now+50*M));syncExecutionRecord(record,execution);record.executionAudit={decisions:[{at:now,keptStart:now+5*M,keptCost:.2,candidateStart:now+10*M,candidateCost:.1,reason:'Zachowano godziny'}]};
 const h={date:String,esc:String,n:v=>String(v)},html=renderPlanVerification(record,h);assert.match(html,/Zakończono w wymaganym oknie/);assert.match(html,/Przebieg decyzji Auto/);assert.match(html,/nie oznaczają zmiany taryfy/);assert.match(html,/Brak danych nie jest zerowym kosztem/);
});
