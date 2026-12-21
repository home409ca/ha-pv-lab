export const CARD_DEFAULTS={
 action_layout:'buttons',hide_actions_without_selection:true,show_change_notice:false,show_idle_history:false,show_change_plan_button:false,
 title:'Zaplanuj uruchomienie',entry_id:'',layout:'compact',show_header:true,max_plans:3,
 show_energy_bar:true,show_pv_surplus:true,show_details:true,show_program_variants:true,
 show_program_in_device:false,show_program_duration:true,show_program_energy:true,
 program_variants_style:'buttons',program_variants_position:'below_devices',
 show_reference_plans:true,show_plan_chart:true,default_cycles:{zmywarka:0,pralka:0},
 device_button_height:36,device_color:'#85b866',auto_color:'#b992df',auto_active_color:'#b992df',
 washer_finish_style:'compact',washer_finish_position:'below_programs',show_washer_finish:true,show_unselected_programs:false,
 card_style:'standard',card_padding:12,card_radius:12,show_auto_button:true,
 show_mode_labels:true,show_hints:false,show_execution_history:true,alternatives_expanded:false,
 cycle_list_style:'simple',cycle_list_expanded:false,show_pending_times:true,show_pending_program:false,show_start_now:false,show_remove_cycle:true,remove_cycle_style:'icon',hide_form_during_plan:true,
 show_running_program:true,show_cycle_controls:true,
 show_now_plan:true,show_cheap_plan:true,show_peak_plan:true
};
export const CARD_GROUPS={
 basics:'Podstawowe',appearance:'Wygląd i kolory',programs:'Programy i liczba cykli',
 laundry:'Zakończenie prania',plans:'Plany i porównania',details:'Szczegóły i widoczność'
};
const field=(key,group,label,type='boolean',extra={})=>({key,group,label,type,...extra});
export const CARD_FIELDS=[
 field('cycle_list_style','plans','Lista pozostałych uruchomień','select',{choices:{simple:'Czytelna lista',compact:'Zwinięta lista'}}),
 field('cycle_list_expanded','plans','Domyślnie rozwiń zwiniętą listę'),
 field('show_pending_times','plans','Godziny pozostałych uruchomień'),
 field('show_pending_program','plans','Nazwa programu przy kolejnym cyklu'),
 field('remove_cycle_style','plans','Usuwanie uruchomienia','select',{choices:{icon:'Mały znak ×',text:'Przycisk Usuń'}}),
 field('show_start_now','plans','Przycisk Teraz przy cyklu'),
 field('show_remove_cycle','plans','Przycisk Usuń przy cyklu'),
 field('hide_form_during_plan','plans','Ukryj formularz, gdy plan jest aktywny'),
 field('show_running_program','programs','Pozwól wskazać faktycznie uruchomiony program'),
 field('show_cycle_controls','plans','Pokaż sterowanie pozostałymi cyklami'),
 field('action_layout','basics','Przyciski działania','select',{choices:{steps:'Kiedy / Uruchom',buttons:'Dziś / Jutro / Zaplanuj / Auto'}}),
 field('hide_actions_without_selection','basics','Ukryj działania bez wybranego urządzenia'),
 field('show_change_notice','details','Komunikat o zmianie wyboru'),
 field('show_idle_history','details','Szczegóły i historia również w pustej karcie'),
 field('show_change_plan_button','plans','Osobny przycisk Zmień plan'),
 field('entry_id','basics','Instalacja PV Lab','entry',{help:'Przy jednej integracji pozostaw wybór automatyczny.'}),
 field('title','basics','Tytuł karty','text'),field('show_header','basics','Pokaż nagłówek'),
 field('layout','appearance','Układ','select',{choices:{compact:'Kompaktowy',full:'Pełny'}}),
 field('card_style','appearance','Wygląd planów','select',{choices:{standard:'Obramowane',soft:'Delikatne tło',minimal:'Minimalistyczne'}}),
 field('card_padding','appearance','Odstępy wewnątrz karty [px]','number',{min:8,max:28}),
 field('card_radius','appearance','Zaokrąglenie karty [px]','number',{min:0,max:28}),
 field('device_button_height','appearance','Wysokość przycisków urządzeń [px]','number',{min:28,max:60}),
 field('device_color','appearance','Kolor wybranego urządzenia','color'),
 field('auto_color','appearance','Kolor przycisku Auto','color'),
 field('auto_active_color','appearance','Kolor aktywnego Auto','color'),
 field('default_cycles.zmywarka','programs','Domyślna liczba cykli zmywarki','number',{min:0,max:3}),
 field('default_cycles.pralka','programs','Domyślna liczba cykli pralki','number',{min:0,max:3}),
 field('show_program_variants','programs','Pokaż wybór programów'),
 field('show_unselected_programs','programs','Pokaż programy również niewybranych urządzeń'),
 field('program_variants_style','programs','Wybór programu','select',{choices:{buttons:'Przycisk — kolejne naciśnięcie zmienia program',select:'Lista rozwijana'}}),
 field('program_variants_position','programs','Położenie programów','select',{choices:{below_devices:'Pod urządzeniami',details:'W rozwijanej sekcji'}}),
 field('show_program_in_device','programs','Nazwa programu przy urządzeniu'),
 field('show_program_duration','programs','Pokaż czas programu'),field('show_program_energy','programs','Pokaż energię programu [kWh]'),
 field('show_washer_finish','laundry','Pokaż wybór godziny zakończenia prania'),
 field('washer_finish_style','laundry','Sposób wyboru godziny','select',{choices:{chips:'Szybkie godziny',compact:'Mały przycisk i kroki co 30 minut',slider:'Suwak',select:'Lista godzin',input:'Wpisanie godziny'},help:'Pole pojawia się po wybraniu pralki lub aktywnego Auto. Podczas pracy pralki jest ukryte. 16:00 oznacza koniec 13:00–16:00.'}),
 field('washer_finish_position','laundry','Miejsce wyboru godziny','select',{choices:{program:'W ustawieniach programu pralki',below_devices:'Pod urządzeniami',below_programs:'Pod programami',below_controls:'Pod przyciskami dni i planowania'},help:'Miejsce wybierasz niezależnie od sposobu podawania godziny.'}),
 field('max_plans','plans','Liczba głównych propozycji','number',{min:1,max:3}),
 field('alternatives_expanded','plans','Od razu rozwiń pozostałe plany'),
 field('show_reference_plans','plans','Pokaż dodatkowe porównania'),
 field('show_now_plan','plans','Porównanie: Teraz'),field('show_cheap_plan','plans','Porównanie: Start tania strefa'),
 field('show_peak_plan','plans','Porównanie: Start szczyt PV'),
 field('show_auto_button','details','Pokaż przycisk Auto'),
 field('show_mode_labels','details','Opis obok kłódki'),field('show_hints','details','Dodatkowe objaśnienia'),
 field('show_energy_bar','details','Pasek udziału PV i sieci'),field('show_pv_surplus','details','Zapas PV przy pasku'),
 field('show_details','details','Przycisk szczegółów „?”'),field('show_plan_chart','details','Wykres w szczegółach'),
 field('show_execution_history','details','Rozwijane szczegóły ostatniego procesu')
];
// Every editable value has the same definition in YAML validation and the UI.
export function configValue(config,key){return key.split('.').reduce((value,k)=>value?.[k],config);}
export function cardOptions(config={}){
 if(!config||typeof config!=='object'||Array.isArray(config))throw new Error('Niepoprawna konfiguracja karty.');
 const q={...structuredClone(CARD_DEFAULTS),...config};
 if(config.washer_finish_style==='program'){q.washer_finish_style='slider';if(config.washer_finish_position===undefined)q.washer_finish_position='program';}
 if(config.default_cycles!==undefined&&(!config.default_cycles||typeof config.default_cycles!=='object'||Array.isArray(config.default_cycles)||Object.entries(config.default_cycles).some(([id,n])=>!['zmywarka','pralka'].includes(id)||!Number.isInteger(n)||n<0||n>3)))throw new Error('default_cycles: zmywarka i pralka, liczby 0–3.');
 q.default_cycles={...CARD_DEFAULTS.default_cycles,...config.default_cycles};
 // Preserve the full layout's established padding unless explicitly configured.
 if(config.card_padding===undefined&&q.layout==='full')q.card_padding=20;
 for(const f of CARD_FIELDS){const value=configValue(q,f.key);let valid=false;
  if(f.type==='boolean')valid=typeof value==='boolean';
  if(f.type==='text'||f.type==='entry')valid=typeof value==='string';
  if(f.type==='color')valid=typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value);
  if(f.type==='select')valid=Object.hasOwn(f.choices,value);
  if(f.type==='number')valid=Number.isInteger(value)&&value>=f.min&&value<=f.max;
  if(!valid)throw new Error('Sprawdź ustawienie „'+f.label+'” ('+f.key+').');
 }return q;
}
export function updateCardConfig(raw,key,value){
 if(!CARD_FIELDS.some(f=>f.key===key))throw new Error('Nieznane ustawienie karty.');
 const next=structuredClone(raw),parts=key.split('.');let target=next;
 for(const part of parts.slice(0,-1)){target[part]={...target[part]};target=target[part];}
 target[parts.at(-1)]=value;cardOptions(next);return next;
}
