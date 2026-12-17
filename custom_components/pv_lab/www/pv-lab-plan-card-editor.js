import {CARD_FIELDS,CARD_GROUPS,cardOptions,configValue,updateCardConfig} from './card-config.js';
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export class PVLabPlanCardEditor extends HTMLElement{
 constructor(){super();this.attachShadow({mode:'open'});this._config={};this._entries=[];this._entryRequest=0;}
 setConfig(config){cardOptions(config);const changed=JSON.stringify(this._config)!==JSON.stringify(config);this._config=structuredClone(config);if(changed||!this._rendered)this.render();}
 set hass(value){this._hass=value;if(!this._entriesLoaded&&value?.callWS){this._entriesLoaded=true;const request=++this._entryRequest;value.callWS({type:'pv_lab/planner_entries'}).then(entries=>{if(request!==this._entryRequest)return;this._entries=Array.isArray(entries)?entries:[];if(!this.shadowRoot.activeElement)this.render();}).catch(()=>{});}}
 change(key,value){
  try{const next=updateCardConfig(this._config,key,value);this._config=next;this.error('');const normalized=cardOptions(next);this.shadowRoot.querySelectorAll('[data-option]').forEach(input=>{const current=configValue(normalized,input.dataset.option);if(input.type==='checkbox')input.checked=current;else if(input.value!==String(current))input.value=String(current);});this.dispatchEvent(new CustomEvent('config-changed',{detail:{config:structuredClone(next)},bubbles:true,composed:true}));return true;}
  catch(error){this.error(error.message);return false;}
 }
 error(message){const node=this.shadowRoot.querySelector('[data-error]');if(node){node.textContent=message;node.hidden=!message;}}
 render(){
  const opened=new Map([...this.shadowRoot.querySelectorAll('[data-group]')].map(node=>[node.dataset.group,node.open]));
  const q=cardOptions(this._config),field=f=>{const id='pv-option-'+f.key.replaceAll('.','-'),value=configValue(q,f.key),attributes=`id="${id}" data-option="${f.key}"`;
   let control;
   if(f.type==='boolean')return `<label class="toggle" for="${id}"><input type="checkbox" ${attributes} ${value?'checked':''}><span>${esc(f.label)}</span></label>`;
   if(f.type==='select')control=`<select ${attributes}>${Object.entries(f.choices).map(([v,label])=>`<option value="${esc(v)}" ${value===v?'selected':''}>${esc(label)}</option>`).join('')}</select>`;
   else if(f.type==='entry')control=`<input type="text" ${attributes} list="pv-editor-entries" value="${esc(value)}" placeholder="Automatycznie">`;
   else control=`<input type="${f.type==='number'?'number':f.type==='color'?'color':'text'}" ${attributes} value="${esc(value)}" ${f.type==='number'?`min="${f.min}" max="${f.max}" step="1"`:''}>`;
   return `<label class="field" for="${id}"><span>${esc(f.label)}</span>${control}${f.help?`<small>${esc(f.help)}</small>`:''}</label>`;
  };
  this.shadowRoot.innerHTML=`<style>
   :host{display:block;color:var(--primary-text-color);font:14px/1.45 var(--paper-font-body1_-_font-family,system-ui)}*{box-sizing:border-box}p{margin:0 0 14px;color:var(--secondary-text-color);font-size:13px}details{border-bottom:1px solid var(--divider-color);padding:10px 0}summary{padding:6px 0;font-weight:600;cursor:pointer}.fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:14px 18px;padding:14px 0}.field{display:flex;flex-direction:column;gap:6px}.toggle{display:flex;gap:10px;align-items:center;min-height:42px}.toggle input{height:20px;width:20px;flex-shrink:0}input,select{font:inherit;color:var(--primary-text-color);background:var(--secondary-background-color,var(--card-background-color));border:1px solid var(--divider-color);border-radius:8px;min-height:40px;padding:8px;max-width:100%;width:100%}input[type=color]{padding:4px}small{color:var(--secondary-text-color);font-size:12px}input[type=checkbox]{accent-color:var(--primary-color);width:20px}.error{color:var(--error-color);margin:10px 0}@media(pointer:coarse){input,select{font-size:16px;min-height:44px}}
   </style><p>Wygląd tej karty. Zmiany zobaczysz w podglądzie obok; zapiszesz je przyciskiem „Zapisz” w Home Assistant.</p><div data-error class="error" role="alert" hidden></div>${Object.entries(CARD_GROUPS).map(([group,label])=>`<details data-group="${group}" ${(opened.get(group)??(group==='basics'||group==='laundry'))?'open':''}><summary>${esc(label)}</summary><div class="fields">${CARD_FIELDS.filter(f=>f.group===group).map(field).join('')}</div></details>`).join('')}<datalist id="pv-editor-entries">${this._entries.map(e=>`<option value="${esc(e.entry_id)}">${esc(e.title)}</option>`).join('')}</datalist>`;
  this._rendered=true;
  this.shadowRoot.querySelectorAll('[data-option]').forEach(input=>input.addEventListener('change',()=>{const f=CARD_FIELDS.find(f=>f.key===input.dataset.option),value=f.type==='boolean'?input.checked:f.type==='number'?input.value===''?NaN:Number(input.value):input.value;this.change(f.key,value);}));
 }
}
if(!customElements.get('pv-lab-plan-card-editor'))customElements.define('pv-lab-plan-card-editor',PVLabPlanCardEditor);
