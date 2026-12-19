import {decodeBytes} from '../src/compression.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {spawn} from 'node:child_process';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import os from 'node:os';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {defaults} from '../src/defaults.mjs';import {optimizerDefaults} from '../src/optimizer-settings.mjs';
const listen=s=>new Promise(r=>s.listen(0,'127.0.0.1',()=>r(s.address().port))),M=60000;
async function until(fn){for(let i=0;i<240;i++){try{const x=await fn();if(x)return x;}catch{}await new Promise(r=>setTimeout(r,25));}throw new Error('Timeout');}
test('real server repairs a cancelled sent execution on startup, preserves its history, and permits another preview without any service calls',{timeout:25000},async()=>{
 const dir=await mkdtemp(path.join(os.tmpdir(),'pv-recovery-')),c=structuredClone(defaults),now=Date.now(),from=now-24*60*M,slot=Math.floor(now/900000)*900000;c.location={latitude:52,longitude:21};c.providers=c.providers.filter(p=>p.id==='open_meteo');
 const a=c.appliances.find(a=>a.id==='pralka');a.detection.idleMinutes=3;
 const state=(id,value,unit,at=now,attributes={})=>({entity_id:id,state:String(value),last_reported:new Date(at).toISOString(),last_updated:new Date(at).toISOString(),attributes:{unit_of_measurement:unit,...attributes}});
 const states=[state(c.entities.power,1000,'W'),state(c.entities.status,'On-grid',''),state('sensor.zamel_pobor_caly_dom',200,'W'),...c.appliances.flatMap(a=>[state(a.powerEntity,0,'W'),state(a.switchEntity,'off','')]),state('sensor.energy_production_today_3',2,'kWh',now,{wh_period_15m:Object.fromEntries(Array.from({length:296},(_,i)=>[new Date(slot+i*900000).toISOString(),250]))})],calls=[];
 const mock=http.createServer(async(req,res)=>{calls.push(req.url);res.setHeader('content-type','application/json');if(req.url==='/api/states')return res.end(JSON.stringify(states));if(req.url==='/api/template')return res.end(JSON.stringify({entity_id:c.entities.status,state:'On-grid',reported:Date.now()/1000}));if(req.url.startsWith('/api/history/'))return res.end('[]');res.writeHead(503);res.end('{}');});
 const port=await listen(mock),free=http.createServer(),appPort=await listen(free);await new Promise(r=>free.close(r));
 const cycle={key:'pralka_1',id:'pralka_1',deviceId:'pralka',name:'Pralka',powerEntity:a.powerEntity,status:'sent',commandAt:from+5*M,start:from+5*M,end:from+45*M,finishWindows:[[from+30*M,from+60*M]]},record={id:'record',at:from,timezone:c.timezone,settings:optimizerDefaults(c),prices:{},pvPowerEntity:c.entities.power,housePowerEntity:'sensor.zamel_pobor_caly_dom',cycles:[{...cycle,curve:{kWh:.5}}],result:{schedule:{cost:.2,additionalImportKWh:.1}},confirmedExecuted:false,verification:null,measurements:Array.from({length:50},(_,i)=>({at:from+i*M,values:{[a.powerEntity]:i>=5&&i<35?1000:0},validUntil:{[a.powerEntity]:from+(i+3)*M}}))};
 const execution={schema:1,recordId:record.id,planId:'legacy',enabled:false,auto:false,mode:'flexible',createdAt:from,cycles:[cycle],horizon:{earliest:from,latest:from+60*M},changes:[],expectedTotal:{cost:.2,importKWh:.1}};
 for(const [name,value] of [['settings.json',c],['dashboard-plan.json',{execution,cancelledAt:now-M,cancelReason:'Anulowano',timezone:c.timezone}],['optimizer-history.json',{version:1,records:[record]}]])await writeFile(path.join(dir,name),JSON.stringify(value));
 const env={...process.env,DATA_DIR:dir,PORT:String(appPort),HA_URL:'http://127.0.0.1:'+port,HA_TOKEN:'TEST_LOCAL'};delete env.SUPERVISOR_TOKEN;
 const child=spawn(process.execPath,[fileURLToPath(new URL('../src/server.mjs',import.meta.url))],{env,stdio:'pipe'});let output='';child.stdout.on('data',x=>output+=x);child.stderr.on('data',x=>output+=x);const base='http://127.0.0.1:'+appPort,get=p=>fetch(base+'/api/'+p).then(r=>r.json());
 try{
  await until(async()=>{const x=await get('export');return x.optimizerHistory?.records[0]?.confirmedExecuted;});
  const data=await get('export');assert.equal(data.dashboardState.execution,null);assert.equal(data.dashboardState.lastExecution.cycles[0].observedStatus,'completed');assert.equal(data.optimizerHistory.records[0].observedCycles[0].finishWindowMet,true);assert.equal(data.optimizerHistory.records[0].plannedCycles[0].end,cycle.end);
  const pairing=JSON.parse((await decodeBytes(await readFile(path.join(dir,'integration-key.json')))).bytes.toString('utf8'));
  const reply=await fetch(base+'/api/device-schedule',{method:'POST',headers:{Authorization:'Bearer '+pairing.token,'Content-Type':'application/json'},body:JSON.stringify({action:'preview',counts:{pralka:1,zmywarka:0},range:'tomorrow',goal:'cost',washer_finish_by:''})}),view=await reply.json();assert.equal(reply.status,200,JSON.stringify(view));assert.equal(view.blocksPlanning,false);assert.equal(view.lastExecution.planId,'legacy');assert.ok(view.activity.devices.length);assert.equal((await get('export')).optimizerHistory.records[0].confirmedExecuted,true);
  assert.ok(!calls.some(p=>p.includes('/services/')));assert.ok(!output.includes('SyntaxError'));
 }finally{child.kill();await new Promise(r=>child.once('exit',r));await new Promise(r=>mock.close(r));await rm(dir,{recursive:true,force:true});}
});
