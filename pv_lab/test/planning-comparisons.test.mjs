import test from 'node:test';import assert from 'node:assert/strict';
import {comparisonRequests} from '../src/planning-comparisons.mjs';
import {defaults} from '../src/defaults.mjs';import {optimizerDefaults} from '../src/optimizer-settings.mjs';import {planUnified,migrateUnified} from '../src/unified-planner.mjs';import {batchDefaults} from '../src/batch-planner.mjs';import {emptyLoad} from '../src/optimizer-load.mjs';
const H=3600000,Q=900000;
function fixture(day='2026-01-12'){const c=structuredClone(defaults),os=optimizerDefaults(c),now=Date.parse(day+'T07:00:00Z'),range={earliest:now,latest:now+12*H},f={fullRows:Array.from({length:56},(_,i)=>({start:now+i*Q,wh:Math.floor(i/4)===4?1000:100}))};os.load.baseW=0;os.load.uncertainty=0;const s=migrateUnified(batchDefaults(c,{profiles:[]}),os,c,{profiles:[]});s.preset='custom';s.earliest=range.earliest;s.latest=range.latest;s.entries[0].count=2;s.entries[1].count=1;return {c,os,now,range,f,s};}
function run(x){return planUnified(x.f,[],x.c,x.s,x.os,emptyLoad(),null,new Map(),{}, {profiles:[]},x.now);}
test('reference tariff starts use configured winter and summer windows in installation timezone',()=>{for(const [day,utc] of [['2026-01-12','12:00'],['2026-07-13','13:00']]){const x=fixture(day),rows=comparisonRequests(x.f,x.range,x.c,x.os);assert.equal(rows.find(r=>r.kind==='cheap').at,Date.parse(day+'T'+utc+':00Z'));}const x=fixture();x.os.tariff.winterOffPeak=[[660,720],[1320,1440]];assert.equal(comparisonRequests(x.f,x.range,x.c,x.os).find(r=>r.kind==='cheap').at,Date.parse('2026-01-12T10:00:00Z'));});
test('peak uses full hourly energy, earliest tie, and never invents a missing hour',()=>{const x=fixture();let peak=comparisonRequests(x.f,x.range,x.c,x.os).find(r=>r.kind==='peak');assert.equal(peak.at,x.now+4*H);assert.equal(peak.peakKWh,4);x.f.fullRows=x.f.fullRows.filter(r=>r.start!==x.now+4*H);peak=comparisonRequests(x.f,x.range,x.c,x.os).find(r=>r.kind==='peak');assert.equal(peak.at,x.now+Q);x.f.fullRows=[];assert.equal(comparisonRequests(x.f,x.range,x.c,x.os).find(r=>r.kind==='peak').at,null);});
test('fixed starts schedule complete appliance combination with resource locks and visible duplicate links',()=>{const x=fixture(),result=run(x);assert.equal(result.comparisons.length,3);for(const row of result.comparisons){assert.equal(row.result.schedule.devices,3);assert.equal(row.result.schedule.startsAt,row.at);const washers=row.result.devices.filter(d=>d.id.startsWith('pralka')).map(d=>d.scheduled).sort((a,b)=>a.start-b.start);assert.ok(washers[0].end<=washers[1].start);assert.ok(row.result.devices.filter(d=>d.scheduled).every(d=>d.scheduled.start>=row.at));}assert.ok(result.comparisons.some(row=>row.matchedPlan.cost));});
test('fixed starts respect deadlines and do not silently move a past anchor',()=>{const x=fixture();x.s.entries[0].finishBy='14:00';const result=run(x),cheap=result.comparisons.find(r=>r.kind==='cheap');assert.ok(cheap.result.schedule.devices<cheap.result.schedule.requested);assert.match(cheap.status,/Nie mieści/);x.s.earliest=x.now+7*H;const late=run(x).comparisons;assert.ok(late.every(r=>r.result.schedule.devices===0));assert.ok(late.every(r=>r.status.includes('minęła')));});
test('all-day cheap weekend is identified as such rather than promised a tariff saving',()=>{const x=fixture('2026-01-11');assert.match(comparisonRequests(x.f,x.range,x.c,x.os).find(r=>r.kind==='cheap').note,/Cały dzień/);});


test('card keeps peak/tariff references independently from first three and can approve either',async()=>{const {dashboardProposals,approveDashboard,dashboardPublic}=await import('../src/dashboard-plan.mjs'),{armExecution}=await import('../src/execution-plan.mjs');const x=fixture(),result=run(x),state=dashboardProposals(result,{goal:'cost',range:'today',counts:{pralka:2,zmywarka:1}},x.c,x.now);assert.equal(state.references.length,3);assert.ok(state.references.every(p=>p.complete&&p.label));const ref=state.references.find(p=>p.kind==='cheap'),approved=approveDashboard(state,ref.id,state.id,{devices:[]},x.now,new Set(['zmywarka','pralka'])),armed=armExecution(approved,result,x.c,'finish',false,{profiles:[]},x.now);assert.equal(dashboardPublic(armed,x.now).selected.id,ref.id);assert.equal(armed.execution.cycles.length,3);assert.ok(armed.execution.timeline.length>0);assert.equal(armed.execution.cycles[0].start,ref.start);});


test('gross PV peak can match cheap start and still buy the entire cycle when house consumes all PV',()=>{
 const x=fixture();x.os.load.baseW=5000;x.s.entries.forEach(e=>{e.count=e.deviceId==='zmywarka'?1:0;e.energyKWh=.91;e.durationMinutes=60;});
 x.f.fullRows.forEach((r,i)=>r.wh=Math.floor(i/4)===5?1000:100);
 const result=run(x),cheap=result.comparisons.find(r=>r.kind==='cheap'),peak=result.comparisons.find(r=>r.kind==='peak');assert.equal(cheap.at,peak.at);assert.equal(peak.peakKWh,4);
 assert.ok(Math.abs(cheap.result.schedule.additionalImportKWh-.91)<1e-9);assert.ok(Math.abs(cheap.result.schedule.cost-.91*.68)<1e-9);assert.equal(cheap.result.schedule.cost.toFixed(2),'0.62');
 assert.ok(cheap.result.timeline.some(r=>r.pvKWh===1&&r.baseKWh===1.25));
});


test('ongoing cheap zone and PV peak recalculate exact future quarter instead of discarding the entire active window',()=>{
 const x=fixture();const now=Date.parse('2026-01-12T12:20:00Z');x.f.fullRows.forEach((r,i)=>r.wh=Math.floor(i/4)===5?1000:100);
 const range={earliest:now,latest:now+6*H},refs=comparisonRequests(x.f,range,x.c,x.os,now).filter(r=>r.kind!=='now');for(const ref of refs){assert.equal(ref.at,Date.parse('2026-01-12T12:30:00Z'));assert.equal(ref.ongoing,true);assert.ok(ref.at<ref.windowEnd);assert.equal(ref.windowStart,Date.parse('2026-01-12T12:00:00Z'));}
 x.now=now;x.s.earliest=now;x.s.latest=range.latest;x.s.entries.forEach(e=>e.count=e.deviceId==='zmywarka'?1:0);const result=run(x);for(const ref of result.comparisons.filter(r=>r.kind!=='now')){assert.equal(ref.result.schedule.startsAt,Date.parse('2026-01-12T12:30:00Z'));assert.equal(ref.result.schedule.devices,1);}
 const ended=comparisonRequests(x.f,{earliest:Date.parse('2026-01-12T14:00:00Z'),latest:range.latest},x.c,x.os).filter(r=>r.kind!=='now');assert.ok(ended.every(r=>r.windowEnd<=Date.parse('2026-01-12T14:00:00Z')));
});


test('13:15 is blocked during idle confirmation until 13:19:20; full hourly plan starts at 14, then 13:15 becomes legal once idle is confirmed',async()=>{
 const {dashboardProposals}=await import('../src/dashboard-plan.mjs');const x=fixture('2026-11-23'),now=Date.parse('2026-11-23T12:04:22Z'),blockedUntil=Date.parse('2026-11-23T12:19:20Z');x.s.earliest=now;x.s.latest=now+4*H;x.s.entries.forEach(e=>{e.count=e.deviceId==='zmywarka'?1:0;e.durationMinutes=60;});
 const activity={key:'observing',devices:x.c.appliances.map(d=>({id:d.id,name:d.name,powerEntity:d.powerEntity,status:'observing',powerW:0,blockedUntil}))};
 const run=a=>planUnified(x.f,[],x.c,x.s,x.os,emptyLoad(),null,new Map(),{}, {profiles:[]},now,a),result=run(activity),ref=result.comparisons.find(r=>r.kind==='cheap');assert.equal(ref.result.schedule.devices,0);assert.match(ref.status,/13:19:20/);assert.match(ref.status,/14:00:00/);assert.ok(result.analyses.cost[0].schedule.startsAt>=Date.parse('2026-11-23T13:00:00Z'));
 const view=dashboardProposals(result,{goal:'cost',range:'today',counts:{zmywarka:1,pralka:0}},x.c,now),p=view.references.find(p=>p.kind==='cheap');assert.equal(p.cost,null);assert.equal(p.importKWh,null);assert.equal(p.missing[0].reason,p.status);
 const idle=run({key:'idle',devices:activity.devices.map(d=>({...d,status:'idle',blockedUntil:now}))}).comparisons.find(r=>r.kind==='cheap');assert.equal(idle.result.schedule.devices,1);assert.equal(idle.result.schedule.startsAt,Date.parse('2026-11-23T12:15:00Z'));
});
