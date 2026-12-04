import test from 'node:test';import assert from 'node:assert/strict';
import {buildDaySummary} from '../src/day-summary.mjs';import {buildEnergyOutlook} from '../src/energy-outlook.mjs';
import {createHouseForecast} from '../src/house-forecast.mjs';import {defaults} from '../src/defaults.mjs';
import {optimizerDefaults} from '../src/optimizer-settings.mjs';import {emptyLoad,importLoadStatistics,mergeWholeLoadHours} from '../src/optimizer-load.mjs';
import {dayBounds} from '../public/presentation.js';import {renderDaySummary,bindDaySummary} from '../public/day-summary.js';
const H=3600000,Q=900000,t=Date.parse('2026-12-04T10:15:00Z'),zone='Europe/Warsaw',today='2026-12-04',c={...structuredClone(defaults),location:{latitude:50.3,longitude:21.4}};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
const h={n:(x,d=2)=>Number.isFinite(x)?x.toFixed(d):'—',esc:String,date:x=>new Date(x).toISOString(),card:(a,b,c)=>a+b+c};
function outlookDay(date,extra={}){const [a,b]=dayBounds(date,zone);return {date,pvKWh:24,houseKWh:12,reservedKWh:1,availableKWh:11,complete:true,rows:Array.from({length:(b-a)/H},(_,i)=>({start:a+i*H,past:false,pvKWh:1,houseKWh:.5,reservedKWh:0,availableKWh:.5,providerKWh:{a:.8,b:1.2},houseSources:['historia'],uncertainty:{kind:'providers'}})),...extra};}
function fixture(extra={}){return {outlook:{forecastAt:t,houseAt:t,stale:false,days:[outlookDay(today),outlookDay('2026-12-05')]},forecast:{actualTodayKWh:2},reports:{days:[]},zone,now:t,...extra};}
test('today separates already produced PV from remaining PV while all main values cover the same future period',()=>{
 const x=fixture(),before=JSON.stringify(x),s=buildDaySummary(x),a=s.upcoming[0],b=s.upcoming[1];assert.equal(a.scope,'remaining');assert.equal(a.from,t);assert.equal(a.pvKWh,24);assert.equal(a.actualPVSoFarKWh,2);assert.equal(a.totalPVKWh,26);assert.equal(a.demandKWh,13);assert.equal(a.availableKWh,11);assert.equal(b.scope,'full_day');assert.equal(b.totalPVKWh,24);assert.equal(JSON.stringify(x),before);
 x.forecast.actualTodayKWh=null;assert.equal(buildDaySummary(x).upcoming[0].totalPVKWh,null);
});
test('daily uncertainty uses complete provider curves and never adds hourly P10/P90 into a claimed daily interval',()=>{
 const x=fixture(),a=buildDaySummary(x).upcoming[1];assert.equal(a.uncertainty.kind,'providers');near(a.uncertainty.lower,19.2);near(a.uncertainty.upper,28.8);
 x.outlook.days[1].rows[3].providerKWh={};assert.equal(buildDaySummary(x).upcoming[1].uncertainty.kind,'missing');
 x.outlook.days[1].rows.forEach(r=>{r.providerKWh={};r.uncertainty={kind:'history',lower:1,upper:9};});const u=buildDaySummary(x).upcoming[1].uncertainty;assert.equal(u.lower,null);assert.equal(u.hoursWithHistoricalBand,24);
});
test('missing PV, unknown house and unknown reservations stay missing rather than optimistic zero energy',()=>{
 for(const field of ['pvKWh','houseKWh','reservedKWh']){const x=fixture();x.outlook.days[0][field]=null;x.outlook.days[0].availableKWh=null;const a=buildDaySummary(x).upcoming[0];assert.equal(a.availableKWh,null);if(field!=='pvKWh')assert.equal(a.demandKWh,null);}
 const x=fixture();x.outlook.days[0].pvKWh=0;assert.equal(buildDaySummary(x).upcoming[0].pvKWh,0);
});
test('matched forecast comparison uses paired measured hours and not an unrelated full-day or counter total',()=>{
 const report={date:today,mode:'day_ahead',expectedHours:9,actualHours:8,actualSum:20,paired:{pv_lab:{n:3,actualKWh:2,forecastKWh:3}}},s=buildDaySummary(fixture({reports:{days:[report]}}));const a=s.upcoming[0];assert.equal(a.actualPVSoFarKWh,2);assert.deepEqual(a.comparison,{hours:3,expectedHours:9,complete:false,forecastKWh:3,actualKWh:2,differenceKWh:-1});
});
function actualRows(date,{pv=2,house=1}={}){const [a,b]=dayBounds(date,zone);return Array.from({length:(b-a)/H},(_,i)=>[a+i*H,house,pv,.2,.3]);}
test('whole-house measurements require the full local day, include executed devices once and keep import/export distinct',()=>{
 const date='2026-12-03',rows=actualRows(date),s=buildDaySummary(fixture({wholeHourRows:rows})),a=s.previous[0].actual;assert.equal(a.complete,true);assert.equal(a.expectedHours,24);assert.equal(a.pvKWh,48);assert.equal(a.houseKWh,24);assert.equal(a.availableKWh,24);near(a.exportKWh,7.2);near(a.importKWh,4.8);
 const incomplete=buildDaySummary(fixture({wholeHourRows:rows.slice(1)})).previous[0].actual;assert.equal(incomplete.complete,false);assert.equal(incomplete.houseKWh,null);assert.equal(incomplete.availableKWh,null);assert.equal(incomplete.hours,23);
});
test('surplus sums positive hourly balances instead of netting night consumption against daytime availability',()=>{
 const rows=actualRows('2026-12-03').map((r,i)=>[r[0],1,i<12?2:0,0,0]);const a=buildDaySummary(fixture({wholeHourRows:rows})).previous[0].actual;assert.equal(a.pvKWh-a.houseKWh,0);assert.equal(a.availableKWh,12);
});
test('legacy reports can supply complete PV but never pretend cleaned base measurements are whole-house consumption',()=>{
 const report={date:'2026-12-03',mode:'day_ahead',expectedHours:9,actualHours:9,actualSum:3,paired:{pv_lab:{n:9,actualKWh:3,forecastKWh:4}}},a=buildDaySummary(fixture({reports:{days:[report]}})).previous[0];assert.equal(a.actual.pvKWh,3);assert.equal(a.actual.houseKWh,null);assert.equal(a.actual.availableKWh,null);assert.equal(a.comparisons.day_ahead.differenceKWh,-1);assert.equal(a.comparisons.rolling,null);
});
test('spring and autumn local days require 23 and 25 independent measurement hours',()=>{
 for(const [date,now,count] of [['2026-03-29','2026-03-30T12:00:00Z',23],['2026-10-25','2026-10-26T12:00:00Z',25]]){const s=buildDaySummary(fixture({now:Date.parse(now),wholeHourRows:actualRows(date)})),a=s.previous.find(d=>d.date===date).actual;assert.equal(a.expectedHours,count);assert.equal(a.hours,count);assert.equal(a.houseKWh,count);assert.equal(a.complete,true);}
});
test('whole-house archive is additive, deduplicates hours and does not change cleaned rows or settings',()=>{
 const state={rows:[[1,.1]],hourRows:[[2,.2]],wholeHourRows:[[3,1,2,0,1]]},old=JSON.stringify([state.rows,state.hourRows]);mergeWholeLoadHours(state,[[4,2,3,0,1],[3,2,4,0,2],[5,-1,2,0,3]]);assert.equal(state.wholeHourRows.length,2);assert.deepEqual(state.wholeHourRows[0],[3,2,4,0,2]);assert.equal(JSON.stringify([state.rows,state.hourRows]),old);
});
test('existing statistics response supplies actual house, PV, import and export without another HA request',async()=>{
 const config=structuredClone(c),settings=optimizerDefaults(config);settings.load.excludeEntities=config.appliances.map(a=>a.powerEntity);settings.load.alreadyExcludesDevices=false;
 const ids=[config.entities.totalEnergy,config.grid.importEnergy,config.grid.exportEnergy,...config.appliances.map(a=>a.energyEntity)],values=[2,1,.5,.2,.1];let calls=0;
 const ha={statistics:async()=>{calls++;return Object.fromEntries(ids.map((id,i)=>[id,[{start:t/1000,change:values[i]}]]));}};const x=await importLoadStatistics(ha,settings,config,t,t+H);assert.equal(calls,1);near(x.rows[0][1],2.2);assert.deepEqual(x.wholeRows,[[t,2.5,2,1,.5]]);
});
test('display house forecast includes night quarters using the same baseline even when PV sources cover only daylight',()=>{
 const settings=optimizerDefaults(c);settings.load.baseW=400;settings.load.mode='constant';const f={fullRows:[{start:t,wh:100}]},x=createHouseForecast(f,emptyLoad(),settings,c,null,t);assert.ok(x.rows.some(r=>r.start===Date.parse('2026-12-05T00:00:00Z')));assert.ok(x.rows.every(r=>r.wh===100));assert.equal(x.scope,'house_including_running_without_new_cycles');
});
test('energy outlook can infer physical night zeros but never fills daylight gaps with zero',()=>{
 const settings=optimizerDefaults(c),f={calculatedAt:t,fullRows:[{start:t,wh:100}],details:[{receivedAt:t}]},houseForecast=createHouseForecast(f,emptyLoad(),settings,c,null,t),o=buildEnergyOutlook({forecast:f,houseForecast,config:c,now:t});const tomorrow=o.days[1];assert.equal(tomorrow.rows.find(r=>new Date(r.start).getUTCHours()===0).pvKWh,0);assert.equal(tomorrow.rows.find(r=>new Date(r.start).getUTCHours()===12).pvKWh,null);assert.equal(tomorrow.pvKWh,null);assert.ok(Number.isFinite(tomorrow.houseKWh));
});
test('daily cards render consistent scope, partial comparison, uncertainty explanation and deferred extra days',()=>{
 const x=fixture();x.outlook.days.push(...['2026-12-06','2026-12-07'].map(d=>outlookDay(d)));const summary=buildDaySummary(x),html=renderDaySummary({daySummary:summary,config:c},h);assert.match(html,/Energia dzień po dniu/);assert.match(html,/Od 11:15 do końca dnia/);assert.match(html,/Cała doba/);assert.match(html,/Pozostałe dni \(1\)/);assert.match(html,/rozbieżność, nie gwarancja/);assert.match(html,/nocny pobór nie pomniejsza/);assert.match(html,/data-summary-day/);assert.ok(!html.includes('NaN'));assert.ok(!html.includes('undefined'));
});
test('summary navigation is read-only and requires an explicit day click; past mode is separate from future view',()=>{
 const original=globalThis.document,listeners={},control={dataset:{summaryView:'previous'},addEventListener:(event,fn)=>listeners.view=fn},day={dataset:{summaryDay:'2026-12-03'},addEventListener:(event,fn)=>listeners.day=fn};let renders=0,chosen=null;
 globalThis.document={querySelector:s=>null,querySelectorAll:s=>s==='[data-summary-view]'?[control]:s==='[data-summary-day]'?[day]:[]};try{bindDaySummary(()=>renders++,d=>chosen=d);assert.equal(chosen,null);listeners.view();assert.equal(renders,1);assert.equal(chosen,null);listeners.day();assert.equal(chosen,'2026-12-03');const summary=buildDaySummary(fixture({wholeHourRows:actualRows('2026-12-03')})),html=renderDaySummary({daySummary:summary,config:c},h);assert.match(html,/Pomiary/);assert.match(html,/Z poprzedniego wieczoru/);assert.doesNotMatch(html,/Prognoza PV: 2026-12-04/);}finally{globalThis.document=original;}
});
