import test from 'node:test';import assert from 'node:assert/strict';
import {buildEnergyOutlook,reservedEnergy} from '../src/energy-outlook.mjs';
import {defaults} from '../src/defaults.mjs';
import {outlookGrid,outlookColor,renderEnergyOutlook,bindEnergyOutlook} from '../public/energy-outlook.js';
import {setUnifiedWindow} from '../public/unified-planning.js';
const H=3600000,Q=900000,DAY=24*H,t=Date.parse('2026-12-01T09:00:00Z');
function fixture(now=t){const config=structuredClone(defaults),fullRows=Array.from({length:16},(_,i)=>({start:t+i*Q,wh:250,staticWh:250,sources:[{provider:'a',correctedWh:200},{provider:'b',correctedWh:300}]}));return {config,now,forecast:{fullRows,calculatedAt:now,details:[{receivedAt:now}]},houseForecast:{at:now,rows:fullRows.map(r=>({start:r.start,wh:50,source:'historia domu'}))}};}
const first=x=>buildEnergyOutlook(x).days[0].rows.find(r=>r.start===t);
function execution(){return {execution:{cycles:[{key:'dish_1',powerEntity:'sensor.dish',start:t,end:t+H,status:'pending'}],plannerInput:{entries:[{id:'dish',profileId:null,energyKWh:.6,durationMinutes:60,variant:'typical'}]},library:{profiles:[]}}};}

test('hourly map converts Wh once, subtracts house and approved profiles, and keeps missing readings distinct from zero',()=>{
 const x=fixture();let r=first(x);assert.equal(r.pvKWh,1);assert.equal(r.houseKWh,.2);assert.equal(r.availableKWh,.8);assert.equal(r.reservedKWh,0);
 x.executionState=execution();r=first(x);assert.ok(Math.abs(r.reservedKWh-.6)<1e-10);assert.ok(Math.abs(r.availableKWh-.2)<1e-10);
 x.houseForecast.rows[0].wh=null;r=first(x);assert.equal(r.houseKWh,null);assert.equal(r.availableKWh,null);
 x.houseForecast.rows[0].wh=0;x.forecast.fullRows[0].wh=0;assert.equal(first(x).pvKWh,.75);
 x.forecast.fullRows.splice(1,1);assert.equal(first(x).pvKWh,null);
});
test('ongoing hour shows only its remaining fraction, without counting past production or prior export',()=>{
 const x=fixture(t+35*60000),r=first(x);assert.equal(r.partial,true);assert.equal(r.from,x.now);assert.ok(Math.abs(r.pvKWh-25/60)<1e-10);assert.ok(Math.abs(r.houseKWh-.2*25/60)<1e-10);assert.ok(Math.abs(r.availableKWh-.8*25/60)<1e-10);
 assert.ok(buildEnergyOutlook(x).days[0].rows.filter(r=>r.end<=x.now).every(r=>r.past));
});
test('completed, cancelled and proposed cycles reserve nothing; running cycles are not subtracted twice while the next cycle is reserved',()=>{
 const state=execution(),activity={devices:[{powerEntity:'sensor.dish',running:true}]};assert.equal(reservedEnergy(state,activity,t,t+H,t+1000).kWh,0);
 state.execution.cycles.push({...state.execution.cycles[0],key:'dish_2',start:t+H,end:t+2*H});assert.ok(Math.abs(reservedEnergy(state,activity,t+H,t+2*H,t+1000).kWh-.6)<1e-10);
 assert.equal(reservedEnergy({...state,cancelledAt:t},null,t,t+H,t).kWh,0);state.execution.cycles[0].observedStatus='completed';assert.equal(reservedEnergy(state,null,t,t+H,t).kWh,0);
 assert.equal(reservedEnergy({proposals:[{energyKWh:10}],approvedId:'p1'},null,t,t+H,t).kWh,0);
});
test('an unresolved frozen profile makes overlapping availability unknown rather than inventing free energy',()=>{
 const x=fixture();x.executionState=execution();x.executionState.execution.plannerInput.entries[0].profileId='missing';assert.equal(first(x).reservedKWh,null);x.executionState.execution.plannerInput.entries=[];const r=first(x);assert.equal(r.reservedKWh,null);assert.equal(r.availableKWh,null);assert.equal(buildEnergyOutlook(x).days[0].rows.find(r=>r.start===t+H).reservedKWh,0);
});
test('source spread shares the final corrections and requires complete source curves; it is never labelled a probability',()=>{
 const x=fixture();for(const r of x.forecast.fullRows)r.wh=125;let row=first(x);assert.equal(row.pvKWh,.5);assert.equal(row.uncertainty.kind,'providers');assert.equal(row.uncertainty.lower,.4);assert.equal(row.uncertainty.upper,.6);
 x.forecast.fullRows[0].sources.pop();row=first(x);assert.equal(row.uncertainty.providers,1);assert.equal(row.uncertainty.kind,'missing');assert.equal(row.uncertainty.lower,null);
 x.forecast.details[0].receivedAt=t-H;assert.equal(buildEnergyOutlook(x).stale,true);
});
test('empirical range uses only settled earlier matching history and reports coverage from original archived intervals',()=>{
 const x=fixture();x.context='same';x.records=Array.from({length:90},(_,i)=>{const start=t-(Math.floor(i/6)+1)*DAY+i%6*H;return {context:'same',mode:'rolling',trainEligible:true,start,date:new Date(start).toISOString().slice(0,10),settledAt:start+H,issuedAt:start-H,leadHours:1,baseline:1,actual:.5+(i%10)*.1,predictions:{band:{p10:.4,p90:1.5}}};});
 const r=first(x);assert.equal(r.uncertainty.kind,'history');assert.equal(r.uncertainty.samples,90);assert.equal(r.uncertainty.validation.n,90);assert.equal(r.uncertainty.validation.coverage,1);assert.ok(r.uncertainty.lower<=r.pvKWh&&r.uncertainty.upper>=r.pvKWh);
 x.records.push(...x.records.map(r=>({...r,actual:100,settledAt:t+DAY})),...x.records.map(r=>({...r,actual:100,context:'other'})));assert.equal(first(x).uncertainty.samples,90);assert.equal(first(x).uncertainty.validation.n,90);
});
test('DST grid preserves both autumn 02 hours and omits the missing spring hour without shifting energy between days',()=>{
 const config=structuredClone(defaults),autumn=buildEnergyOutlook({...fixture(Date.parse('2026-10-25T00:00:00Z')),config}),spring=buildEnergyOutlook({...fixture(Date.parse('2026-03-29T00:00:00Z')),config});
 assert.equal(autumn.days[0].rows.length,25);assert.equal(spring.days[0].rows.length,23);const grid=outlookGrid(autumn.days,config.timezone,true);assert.ok(grid.columns.some(c=>c.label==='02 (2)'));assert.notEqual(grid.days[0].cells['02_1'].start,grid.days[0].cells['02_2'].start);assert.equal(outlookGrid(spring.days,config.timezone,true).days[0].cells['02_1'],undefined);
});
test('outlook is read-only, bounds its horizon and renders accessible selectable cells and explicit uncertainty details',()=>{
 const x=fixture(),before=JSON.stringify(x),o=buildEnergyOutlook(x);assert.equal(JSON.stringify(x),before);assert.equal(o.days.length,7);assert.equal(o.days[0].complete,false);assert.equal(o.days[0].pvKWh,null);
 const h={card:(a,b,c)=>a+b+c,esc:String,n:v=>Number.isFinite(v)?v.toFixed(2):'—',date:t=>new Date(t).toISOString()},html=renderEnergyOutlook({energyOutlook:o,config:x.config},h);assert.match(html,/data-outlook-hour=/);assert.match(html,/aria-pressed=/);assert.match(html,/nie P10–P90/);assert.match(html,/Zarezerwowane cykle/);assert.match(html,/nie zapisuje ani nie uruchamia/);assert.equal(outlookColor(null,1,'pvKWh'),'');assert.throws(()=>setUnifiedWindow(t,t));
});
test('map bindings switch views without network requests and planner navigation requires an explicit button click',()=>{
 const listeners=new Map(),cell={dataset:{outlookHour:String(t)},addEventListener:(name,fn)=>listeners.set('cell',fn)},plan={dataset:{outlookPlan:String(t),outlookDate:'2026-12-01'},addEventListener:(name,fn)=>listeners.set('plan',fn)},previous=globalThis.document;let renders=0,chosen=null;
 globalThis.document={querySelectorAll:s=>s==='[data-outlook-hour]'?[cell]:s==='[data-outlook-plan]'?[plan]:[],getElementById:()=>null};try{bindEnergyOutlook({},()=>renders++,(...args)=>chosen=args);assert.equal(chosen,null);listeners.get('cell')();assert.equal(renders,1);assert.equal(chosen,null);listeners.get('plan')();assert.deepEqual(chosen,[t,'2026-12-01']);}finally{globalThis.document=previous;}
});
