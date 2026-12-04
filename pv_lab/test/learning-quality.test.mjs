import test from 'node:test';
import assert from 'node:assert/strict';
import {defaults} from '../src/defaults.mjs';
import {qualifyHour} from '../src/measurement-quality.mjs';
import {train,emptyModel,actualInterval} from '../src/engine.mjs';
import {calibrationStatus} from '../src/calibration-status.mjs';
import {makeSample} from '../src/adapters.mjs';
import {HA} from '../src/ha.mjs';
import {commonHourRows,comparisonCohorts} from '../public/report-summary.js';
import {mlSharedHours,mlSharedCohorts} from '../public/lab-comparison.js';
import {ForecastLab,loadDefinition} from '../src/forecast-lab.mjs';
import {readFile} from 'node:fs/promises';
const H=3600000,Q=900000,t=Date.parse('2026-12-03T10:00:00Z'),c={...structuredClone(defaults),location:{latitude:50.3,longitude:21.4}},day='2026-12-03';
const samples=(extra={})=>Array.from({length:61},(_,i)=>({at:t+i*60000,power:1000,status:'On-grid',voltageFlag:'normal',strings:{pv1:600,pv2:400},optimizers:{},...extra}));
const snapshot={at:t-H,provider:'solcast',rows:[{start:t,wh:300}]};
class Store{constructor(){this.filesByName=new Map();}async read(k,f){return structuredClone(this.filesByName.get(k)??f);}async atomic(k,v){this.filesByName.set(k,structuredClone(v));}async files(){return [...this.filesByName.keys()].map(name=>({name}));}}

test('measurement quality keeps statistics for evaluation without turning missing power/status into training data',()=>{
 const q=qualifyHour([],t,c,1);assert.ok(Math.abs(q.actualKWh-1)<1e-10);assert.equal(q.fromStatistics,true);assert.equal(q.trainEligible,false);assert.ok(q.trainingReasons.includes('niepełny przedział'));
 assert.equal(qualifyHour([],t,c,null).actualKWh,null);assert.equal(qualifyHour([],t,c,-1).actualKWh,null);assert.equal(qualifyHour([],t,c,100).actualKWh,null);
 const missingStatus=qualifyHour(samples({status:null}),t,c);assert.ok(Math.abs(missingStatus.actualKWh-1)<1e-10);assert.equal(missingStatus.trainEligible,false);
});
test('normal high voltage is consistently a warning in primary and laboratory qualification',()=>{
 const s=samples({voltageFlag:'high'}),q=qualifyHour(s,t,c),m=emptyModel();train(m,s,[snapshot],c,t+H+1);
 assert.equal(q.trainEligible,true);assert.ok(q.warnings.includes('wysokie napięcie'));assert.equal(m.evaluated,1);assert.ok(Math.abs(q.actualKWh-1)<1e-10);
});
test('blocked samples cannot be removed then bridged across by calibration or laboratory learning',()=>{
 const s=samples();s[7].productionBlocked=true;const m=emptyModel();train(m,s,[snapshot],c,t+Q+1);assert.equal(m.evaluated,0);assert.ok(m.trainingAudit.last.reasons.some(r=>r.includes('zasłonięcia')));
 const q=qualifyHour(s,t,c);assert.ok(Math.abs(q.actualKWh-1)<1e-10);assert.equal(q.trainEligible,false);
});
test('clipped, physically invalid and inspection-only power have explicit exclusions',()=>{
 for(const extra of [{power:5500},{power:100000},{power:-10},{historyUnverified:true}]){const s=samples(extra),q=qualifyHour(s,t,c);assert.equal(q.trainEligible,false);assert.ok(q.trainingReasons.length);}
 assert.equal(qualifyHour(samples({power:-1}),t,c).actualKWh,null);assert.equal(qualifyHour(samples({power:100000}),t,c).actualKWh,null);
 assert.equal(qualifyHour(samples({historyUnverified:true}),t,c).actualKWh,null);
});
test('training diagnostics persist without resetting old corrections or double-counting an interval',()=>{
 const m=emptyModel();m.bins.legacy={n:123};const copy=structuredClone(m.bins);train(m,samples(),[snapshot],c,t+Q+1);assert.equal(m.bins.legacy.n,copy.legacy.n);assert.equal(m.trainingAudit.checked,1);train(m,samples(),[snapshot],c,t+Q+2);assert.equal(m.trainingAudit.checked,1);
 assert.equal(calibrationStatus(m,samples(),[snapshot],c,t+Q+1).trainingAudit,m.trainingAudit);
});
test('future entity reports are never treated as fresh measured power or normal inverter status',()=>{
 const at=new Date(t+61000).toISOString(),states=new Map([[c.entities.power,{state:'1000',last_reported:at,attributes:{unit_of_measurement:'W'}}],[c.entities.status,{state:'On-grid',last_reported:at}]]),s=makeSample(states,c,t);assert.equal(s.power,null);assert.equal(s.status,null);
});
test('freshness batch preserves unchanged voltage and string readings at actual HA report time',async()=>{
 const ids=[...c.entities.voltages,...c.strings.flatMap(s=>[s.voltage,s.current])],ha=new HA();ha.request=async(path,body)=>{if(path==='/states')return ids.map(entity_id=>({entity_id,state:'230',last_updated:new Date(t-10*H).toISOString(),attributes:{unit_of_measurement:entity_id.endsWith('_current')?'A':'V'}}));if(body.template.includes('namespace(rows'))return ids.map(entity_id=>({entity_id,state:entity_id.endsWith('_current')?'2':'230',reported:(t-60000)/1000,unit:entity_id.endsWith('_current')?'A':'V'}));return {entity_id:c.entities.status,state:'On-grid',reported:t/1000};};
 const s=makeSample(await ha.states(c,ids),c,t);assert.deepEqual(s.voltages,[230,230,230]);assert.equal(s.strings.pv1,460);
 const server=await readFile(new URL('../src/server-v2.mjs',import.meta.url),'utf8');assert.match(server,/config.entities.voltages.*config.entities.inputPower.*config.entities.totalEnergy.*config.entities.dailyEnergy.*config.strings.flatMap/);assert.doesNotMatch(server,/train\(model,samples.filter/);
});
function report(extra={}){return {start:t,date:day,mode:'rolling',at:t-600000,providers:['solar'],actualKWh:1,predictions:{pv_lab:1.2,solar:1.1},...extra};}
function lab(extra={}){return {start:t,date:day,mode:'rolling',issuedAt:t-600000,baseline:1.2,predictions:{ml:{p50:1.05}},...extra};}
function data(r=report(),l=lab()){return {reports:{hours:[r],days:[]},forecastLab:{comparison:[l]}};}
test('legacy ML comparison requires identical issuance, not just the same target hour',()=>{
 assert.equal(mlSharedHours(data(),'rolling').length,1);assert.equal(mlSharedHours(data(report(),lab({issuedAt:t-300000})),'rolling').length,0);
 const original=data(report(),lab({issuedAt:t-300000})),copy=JSON.stringify(original);mlSharedHours(original,'rolling');assert.equal(JSON.stringify(original),copy);
});
test('new ML comparison uses providers and PV Lab frozen with ML, never newer report forecasts',()=>{
 const l=lab({issuedAt:t-300000,baseline:.9,providers:['solar'],providerPredictions:{solar:.8},providerIssued:{solar:t-H}}),d=data(report({predictions:{pv_lab:10,solar:20}}),l),rows=mlSharedHours(d,'rolling');assert.equal(rows.length,1);assert.equal(rows[0].predictions.pv_lab,.9);assert.equal(rows[0].predictions.solar,.8);assert.equal(rows[0].at,l.issuedAt);assert.equal(rows[0].issued.solar,t-H);
 const scores=mlSharedCohorts(d,'rolling','','9999')['ml|pv_lab|solar'];assert.equal(scores.ml.n,scores.solar.n);assert.equal(scores.solar.n,scores.pv_lab.n);
 assert.equal(mlSharedHours(data(report(),{...l,providerPredictions:{}}),'rolling').length,0);
});
test('partial hour selection cannot inherit a cached full-day error; duplicates cannot pad a full day',()=>{
 const rows=[report(),report({start:t+H})],days=[{mode:'rolling',date:day,expectedHours:2,cohorts:{'pv_lab|solar':{pv_lab:{n:2,dailyN:1,dailyAbsErrorKWh:9},solar:{n:2,dailyN:1,dailyAbsErrorKWh:9}}}}];
 const partial=comparisonCohorts([rows[0]],{hourly:true,days});assert.equal(partial['pv_lab|solar'].pv_lab.dailyN,0);
 const duplicate=comparisonCohorts([rows[0],rows[0]],{hourly:true,days});assert.equal(duplicate['pv_lab|solar'].pv_lab.n,1);assert.equal(duplicate['pv_lab|solar'].pv_lab.dailyN,0);
 const full=comparisonCohorts(rows,{hourly:true,days});assert.equal(full['pv_lab|solar'].pv_lab.dailyN,1);assert.ok(Math.abs(full['pv_lab|solar'].pv_lab.dailyAbsErrorKWh-.4)<1e-10);
});
test('common comparison excludes missing, negative and post-hour forecasts and preserves DST timestamps',()=>{
 const a=report(),b=report({start:t+H}),bad=[report({start:t+2*H,actualKWh:null}),report({start:t+3*H,predictions:{pv_lab:1,solar:null}}),report({start:t+4*H,actualKWh:-1}),report({start:t+5*H,at:t+5*H+1})];assert.equal(commonHourRows([a,b,...bad]).length,2);
 const autumn=Date.parse('2026-10-25T00:00:00Z');assert.equal(commonHourRows([report({start:autumn,at:autumn-H}),report({start:autumn+H,at:autumn-H})]).length,2);
});
test('laboratory persists same-capture providers and shared quality while old records remain unchanged after restart',async()=>{
 const store=new Store(),l=await new ForecastLab(store).init(t),loadSettings={load:{mode:'history',excludeEntities:[],powerEntity:'sensor.home',maxGapSeconds:180}},fullRows=Array.from({length:4},(_,i)=>({start:t+i*Q,wh:250,sources:c.providers.map(p=>({provider:p.id,rawWh:200}))})),forecast={fullRows,details:c.providers.map(p=>({provider:p.id,receivedAt:t-H}))};
 await l.observe({states:new Map(),forecast,samples:[],config:c,loadSettings,snow:{},now:t-60000,force:true});const captured=structuredClone(l.state.pending['rolling:'+t]);assert.equal(captured.providerPredictions.solcast,.8);assert.equal(captured.providerIssued.solcast,t-H);
 await l.settle(samples({voltageFlag:'high'}),c,loadSettings,{[t]:1},t+H+1);const record=l.records[0];assert.equal(record.trainEligible,true);assert.ok(record.qualification.warnings.includes('wysokie napięcie'));assert.deepEqual(record.providerPredictions,captured.providerPredictions);assert.equal(record.issuedAt,captured.issuedAt);
 const restored=await new ForecastLab(store).init(t+H+1);assert.deepEqual(restored.records,l.records);
});
import {hourComparison} from '../public/hour-comparison.js';
test('hourly colour does not rank ML against a different publication, while keeping its original value visible',()=>{
 const d=data(report(),lab({issuedAt:t-300000}));d.now=t+H;const result=hourComparison({start:t,end:t+H},d,[{id:'solar'}]);assert.equal(result.predictions.ml,1.05);assert.equal(result.mlComparable,false);assert.equal(result.classes.ml,undefined);assert.equal(result.classes.solar,'forecast-best');
});
test('legacy provider captures recover only original pre-issuance snapshots and retain every issued value and outcome',async()=>{
 const store=new Store(),l=await new ForecastLab(store).init(t),record={...lab(),context:'current',actual:1,settledAt:t+H,trainEligible:false},original=structuredClone(record);l.records=[record];l.files.set(day,{schema:1,date:day,records:l.records});
 const config={...c,providers:[{id:'solar',enabled:true}]},snap=(at,wh)=>({provider:'solar',at,rows:Array.from({length:4},(_,i)=>({start:t+i*Q,wh}))}),sources=[snap(t-2*H,100),snap(t-600000,200),snap(t-300000,900)];
 const n=await l.recoverProviderCaptures(sources,config,'current',t+2*H);assert.equal(n,1);assert.equal(record.providerPredictions.solar,.8);assert.equal(record.providerIssued.solar,t-600000);
 for(const [key,value] of Object.entries(original))assert.deepEqual(record[key],value,key);
 assert.equal(mlSharedHours(data(report({at:t-1000}),record),'rolling').length,1);assert.equal(await l.recoverProviderCaptures(sources,config,'current',t+3*H),0);
 const restored=await new ForecastLab(store).init(t+H);assert.equal(restored.records[0].providerPredictions.solar,.8);assert.deepEqual(restored.records[0].predictions,original.predictions);
});
test('recovery cannot use later forecasts, stale snapshots, partial hours or a different configuration',async()=>{
 for(const bad of [{at:t-1000,rows:4},{at:t-7*H,rows:4},{at:t-H,rows:3},{at:t-H,rows:4,context:'other'}]){
  const store=new Store(),l=await new ForecastLab(store).init(t),record={...lab(),context:bad.context||'current',actual:1,settledAt:t+H};l.records=[record];l.files.set(day,{schema:1,date:day,records:l.records});
  const source={at:bad.at,provider:'solar',rows:Array.from({length:bad.rows},(_,i)=>({start:t+i*Q,wh:200}))};assert.equal(await l.recoverProviderCaptures([source],{...c,providers:[{id:'solar',enabled:true}]},'current',t+2*H),0);assert.equal(record.providerPredictions,undefined);
 }
});
import {comparisonTables} from '../public/comparison.js';
test('equal lowest weighted errors mark every tied provider rather than only the first row',()=>{
 const s={n:2,riskErrorKWh:.2,absErrorKWh:.2,actualKWh:2,overKWh:.2,underKWh:0,dailyN:0},html=comparisonTables({'pv_lab|solar':{pv_lab:s,solar:{...s}}},{esc:String,name:String,n:String});assert.equal((html.match(/ ✓/g)||[]).length,2);
});
