import test from 'node:test';
import assert from 'node:assert/strict';
import {readExperimentalPVStrings,pvStringsDefaults,validatePVStrings} from '../src/experimental-pvstrings.mjs';
import {ForecastLab} from '../src/forecast-lab.mjs';
import {defaults} from '../src/defaults.mjs';
import {labSeries,experimentSharedHours,forecastErrorGroups} from '../public/lab-comparison.js';
import {comparisonOverview} from '../public/comparison.js';
import {hourComparison} from '../public/hour-comparison.js';
const H=3600000,Q=900000,t=Date.parse('2026-12-04T10:00:00Z'),now=t-H/2,date='2026-12-04',c=structuredClone(defaults);
const semantics='Hardware potential behind the inverter, capped at its rated AC power only. Deliberately NOT capped at commanded or legal feed-in limits';
const row=(start=t,potential_kwh=1.2345)=>({datetime:new Date(start).toISOString(),potential_kwh});
const entity=(curve=[row()],extra={},at=now)=>({state:'1.235',last_reported:new Date(at).toISOString(),attributes:{unit_of_measurement:'kWh',forecast:curve,semantics,partial:false,unconverted_strings:[],storage_strings:[],...extra}});
const settings=pvStringsDefaults(),states=()=>new Map([['sensor.plant_ac_today',entity()],['sensor.plant_ac_tomorrow',entity([row(t+24*H,2)])]]);
class Store{data=new Map();async read(k,f){return structuredClone(this.data.get(k)??f);}async atomic(k,v){this.data.set(k,structuredClone(v));}async files(){return [...this.data.keys()].map(name=>({name}));}}
const fixture=()=>({states:states(),config:c,loadSettings:{load:{excludeEntities:[]}},forecast:{fullRows:Array.from({length:104},(_,i)=>({start:t+i*Q,wh:250}))},samples:[],now});

test('PV Strings auto-detects only complete plant AC curves and preserves native hourly kWh exactly',()=>{
 const input=states(),copy=JSON.stringify([...input]),s=readExperimentalPVStrings(input,settings,c,now);
 assert.equal(s.status,'ready');assert.equal(s.influence,0);assert.equal(s.representation,'hourly_kWh');assert.equal(s.basis,'AC');assert.deepEqual(s.rows.map(r=>r.p50),[1.2345,2]);assert.equal(s.rows.length,2);assert.equal(JSON.stringify([...input]),copy);
});
test('explicit DC, unknown basis, non-kWh, partial, missing strings and storage curves never enter AC comparisons',()=>{
 for(const a of [{semantics:''},{unit_of_measurement:'Wh'},{partial:true},{partial:undefined},{unconverted_strings:['pv2']},{unconverted_strings:undefined},{storage_strings:['pv2']}]){
  const s=readExperimentalPVStrings(new Map([['sensor.explicit',entity([row()],a)]]),{...settings,todayEntity:'sensor.explicit'},c,now);assert.equal(s.status,'invalid');assert.deepEqual(s.rows,[]);
 }
});
test('ambiguous plants require selection instead of summing two plants or picking the first',()=>{
 const input=states();input.set('sensor.other_ac',entity());const s=readExperimentalPVStrings(input,settings,c,now);assert.ok(s.issues.some(r=>r.reason.includes('Kilka')));assert.ok(!s.rows.some(r=>r.start===t));
 const chosen=readExperimentalPVStrings(input,{...settings,todayEntity:'sensor.plant_ac_today'},c,now);assert.equal(chosen.rows.find(r=>r.start===t).p50,1.2345);
});
test('invalid intervals, NaN, negative energy, duplicates, wrong date and AC-limit mismatches remain gaps',()=>{
 for(const curve of [[{datetime:'2026-12-04T11:00:00',potential_kwh:1}],[row(t+1)],[row(t,-1)],[row(t,NaN)],[row(t,null)],[row(t,6)],[row(),row()],[row(t+24*H)]]){
  const s=readExperimentalPVStrings(new Map([['sensor.explicit',entity(curve)]]),{...settings,todayEntity:'sensor.explicit'},c,now);assert.equal(s.rows.length,0);assert.equal(s.status,'invalid');
 }
});
test('stale, unavailable, future-reported and missing curves never become zeros; actual zero is valid',()=>{
 for(const s of [entity([row()],{},now-46*60000),entity([row()],{},now+120000),{...entity(),state:'unavailable'},undefined]){
  assert.equal(readExperimentalPVStrings(new Map([['sensor.explicit',s]]),{...settings,todayEntity:'sensor.explicit'},c,now).rows.length,0);
 }
 assert.equal(readExperimentalPVStrings(new Map([['sensor.explicit',entity([row(t,0)])]]),{...settings,todayEntity:'sensor.explicit'},c,now).rows[0].p50,0);
});
test('two repeated local DST hours remain distinct UTC intervals without double counting',()=>{
 const n=Date.parse('2026-10-25T00:01:00Z'),curve=[row(Date.parse('2026-10-25T00:00:00Z'),1),row(Date.parse('2026-10-25T01:00:00Z'),2)],input=new Map([['sensor.explicit',entity(curve,{},n)]]),s=readExperimentalPVStrings(input,{...settings,todayEntity:'sensor.explicit'},c,n);
 assert.equal(s.status,'ready');assert.equal(s.rows.length,2);assert.equal(s.rows.reduce((n,r)=>n+r.p50,0),3);
});
test('settings never register production providers, accept control targets or enable live influence',()=>{
 assert.deepEqual(validatePVStrings({...settings,influence:1}),settings);assert.throws(()=>validatePVStrings({...settings,todayEntity:'switch.washer'}));assert.throws(()=>validatePVStrings({...settings,todayEntity:'sensor.x',tomorrowEntity:'sensor.x'}));
 assert.equal(readExperimentalPVStrings(states(),{...settings,enabled:false},c,now).status,'disabled');
});
test('laboratory captures PV Strings before the hour without ML, preserves settings/history and leaves production inputs unchanged',async()=>{
 const store=new Store(),lab=await new ForecastLab(store).init(now),x=fixture(),original=JSON.stringify([x.config,x.forecast,x.loadSettings]);
 await lab.observe(x);const p=lab.state.pending['rolling:'+t];assert.equal(p.predictions.pvstrings.p50,1.2345);assert.equal(p.predictions.ml,undefined);assert.equal(p.predictions.pvstrings.sourceAt,now);assert.equal(p.issuedAt,now);assert.equal(JSON.stringify([x.config,x.forecast,x.loadSettings]),original);
 const beforeContext=lab.state.context;await lab.settings({...lab.state.settings,pvStrings:{...settings,todayEntity:'sensor.plant_ac_today'}});await lab.observe({...x,force:true});assert.equal(lab.state.context,beforeContext);
 const restored=await new ForecastLab(store).init(now);assert.equal(restored.state.pvStrings.settings.todayEntity,'sensor.plant_ac_today');assert.equal(restored.state.pending['rolling:'+t].predictions.pvstrings.p50,1.2345);
 // A legacy ML-only settings POST does not erase the new settings.
 await restored.settings(restored.state.settings);assert.equal(restored.state.pvStrings.settings.todayEntity,'sensor.plant_ac_today');
 assert.equal(lab.view(c,now).providerDays.find(r=>r.provider==='pvstrings').originalKWh,1.2345);
});
test('late arrivals do not backfill a started hour; settlement and export retain original forecast and actual energy',async()=>{
 const lab=await new ForecastLab(new Store()).init(now),x=fixture();await lab.observe({...x,states:new Map()});await lab.observe({...x,now:t+60000,states:new Map([['sensor.plant_ac_today',entity([row()],{},t+60000)]]),force:true});assert.equal(lab.state.pending['rolling:'+t].predictions.pvstrings,undefined);
 const good=await new ForecastLab(new Store()).init(now);await good.observe(x);await good.observe({...x,now:t+H+60000,statistics:{[t]:1},force:true});const r=good.records.find(r=>r.start===t);assert.equal(r.actual,1);assert.equal(r.predictions.pvstrings.p50,1.2345);assert.equal(r.issuedAt,now);assert.equal((await good.export()).archivedDays[0].records[0].predictions.pvstrings.basis,'AC');
});
test('old ML archive migrations are additive and source-selection changes do not reset existing model comparisons',async()=>{
 const store=new Store(),lab=await new ForecastLab(store).init(now),x=fixture();await lab.observe(x);const context=lab.state.context;lab.records.push({context,start:t-H,date,mode:'rolling',issuedAt:t-2*H,actual:1,baseline:1,predictions:{ml:{p50:1}}});
 await lab.settings({...lab.state.settings,pvStrings:{...settings,todayEntity:'sensor.other'}});await lab.observe({...x,force:true});assert.equal(lab.state.context,context);assert.equal(lab.view(c,now).metrics.find(r=>r.method==='ml'&&r.mode==='rolling').n,1);
 const legacy=await store.read('forecast-lab.json');delete legacy.pvStrings;await store.atomic('forecast-lab.json',legacy);const restored=await new ForecastLab(store).init(now);assert.equal(restored.writable,undefined);assert.deepEqual(restored.state.settings,lab.state.settings);assert.deepEqual(restored.state.pvStrings.settings,settings);
});

const reports=()=>Array.from({length:6},(_,i)=>({mode:'rolling',start:t+i*H,date,at:t-H,actualKWh:1,providers:['solcast','open'],predictions:{pv_lab:1.5,solcast:1.4,open:1.3}}));
const paired=()=>({config:{providers:[{id:'solcast',enabled:true},{id:'open',enabled:true}],timezone:'Europe/Warsaw'},reports:{hours:reports(),days:[]},forecastLab:{comparison:[{mode:'rolling',date,start:t,issuedAt:now,baseline:1.2,providers:['solcast','open'],providerPredictions:{solcast:1.1,open:1.4},predictions:{pvstrings:{p50:1.05,sourceAt:now}}}]}});
test('PV Strings cohort uses only common hours AND the providers available at its captured issuance',()=>{
 const d=paired(),copy=JSON.stringify(d),shared=experimentSharedHours(d,'pvstrings','rolling',date,date);assert.equal(shared.length,1);assert.equal(shared[0].predictions.solcast,1.1);assert.equal(shared[0].predictions.pv_lab,1.2);assert.equal(shared[0].at,now);assert.deepEqual(shared[0].providers,['solcast','open','pvstrings']);
 const groups=forecastErrorGroups(d,'rolling',date,date);assert.equal(groups[0].hours,6);assert.equal(groups[1].hours,0);assert.equal(groups[2].hours,1);assert.ok(groups[2].scores.every(r=>r.n===1));assert.equal(JSON.stringify(d),copy);
});
test('missing provider, unequal issue without captured sources, wrong mode/date and absent production cannot enter the shared ranking',()=>{
 for(const mutate of [d=>delete d.forecastLab.comparison[0].providerPredictions.open,d=>delete d.forecastLab.comparison[0].providerPredictions,d=>d.forecastLab.comparison[0].mode='day_ahead',d=>d.forecastLab.comparison[0].date='2026-12-03',d=>d.reports.hours[0].actualKWh=null]){
  const d=paired();mutate(d);assert.equal(experimentSharedHours(d,'pvstrings','rolling',date,date).length,0);
 }
});
test('PV Strings display stays hourly in kWh and average W; no data stays missing and toggles only affect visibility',()=>{
 const d=paired(),v={lab_pvstrings:true},a=labSeries(d.forecastLab,date,'rolling','kWh',v,c.timezone),b=labSeries(d.forecastLab,date,'rolling','W',v,c.timezone);assert.equal(a[0].points[0].y,1.05);assert.equal(b[0].points[0].y,1050);assert.equal(labSeries(d.forecastLab,date,'rolling','kWh',{},c.timezone).length,0);
 const r=hourComparison({start:t,end:t+H,providers:[]},{...d,now:t+2*H},[],.5);assert.equal(r.predictions.pvstrings,1.05);assert.equal(r.classes.pvstrings,'forecast-best');assert.equal(r.mlComparable,false);
});
test('comparison clearly marks a one-day result as insufficient instead of declaring the new source better',()=>{
 const d=paired(),h={esc:String,n:n=>Number.isFinite(n)?String(n):'—',name:String,card:(a,b,c)=>a+b+c};const html=comparisonOverview(d,h,date,date);assert.match(html,/Porównanie z PV Strings — tylko wspólny okres/);assert.match(html,/Mała próba — bez wniosku o przewadze/);assert.match(html,/1 wspólnych godzin/);assert.match(html,/Solcast|solcast/);
});
