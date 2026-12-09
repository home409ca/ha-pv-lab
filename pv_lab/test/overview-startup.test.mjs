import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {formatNumber,formatLocalDay,formatDateTime} from '../public/display-format.js';

test('Przegląd instalacji renders the new forecast card with valid presentation helpers',()=>{
 const source=readFileSync(new URL('../public/app.js',import.meta.url),'utf8'),start=source.indexOf('function overview(){'),end=source.indexOf('\nfunction dayDistance',start),calls=[];
 const h={card:()=>'',esc:String,n:String,date:String},context={data:{config:{strings:[],inverter:{limitW:5500},quality:{minSamples:10}},latest:null,analysis:{scores:{},evaluated:0},quality:[]},helpers:()=>h,renderOwnPV:(d,helper)=>{assert.equal(helper,h);calls.push('own');return '<article>PV</article>';},renderDaySummary:()=>'',renderInstallationHealth:()=>'',renderEnergyOutlook:()=>'',productionChart:()=>'',card:()=>'',detailCard:()=>'',n:String,esc:String,calibrationDetails:()=>''};
 const result=vm.runInNewContext(source.slice(start,end)+';overview()',context);
 assert.match(result,/<article>PV<\/article>/);assert.deepEqual(calls,['own']);
});
test('shared formatters preserve local dates across midnight and daylight saving time',()=>{
 for(const zone of ['Europe/Warsaw','UTC','America/New_York'])for(const at of [Date.parse('2026-12-09T23:30:00Z'),Date.parse('2026-03-29T01:30:00Z'),Date.parse('2026-10-25T01:30:00Z')]){
  assert.equal(formatLocalDay(at,zone),new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(at));
  assert.equal(formatDateTime(at,zone),new Intl.DateTimeFormat('pl-PL',{timeZone:zone,dateStyle:'short',timeStyle:'short'}).format(at));
 }
 assert.equal(formatNumber(null),'—');assert.equal(formatNumber(NaN),'—');assert.equal(formatNumber(1.235),new Intl.NumberFormat('pl-PL',{minimumFractionDigits:2,maximumFractionDigits:2}).format(1.235));
});
test('thousands of samples reuse formatters but fresh values are never cached',()=>{
 const source=readFileSync(new URL('../public/display-format.js',import.meta.url),'utf8').replaceAll('export function','function');let constructed=0;
 const IntlMock={DateTimeFormat:class extends Intl.DateTimeFormat{constructor(...a){super(...a);constructed++;}},NumberFormat:class extends Intl.NumberFormat{constructor(...a){super(...a);constructed++;}}};
 const context=vm.createContext({Intl:IntlMock});vm.runInContext(source,context);
 for(let i=0;i<1000;i++)vm.runInContext(`formatLocalDay(${i*86400000});formatDateTime(${i*86400000});formatNumber(${i});`,context);
 assert.equal(constructed,3);assert.notEqual(vm.runInContext('formatLocalDay(0)',context),vm.runInContext('formatLocalDay(86400000)',context));
});
