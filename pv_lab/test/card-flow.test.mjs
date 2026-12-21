import test from 'node:test';import assert from 'node:assert/strict';
class Node {constructor(tag,attrs){this.tagName=tag.toUpperCase();this.dataset={};this.handlers={};for(const [,key,value] of attrs.matchAll(/([\w-]+)="([^"]*)"/g)){if(key==='id')this.id=value;if(key.startsWith('data-'))this.dataset[key.slice(5).replace(/-([a-z])/g,(_,c)=>c.toUpperCase())]=value;}}addEventListener(name,fn){this.handlers[name]=fn;}}
globalThis.HTMLElement=class{attachShadow(){const root={html:'',nodes:[],set innerHTML(value){this.html=value;this.nodes=[...value.matchAll(/<(button|select)\b([^>]*)>/g)].map(([,tag,attrs])=>new Node(tag,attrs));},get innerHTML(){return this.html;},querySelector(s){return s.startsWith('#')?this.nodes.find(n=>n.id===s.slice(1))||null:null;},querySelectorAll(s){if(!/^\[data-[\w-]+\]$/.test(s))return [];const key=s.slice(6,-1).replace(/-([a-z])/g,(_,c)=>c.toUpperCase());return this.nodes.filter(n=>key in n.dataset);}};this.shadowRoot=root;}};
globalThis.customElements={get:()=>true};globalThis.window={customCards:[]};
const {PVLabPlanCard}=await import('../../custom_components/pv_lab/www/pv-lab-plan-card.js');
const programs={pralka:{profileId:'a',variant:'typical',choices:['a','b'].map(id=>({profileId:id,variant:'typical',key:JSON.stringify([id,'typical']),label:id==='a'?'60 min':'Ciemne',durationMinutes:60,energyKWh:1}))}};
const state=()=>({capabilities:{washer_finish_window:true,cycle_programs:true,update_preferences:true,flexible_cycles:true},programs,proposals:[],references:[]});
function card(options={},extra={}){const c=new PVLabPlanCard();c._state={...state(),...extra};c.setConfig({action_layout:'steps',...options});return c;}
test('empty default card shows only device tiles, hides old descriptions/history and prevents Auto without selection',()=>{
 const c=card({show_program_in_device:true},{lastExecution:{cycles:[]},cancelReason:'Anulowano',autoSetup:{active:false,message:'Anulowano Auto'},recentRuns:[{program:{label:'a'},changes:[]}]});const html=c.shadowRoot.innerHTML;assert.doesNotMatch(html,/id="when"|id="launch"|id="auto"|id="execution-details"|Ostatnie uruchomienia|selected-program">\(/);assert.doesNotMatch(html,/Zmieniono wybór —/);
 const legacy=card({hide_actions_without_selection:false,action_layout:'buttons'});assert.match(legacy.shadowRoot.innerHTML,/<button id="auto"[^>]*disabled/);
});
test('selecting the washer reveals When/Run and two independent compact programme segments',async()=>{
 const c=card({default_cycles:{pralka:2},show_program_in_device:true}),html=c.shadowRoot.innerHTML;assert.match(html,/id="when"/);assert.match(html,/id="launch"/);assert.equal(c.shadowRoot.querySelectorAll('[data-cycle-program]').length,2);assert.doesNotMatch(html,/class="program-metrics"|selected-program">\(/);
 const second=c.shadowRoot.querySelectorAll('[data-cycle-program]')[1];await second.handlers.click();assert.equal(c._request.cycle_programs.pralka[0].profileId,'a');assert.equal(c._request.cycle_programs.pralka[1].profileId,'b');assert.equal(c._request.profile_ids.pralka,'a');
 c.shadowRoot.querySelector('#launch').handlers.click();assert.match(c.shadowRoot.innerHTML,/id="auto"/);assert.doesNotMatch(c.shadowRoot.innerHTML,/<button id="auto"[^>]*disabled/);
});
test('Auto allows changing the final laundry deadline and future programme without cancelling Auto',async()=>{
 const c=card({default_cycles:{pralka:2},washer_finish_style:'chips'},{autoSetup:{active:true,counts:{pralka:2,zmywarka:0},range:'both',readyAt:Date.now()+600000}});c._request.range='both';c._whenOpen=true;c.render();const calls=[];c.action=async(a,b)=>calls.push({a,b});
 const deadline=c.shadowRoot.querySelectorAll('[data-finish-action]').find(n=>n.dataset.time==='14:30');assert.ok(deadline);await deadline.handlers.click();assert.equal(calls[0].a,'update_plan');assert.equal(calls[0].b.washer_finish_by,'14:30');assert.deepEqual(calls[0].b.counts,{zmywarka:0,pralka:2});
 const segment=c.shadowRoot.querySelectorAll('[data-cycle-program]')[1];await segment.handlers.click();assert.equal(calls[1].a,'update_plan');assert.equal(calls[1].b.cycle_programs.pralka[1].profileId,'b');assert.ok(calls.every(r=>r.a!=='edit_remaining'));
});
test('time panel starts with 14:00–16:00 half-hour choices and no programme metrics in split bars',()=>{
 const c=card({default_cycles:{pralka:3},washer_finish_style:'chips'});c.shadowRoot.querySelector('#when').handlers.click();const html=c.shadowRoot.innerHTML;for(const time of ['14:00','14:30','15:00','15:30','16:00'])assert.ok(html.includes('data-time="'+time+'"'));assert.ok(!html.includes('data-time="13:00"'));assert.doesNotMatch(html,/class="program-metrics"/);
});

test('default actions are direct buttons and cancellation clears continuous Auto, counts and old request',async()=>{
 const c=card({action_layout:'buttons',default_cycles:{pralka:1}});assert.match(c.shadowRoot.innerHTML,/id="preview"/);assert.match(c.shadowRoot.innerHTML,/id="auto"/);assert.doesNotMatch(c.shadowRoot.innerHTML,/id="when"|id="launch"/);
 c._entry='local';c.preview=false;c._usingDefaults=false;c._state.autoWatch={active:true};c.call=async()=>({...state(),request:{counts:{pralka:2,zmywarka:0}},autoWatch:{active:false},autoSetup:{active:false},execution:{enabled:false,auto:false,cycles:[]}});
 await c.action('cancel');assert.equal(c._state.autoWatch.active,false);assert.equal(c._busy,false);assert.equal(c._request.counts.pralka,1);
 c._config.default_cycles={pralka:0,zmywarka:0};await c.action('cancel');assert.deepEqual(c._request.counts,{pralka:0,zmywarka:0});assert.doesNotMatch(c.shadowRoot.innerHTML,/id="auto"|id="cancel"|Zaplanowane/);
});
test('removing the last device in active Auto cancels it rather than keeping an empty armed selection',async()=>{
 const c=card({action_layout:'buttons',default_cycles:{pralka:3}},{autoSetup:{active:true,counts:{pralka:3,zmywarka:0}}});const calls=[];c.action=async(a,b)=>calls.push({a,b});
 await c.shadowRoot.querySelectorAll('[data-increment]').find(n=>n.dataset.increment==='pralka').handlers.click();assert.equal(calls[0].a,'cancel');
});

test('planning payload cannot replace the requested action or integration entry with old response metadata',async()=>{
 const c=card();c._entry='real-entry';let sent;c._hass={callWS:async value=>{sent=value;return {};}};
 await c.call('cancel',{action:'auto_continuous',entry_id:'stale-entry',type:'wrong'});
 assert.equal(sent.action,'cancel');assert.equal(sent.entry_id,'real-entry');assert.equal(sent.type,'pv_lab/device_schedule');
});
