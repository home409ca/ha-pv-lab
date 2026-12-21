import test from 'node:test';
import assert from 'node:assert/strict';
import {CARD_DEFAULTS,CARD_FIELDS,cardOptions,updateCardConfig,configValue} from '../../custom_components/pv_lab/www/card-config.js';
import {washerSelected} from '../../custom_components/pv_lab/www/laundry-controls.js';
const registry=new Map();
globalThis.HTMLElement=class{attachShadow(){const error={hidden:true,textContent:''};this.shadowRoot={innerHTML:'',querySelectorAll:()=>[],querySelector:key=>key==='[data-error]'?error:null};}dispatchEvent(event){(this.events??=[]).push(event);return true;}};
globalThis.customElements={get:name=>registry.get(name),define:(name,value)=>registry.set(name,value)};globalThis.window={customCards:[]};globalThis.document={createElement:name=>new (registry.get(name))()};
const {PVLabPlanCard}=await import('../../custom_components/pv_lab/www/pv-lab-plan-card.js');
const {PVLabPlanCardEditor}=await import('../../custom_components/pv_lab/www/pv-lab-plan-card-editor.js');
test('visual editor covers every current YAML option and emits HA config-changed preserving unknown and nested configuration',()=>{
 const paths=Object.keys(CARD_DEFAULTS).flatMap(k=>k==='default_cycles'?['default_cycles.pralka','default_cycles.zmywarka']:k);assert.deepEqual([...paths].sort(),CARD_FIELDS.map(f=>f.key).sort());
 const editor=PVLabPlanCard.getConfigElement();assert.ok(editor instanceof PVLabPlanCardEditor);
 const raw={type:'custom:pv-lab-plan-card',title:'Dom',default_cycles:{pralka:2,zmywarka:1},visibility:[{condition:'user',users:['local']}],grid_options:{columns:12},other:{preserve:true}},before=JSON.stringify(raw);editor.setConfig(raw);
 assert.equal((editor.shadowRoot.innerHTML.match(/data-option=/g)||[]).length,CARD_FIELDS.length);
 assert.ok(editor.change('washer_finish_style','slider'));assert.ok(editor.change('washer_finish_position','program'));assert.ok(editor.change('default_cycles.pralka',3));
 const event=editor.events.at(-1),value=event.detail.config;assert.equal(event.type,'config-changed');assert.equal(event.bubbles,true);assert.equal(event.composed,true);assert.equal(value.default_cycles.zmywarka,1);assert.equal(value.default_cycles.pralka,3);assert.deepEqual(value.other,raw.other);assert.deepEqual(value.visibility,raw.visibility);assert.equal(JSON.stringify(raw),before);
 const count=editor.events.length;assert.equal(editor.change('card_padding',-2),false);assert.equal(editor.events.length,count);assert.equal(editor._config.card_padding,undefined);assert.equal(editor.shadowRoot.querySelector('[data-error]').hidden,false);
});
test('every exposed field has valid alternate values; YAML validation rejects invalid options without changing input',()=>{
 for(const field of CARD_FIELDS){const value=configValue(CARD_DEFAULTS,field.key),other=field.type==='boolean'?!value:field.type==='select'?Object.keys(field.choices).find(v=>v!==value):field.type==='number'?field.min===value?field.max:field.min:field.type==='color'?'#123ABC':'Zmienione';assert.equal(configValue(cardOptions(updateCardConfig({},field.key,other)),field.key),other);}
 for(const config of [{washer_finish_style:'wrong'},{washer_finish_position:'wrong'},{show_washer_finish:0},{card_padding:500},{card_radius:-1},{show_auto_button:'false'},{device_color:'url(evil)'},{default_cycles:{pralka:8}}])assert.throws(()=>cardOptions(config));
 assert.equal(cardOptions({washer_finish_style:'program'}).washer_finish_style,'slider');assert.equal(cardOptions({washer_finish_style:'program'}).washer_finish_position,'program');
});
function card(config={},state={}){const c=new PVLabPlanCard();c._state={capabilities:{washer_finish_window:true},...state};c.setConfig({action_layout:'buttons',hide_actions_without_selection:false,default_cycles:{pralka:1},...config});return c;}
test('all twenty time-control and placement combinations render once; selected time survives appearance changes',()=>{
 for(const style of ['chips','compact','slider','select','input'])for(const position of ['program','below_devices','below_programs','below_controls']){
  const c=card({washer_finish_style:style,washer_finish_position:position});c._request.washer_finish_by='16:00';c.render();const html=c.shadowRoot.innerHTML,marker=html.indexOf('<div class="laundry');assert.ok(marker>=0,style+position);assert.equal((html.match(/class="laundry-(?:box|compact)(?: |")/g)||[]).length,1,style+position);
  if(style==='input')assert.match(html,/type="time" step="1800"/);if(style==='slider')assert.match(html,/min="0" max="1410" step="30"/);if(position==='program')assert.match(html,/id="washer-program-panel"/);
  c._dirty=true;c.setConfig({...c._config,card_style:'minimal',washer_finish_style:'select'});assert.equal(c._request.washer_finish_by,'16:00');
 }
});
test('no washer means no time control, while selected washer, running washer and Auto retain access',()=>{
 for(const state of [{},{execution:{enabled:true,cycles:[{deviceId:'zmywarka'}]}}]){assert.equal(washerSelected({counts:{pralka:0}},state),false);const c=card({default_cycles:{pralka:0,zmywarka:1}},state);assert.doesNotMatch(c.shadowRoot.innerHTML,/data-finish-action=|id="washer-finish-by"/);}
 for(const state of [{autoSetup:{active:true}},{autoWatch:{active:true}},{execution:{enabled:true,cycles:[{deviceId:'pralka'}]}}])assert.equal(washerSelected({counts:{pralka:0}},state),true);
 const c=card({show_washer_finish:false});assert.doesNotMatch(c.shadowRoot.innerHTML,/data-finish-action=/);
 const fallback=card({show_program_variants:false,washer_finish_style:'select',washer_finish_position:'program'});assert.match(fallback.shadowRoot.innerHTML,/id="washer-program-panel"/);assert.match(fallback.shadowRoot.innerHTML,/id="washer-finish-by"/);
});
test('editor preview cannot approve, cancel, change modes or arm Auto; appearance configuration has no switch calls',async()=>{
 const c=card();c.preview=true;let calls=0;c.call=async()=>{calls++;};for(const action of ['preview','approve','auto','auto_continuous','mode','cancel'])await c.action(action,{enabled:true});assert.equal(calls,0);assert.match(c._error,/Podgląd edytora/);
 const editor=new PVLabPlanCardEditor();editor.setConfig({type:'custom:pv-lab-plan-card'});const requests=[];editor.hass={callWS:async value=>{requests.push(value);return [];}};await Promise.resolve();assert.deepEqual(requests,[{type:'pv_lab/planner_entries'}]);
});
test('reference visibility can be changed without losing the approved reference or its cancel controls',async()=>{
 const {visibleCardPlans}=await import('../../custom_components/pv_lab/www/pv-lab-plan-card.js'),now=Date.now(),normal={id:'p0',complete:true,start:now+3600000,cost:1,importKWh:1,cycles:[]},ref={...normal,id:'ref',kind:'cheap',referenceStart:now+3600000};
 assert.deepEqual(visibleCardPlans({proposals:[normal],references:[ref]},3,now,{show_reference_plans:false}).map(p=>p.id),['p0']);
 assert.equal(visibleCardPlans({proposals:[normal],references:[ref],approved:true,approvedId:'ref'},3,now,{show_reference_plans:false})[0].id,'ref');
 const c=card({show_auto_button:false},{autoWatch:{active:true,queue:{}}});assert.match(c.shadowRoot.innerHTML,/id="auto"/);assert.match(c.shadowRoot.innerHTML,/id="cancel"/);
});

test('running icon uses real activity; next plan remains available and running washer controls are hidden',()=>{
 const state={blocksPlanning:false,activity:{devices:[{id:'pralka',name:'Pralka',running:true,blockedUntil:Date.now()+3600000}]},execution:{enabled:false,monitoring:true,auto:false,cycles:[{deviceId:'pralka',name:'Pralka',status:'sent'}]}};
 const c=card({washer_finish_style:'chips'},state),html=c.shadowRoot.innerHTML;
 assert.match(html,/class="appliance running"/);assert.match(html,/Pracuje/);assert.match(html,/prefers-reduced-motion/);
 assert.doesNotMatch(html,/data-finish-action=|data-program="pralka"/);assert.doesNotMatch(html,/<button id="preview"[^>]*disabled/);assert.match(html,/<details[^>]*id="execution-details"[^>]*><summary>/);assert.doesNotMatch(html,/<details[^>]*id="execution-details"[^>]* open/);
 c._state={...state,blocksPlanning:true};c.render();assert.match(c.shadowRoot.innerHTML,/<button id="preview"/);
});
test('cancelled monitoring record cannot freeze planning; quick deadline choices include every half hour from 13 to 16',()=>{
 const c=card({washer_finish_style:'chips'},{blocksPlanning:false,cancelReason:'Anulowano przez użytkownika',execution:{enabled:false,monitoring:true,cycles:[]}}),html=c.shadowRoot.innerHTML;
 assert.doesNotMatch(html,/<button id="preview"[^>]*disabled/);for(const time of ['14:00','14:30','15:00','15:30','16:00'])assert.ok(html.includes('data-time="'+time+'"'),time);assert.ok(!html.includes('data-time="18:00"'));
});

test('physical completion refresh preserves an unsaved next-cycle selection',async()=>{
 const c=card();c._entry='test';c._dirty=true;c._request.counts.pralka=2;c._request.washer_finish_by='15:30';c.call=async()=>({completedAt:123,blocksPlanning:false,defaults:{counts:{pralka:0,zmywarka:0}},proposals:[],references:[]});await c.status();assert.equal(c._request.counts.pralka,2);assert.equal(c._request.washer_finish_by,'15:30');assert.equal(c._dirty,true);
});

test('flexible cycle controls are compact and collapsed; current programme editor is separate from future programme',()=>{
 const now=Date.now(),state={capabilities:{washer_finish_window:true,flexible_cycles:true},blocksPlanning:true,runSessions:[{id:'run',deviceId:'pralka',start:now-600000,program:{profileId:'a',variant:'typical',label:'Ciemne'}}],activity:{devices:[{id:'pralka',running:true,blockedUntil:now+3600000,remainingKWh:.4}]},execution:{planId:'p',enabled:true,mode:'flexible',cycles:[{key:'pralka_2',deviceId:'pralka',name:'Drugie pranie',status:'pending',start:now+3600000}]}};
 const c=card({cycle_list_style:'compact',show_start_now:true,show_change_plan_button:true},state),html=c.shadowRoot.innerHTML;assert.match(html,/id="edit-remaining"/);assert.match(html,/<details id="remaining-list" >|<details id="remaining-list">/);assert.match(html,/data-running-program="run"/);assert.match(html,/data-cycle-start="pralka_2" disabled/);assert.match(html,/data-cycle-program="pralka"/);
 c._state={...state,editingRemaining:true,blocksPlanning:false};c.render();assert.match(c.shadowRoot.innerHTML,/data-cycle-program="pralka"/);assert.match(c.shadowRoot.innerHTML,/Ile cykli chcesz jeszcze wykonać/);
 c.setConfig({...c._config,show_running_program:false,show_cycle_controls:false});assert.doesNotMatch(c.shadowRoot.innerHTML,/id="edit-remaining"|data-running-program=/);
});

test('phone defaults keep one-line rows with only remove; advanced actions and inactive form are hidden',()=>{
 const c=card({action_layout:'steps',hide_actions_without_selection:true},{capabilities:{flexible_cycles:true},blocksPlanning:true,execution:{planId:'p',enabled:true,mode:'flexible',cycles:[{key:'a',deviceId:'zmywarka',name:'Zmywarka',status:'pending',start:Date.now()+3600000,end:Date.now()+7200000}]}}),html=c.shadowRoot.innerHTML;
 assert.doesNotMatch(html,/data-cycle-start=|id="preview"|data-range=/);assert.match(html,/data-cycle-skip="a"/);assert.match(html,/remove-mark/);assert.match(html,/remaining-label\{flex-direction:row/);assert.equal(c._config.show_pending_program,false);assert.equal(c._config.show_hints,false);
});
