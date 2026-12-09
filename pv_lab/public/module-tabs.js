export function sectionGroup(module,title){
 const rules={
  reports:[[/Czy PV Lab poprawia/,'Ocena PV Lab'],[/^Prognoza a produkcja/,'Prognoza a produkcja'],[/Laboratorium a produkcja/,'Laboratorium'],[/Czy historia poprawiła/,'Wpływ historii']],
  forecast:[[/Podsumowanie|kolejne dni|Mapa dostępnej|Najlepsze dostępne|Porównanie prognoz|godzina po godzinie/,'Produkcja'],[/Laboratorium|Własna prognoza PV|Prognozy dostawców/,'Źródła i eksperymenty'],[/śnieg|Dostępność paneli|Ostrożniejsza|Wpływ napięcia/i,'Korekty']],
  planner:[[/Co chcesz|harmonogramy|Rekomendacja|Dwie analizy|Najlepsze/,'Zaplanuj'],[/Wykonanie|Historia decyzji|Zapisane plany|Ostatni/,'Wykonanie i rozliczenie']],
  appliances:[[/Wybierz cykle|Profile pracy|Zapisane profile|Odczyt|Historia cykli/,'Cykle i profile']],
  panels:[[/Mapa strat/,'Mapa strat'],[/Układ|Panele|Połacie/,'Układ paneli']],
  weather:[[/Pogoda: prognoza a pomiar/,'Porównanie z pomiarem'],[/Pogoda — jakość/,'Pogoda PV Lab']],
  weatherpv:[[/Własna prognoza PV/,'Produkcja PV'],[/Eksperymenty|Modele i promieniowanie/,'Modele i promieniowanie'],[/Laboratorium/,'Trafność']],
  voltage:[[/Ryzyko|Wpływ/,'Wpływ na prognozę']],
  potential:[[/Produkcja AC/,'Cała instalacja'],[/PV1/,'PV1'],[/PV2/,'PV2']],
  storage:[[/Przeglądarka/,'Pliki'],[/retencja|rozmiar|zapis/i,'Rozmiar i retencja']]
  ,settings:[[/Instalacja|Połacie/,'Instalacja'],[/Encje|Urządzenia/,'Czujniki i urządzenia'],[/Prognoz|Dostawc/,'Źródła prognoz']]
  ,sources:[[/Dostawc|Źródła|Prognoz/,'Prognozy'],[/Pomiar|Jakość/,'Pomiary']]
  ,imports:[[/Influx|Połączenie/,'InfluxDB'],[/Import|histori/i,'Importy']]
  ,history:[[/Produkcja|Historia i trendy/,'Produkcja'],[/Zużycie|Bilans/,'Bilans domu']]
 };
 if(!rules[module])return null;
 return rules[module].find(([pattern])=>pattern.test(title))?.[1]||'Szczegóły';
}
export function mountModuleTabs(root,module){
 if(module==='settings')root=root.querySelector('#settings-form')||root;
 const children=[...root.children],groups=new Map();
 for(const child of children){if(!child.matches('article.card,details.card'))continue;const title=child.querySelector('h2,.section-title')?.textContent||'',name=sectionGroup(module,title);if(!name)return;const list=groups.get(name)||[];list.push(child);groups.set(name,list);}
 if(groups.size<2)return;
 // Keep report filters accessible in every tab without cloning IDs or listeners.
 if(module==='reports'){const select=root.querySelector('#report-mode'),filters=select?.closest('.form-grid');if(filters)root.prepend(filters);}
 const nav=document.createElement('nav');nav.className='module-tabs';nav.setAttribute('role','tablist');nav.setAttribute('aria-label','Sekcje modułu');
 const first=[...groups.values()][0][0];root.insertBefore(nav,first);
 const key='pv-lab-sections:'+module;let selected;try{selected=localStorage.getItem(key);}catch{}
 if(!groups.has(selected))selected=module==='forecast'&&groups.has('Produkcja')?'Produkcja':groups.keys().next().value;
 const buttons=[],panels=[];
 const choose=name=>{selected=name;try{localStorage.setItem(key,name);}catch{}for(const [i,button] of buttons.entries()){const active=button.textContent===name;button.setAttribute('aria-selected',String(active));button.tabIndex=active?0:-1;panels[i].hidden=!active;}};
 for(const [name,nodes] of groups){const i=buttons.length,button=document.createElement('button'),panel=document.createElement('section');button.type='button';button.textContent=name;button.id=`section-tab-${module}-${i}`;button.setAttribute('role','tab');panel.id=`section-panel-${module}-${i}`;panel.className='module-tab-panel';panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby',button.id);button.setAttribute('aria-controls',panel.id);root.insertBefore(panel,nodes[0]);for(const node of nodes)panel.append(node);nav.append(button);buttons.push(button);panels.push(panel);button.addEventListener('click',()=>choose(name));button.addEventListener('keydown',e=>{const delta=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(!delta)return;e.preventDefault();const next=buttons[(i+delta+buttons.length)%buttons.length];choose(next.textContent);next.focus();});}
 choose(selected);
}
