import test from 'node:test';import assert from 'node:assert/strict';
import {installationHealth,persistentPanelDifferences} from '../src/installation-health.mjs';
import {renderInstallationHealth} from '../public/installation-health.js';
import {defaults} from '../src/defaults.mjs';
const MIN=60000,H=60*MIN,DAY=24*H,t=Date.parse('2026-06-15T10:00:00Z');
const state=(id,value,unit,at=t)=>({entity_id:id,state:String(value),last_reported:new Date(at).toISOString(),attributes:{unit_of_measurement:unit}});
function fixture(now=t){const config=structuredClone(defaults);config.location={latitude:52,longitude:21};const states=new Map([[config.entities.power,state(config.entities.power,2000,'W',now)],[config.entities.status,state(config.entities.status,'On-grid','',now)],...config.entities.voltages.map(id=>[id,state(id,230,'V',now)]),...config.optimizers.map(o=>[o.power,state(o.power,o.string==='pv1'?100:200,'W',now)])]),samples=Array.from({length:31},(_,i)=>({at:now-(30-i)*MIN,power:2000,status:'On-grid',voltageFlag:'normal',optimizers:Object.fromEntries(config.optimizers.map(o=>[o.id,{power:o.string==='pv1'?100:200}]))}));return {config,now,states,samples,connection:{configured:true,lastPoll:now,error:null},forecast:{calculatedAt:now,details:config.providers.filter(p=>p.enabled).map(p=>({provider:p.id,receivedAt:now,periods:80}))}};}
const group=(x,id)=>installationHealth(x).groups.find(g=>g.id===id);
function roofRecords(){const rows=[];for(let days=16;days>=1;days--)for(let h=0;h<2;h++){const start=t-days*DAY+h*H;rows.push({start,date:new Date(start).toISOString().slice(0,10),context:'same',mode:'rolling',trainEligible:true,actual:1,issuedAt:start-H,settledAt:start+H,solarHour:11+h,weather:{cloud:'clear'},roofs:{pv1:{dc:days<=2?.5:1,reference:1},pv2:{dc:1,reference:1}}});}return rows;}
test('health summarizes actual checks without a fabricated score or mutation and compares panels only within their own roof',()=>{
 const x=fixture(),before=JSON.stringify({...x,states:[...x.states]}),health=installationHealth(x);assert.equal(health.status,'ok');assert.equal(health.partial,true);assert.equal(health.influence,0);assert.equal(health.groups.length,6);assert.equal(group(x,'panels').state,'ok');assert.equal(group(x,'roofs').state,'unknown');assert.equal(health.counts.attention,0);assert.equal(Object.hasOwn(health,'score'),false);assert.equal(JSON.stringify({...x,states:[...x.states]}),before);
});
test('night standby and zero panel production are normal; missing or zero inverter voltage at night is never called a grid outage',()=>{
 const now=Date.parse('2026-06-15T00:00:00Z'),x=fixture(now);x.states.get(x.config.entities.power).state='0';x.states.get(x.config.entities.status).state='Standby';for(const o of x.config.optimizers)x.states.get(o.power).state='0';for(const id of x.config.entities.voltages)x.states.get(id).state='0';const h=installationHealth(x);assert.equal(h.status,'night');assert.equal(group(x,'production').state,'night');assert.equal(group(x,'panels').state,'info');assert.equal(group(x,'grid').state,'unknown');assert.equal(h.counts.attention,0);
});
test('daytime zero power is not a diagnosis of snow or failure and unknown unit is not zero',()=>{
 const x=fixture();x.states.get(x.config.entities.power).state='0';assert.equal(group(x,'production').state,'info');assert.doesNotMatch(group(x,'production').headline,/awaria|śnieg/i);x.states.get(x.config.entities.power).attributes.unit_of_measurement='kWh';assert.equal(installationHealth(x).powerW,null);assert.equal(installationHealth(x).status,'unknown');
 x.states.get(x.config.entities.power).attributes.unit_of_measurement='kW';x.states.get(x.config.entities.power).state='1.5';assert.equal(installationHealth(x).powerW,1500);
});
test('stale, unavailable, future and errored telemetry never gets a green current assessment',()=>{
 for(const change of [s=>s.state='unavailable',s=>s.state='',s=>s.last_reported=new Date(t+MIN).toISOString(),s=>s.last_reported=new Date(t-20*MIN).toISOString()]){const x=fixture();change(x.states.get(x.config.entities.power));assert.equal(installationHealth(x).status,'unknown');assert.equal(group(x,'telemetry').state,'unknown');}
 const x=fixture();x.connection.error='Home Assistant: HTTP 502 (/states).';assert.equal(installationHealth(x).status,'attention');assert.equal(group(x,'telemetry').state,'attention');assert.equal(group(x,'production').state,'unknown');x.connection.error=null;x.connection.lastPoll=t+MIN;assert.equal(installationHealth(x).status,'unknown');
});
test('unknown daylight inverter status blocks a full assessment and a known abnormal daytime status is an actionable observation',()=>{
 const x=fixture();x.states.delete(x.config.entities.status);assert.equal(group(x,'production').state,'unknown');assert.equal(installationHealth(x).status,'unknown');x.states.set(x.config.entities.status,state(x.config.entities.status,'Fault 1',''));assert.equal(group(x,'production').state,'attention');assert.equal(group(x,'panels').state,'info');
});
test('high voltage is visible even with a missing phase and does not claim that a shutdown happened',()=>{
 const x=fixture();x.states.get(x.config.entities.voltages[0]).state=String(x.config.quality.voltageWarning);x.states.delete(x.config.entities.voltages[2]);assert.equal(group(x,'grid').state,'attention');assert.match(group(x,'grid').description,/nie potwierdza przestoju/);assert.equal(group(x,'panels').state,'info');x.states.get(x.config.entities.voltages[0]).state='230';assert.equal(group(x,'grid').state,'unknown');assert.equal(installationHealth(x).status,'unknown');
});
test('a panel needs a complete thirty-minute observation and persistent underperformance, rather than one low reading',()=>{
 const x=fixture(),id=x.config.optimizers[0].id;let result=persistentPanelDifferences(x.samples,x.config,x.now);assert.equal(result.assessed,18);assert.equal(result.suspects.length,0);x.samples.at(-1).optimizers[id].power=0;assert.equal(persistentPanelDifferences(x.samples,x.config,x.now).suspects.length,0);
 for(const s of x.samples)s.optimizers[id].power=20;result=persistentPanelDifferences(x.samples,x.config,x.now);assert.equal(result.suspects.length,1);assert.equal(result.suspects[0].id,id);assert.equal(result.suspects[0].coveredMinutes,30);assert.equal(group(x,'panels').state,'attention');assert.match(group(x,'panels').description,/nie potwierdzona awaria/);
});
test('historical optimizer gaps, short windows, long gaps, imported rows, high voltage, blocked production and low light cannot fabricate a panel fault',()=>{
 const x=fixture(),id=x.config.optimizers[0].id;for(const s of x.samples)s.optimizers[id].power=0;
 for(const samples of [x.samples.slice(-5),x.samples.filter((_,i)=>i<8||i>20),x.samples.map(s=>({...s,imported:true})),x.samples.map(s=>({...s,voltageFlag:'high'})),x.samples.map(s=>({...s,productionBlocked:true})),x.samples.map(s=>({...s,optimizers:Object.fromEntries(x.config.optimizers.map(o=>[o.id,{power:5}]))}))])assert.equal(persistentPanelDifferences(samples,x.config,x.now).suspects.length,0);
 const clean=fixture();for(const o of clean.config.optimizers.slice(0,6))clean.states.delete(o.power);assert.equal(group(clean,'panels').state,'unknown');assert.match(group(clean,'panels').headline,/12\/18/);assert.equal(installationHealth(clean).counts.attention,0);
});
test('roof alert requires qualified current-context original observations and recent comparable days, with one degraded roof sufficient',()=>{
 const x=fixture();x.labContext='same';x.labRecords=roofRecords();assert.equal(group(x,'roofs').state,'attention');assert.match(group(x,'roofs').details[0],/PV1/);
 x.labContext='other';assert.equal(group(x,'roofs').state,'unknown');x.labContext='same';x.labRecords=x.labRecords.map(r=>({...r,trainEligible:false}));assert.equal(group(x,'roofs').state,'unknown');
 x.labRecords=roofRecords().map(r=>({...r,start:r.start-10*DAY,issuedAt:r.issuedAt-10*DAY,settledAt:r.settledAt-10*DAY}));x.labRecords.push({context:'same',mode:'rolling',start:t-H,issuedAt:t-2*H,settledAt:t,trainEligible:true,actual:1,weather:null,roofs:{}});assert.equal(group(x,'roofs').state,'unknown');
 x.labRecords=roofRecords().filter(r=>r.start<t-4*DAY||r.start>=t-DAY);assert.equal(group(x,'roofs').state,'unknown');
 x.labRecords=roofRecords();x.config.calibrationFrom=t;assert.equal(group(x,'roofs').state,'unknown');
});
test('common weather-related decline of both roofs is not attributed to a failing single roof',()=>{
 const x=fixture();x.labContext='same';x.labRecords=roofRecords().map(r=>({...r,roofs:{...r.roofs,pv2:{dc:r.roofs.pv1.dc,reference:1}}}));assert.notEqual(group(x,'roofs').state,'attention');
});
test('manual availability and existing snow suspicion are explained distinctly, without applying a new factor',()=>{
 const x=fixture();x.availability={factor:0,from:t-MIN,until:t+H,reason:'Czyszczenie paneli'};assert.equal(group(x,'production').state,'info');x.availability.until=t-1;assert.notEqual(group(x,'production').headline,'Ustawiono ograniczoną dostępność');x.snow={enabled:true,active:true,reason:'Podejrzenie zasłonięcia'};assert.equal(group(x,'production').state,'attention');assert.equal(installationHealth(x).influence,0);
});
test('only enabled main forecast sources affect data readiness; experimental sources and valid zero energy do not create an alert',()=>{
 const x=fixture();x.forecast.fullRows=[{start:t,wh:0}];assert.equal(group(x,'forecasts').state,'ok');x.forecast.details[0].receivedAt=t-H;assert.equal(group(x,'forecasts').state,'attention');x.config.providers[0].enabled=false;assert.equal(group(x,'forecasts').state,'ok');x.forecast.calculatedAt=t+MIN;assert.equal(group(x,'forecasts').state,'attention');
});
test('health card is accessible, read-only, escapes telemetry and does not turn a demo into real installation evidence',()=>{
 const x=fixture();x.connection.error='<script>bad</script>';const h={card:(a,b,c)=>a+b+c,esc:s=>String(s).replaceAll('<','&lt;').replaceAll('>','&gt;'),date:t=>String(t)},html=renderInstallationHealth({installationHealth:installationHealth(x)},h);assert.match(html,/role="status"/);assert.match(html,/&lt;script&gt;/);assert.doesNotMatch(html,/<script>/);assert.match(html,/Najpierw sprawdź/);assert.match(html,/href="#integration"/);assert.match(html,/nie wysyła poleceń/);
 const demo=installationHealth({...x,demo:true});assert.equal(demo.groups.length,0);assert.equal(demo.status,'info');assert.match(renderInstallationHealth({installationHealth:demo},h),/Demonstracja nie ocenia/);
});
