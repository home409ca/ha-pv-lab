import test from 'node:test';
import assert from 'node:assert/strict';
class NodeStub{constructor(){this.handlers={};this.dataset={};}addEventListener(type,fn){this.handlers[type]=fn;}}
globalThis.HTMLElement=class{attachShadow(){const nodes={'#washer-finish-by':new NodeStub(),'#auto':new NodeStub(),'#preview':new NodeStub()};this.shadowRoot={nodes,innerHTML:'',querySelector:key=>nodes[key]||null,querySelectorAll:()=>[]};}};
globalThis.customElements={get:()=>true};globalThis.window={customCards:[]};
const {PVLabPlanCard,washerFinishChoices,washerFinishHint}=await import('../../custom_components/pv_lab/www/pv-lab-plan-card.js');
test('card offers 48 half-hour choices and sends selected time through preview and Auto',()=>{
 assert.equal(washerFinishChoices().length,48);assert.equal(washerFinishChoices()[33],'16:30');assert.match(washerFinishHint('16:00'),/13:00–16:00/);
 const card=new PVLabPlanCard();card._state={capabilities:{washer_finish_window:true}};card.setConfig({action_layout:'buttons',washer_finish_style:'select',default_cycles:{pralka:1}});assert.match(card.shadowRoot.innerHTML,/Pranie zakończ do/);assert.match(card.shadowRoot.innerHTML,/Bez ograniczenia/);
 card.shadowRoot.nodes['#washer-finish-by'].handlers.change({target:{value:'16:00'}});assert.equal(card._request.washer_finish_by,'16:00');assert.equal(card._usingDefaults,false);assert.equal(card._dirty,true);
 const calls=[];card.action=(a,b)=>calls.push([a,b]);card.shadowRoot.nodes['#preview'].handlers.click();card.shadowRoot.nodes['#auto'].handlers.click();assert.equal(calls[0][1].washer_finish_by,'16:00');assert.equal(calls[1][1].washer_finish_by,'16:00');
 card.shadowRoot.nodes['#washer-finish-by'].handlers.change({target:{value:''}});assert.equal(card._request.washer_finish_by,'');
});
test('active Auto keeps the saved deadline editable',()=>{
 const card=new PVLabPlanCard();card._request.counts.pralka=1;card._state={capabilities:{washer_finish_window:true},autoSetup:{active:true,readyAt:Date.now()+600000}};card._request.washer_finish_by='16:00';card.setConfig({action_layout:'buttons',show_program_variants:false,washer_finish_style:'select'});assert.doesNotMatch(card.shadowRoot.innerHTML,/<select[^>]*id="washer-finish-by"[^>]*disabled\b[^>]*>/);assert.match(card.shadowRoot.innerHTML,/value="16:00" selected/);
});

test('new card refuses a timed request to an old app instead of silently ignoring its deadline',async()=>{
 const card=new PVLabPlanCard();card._state={};card.setConfig({action_layout:'buttons',washer_finish_style:'select',default_cycles:{pralka:1}});card._entry='entry';card.call=()=>{throw new Error('must not send request');};await card.action('preview',{washer_finish_by:'16:00'});assert.match(card._error,/Zaktualizuj aplikację/);assert.match(card.shadowRoot.innerHTML,/<select[^>]*id="washer-finish-by"[^>]*disabled\b[^>]*>/);
});
