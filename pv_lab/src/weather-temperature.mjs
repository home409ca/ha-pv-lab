export const temperatureModes={home:'Czujnik przy domu',parcel:'Paczkomat',mean:'Średnia obu czujników'};
export function temperatureReferences(settings){
 const home=settings.references?.temperature||{entity:'sensor.temperatura_na_zewnatrz',confirmed:false,kind:'local'},check=settings.checks?.parcelTemperature;
 const parcel={entity:check?.entity||'sensor.parcel_locker_gszv01bapp_temperatura',confirmed:check?.confirmed===true,kind:'regional',note:check?.note||'Paczkomat około 3 km od domu; odrębne odniesienie pomocnicze.'};
 return {home,parcel,mean:{entity:'średnia: '+home.entity+' + '+parcel.entity,components:[home.entity,parcel.entity],confirmed:home.confirmed===true&&parcel.confirmed===true,kind:'regional',note:'Średnia arytmetyczna obu średnich godzinowych; nie jest dodatkowym czujnikiem ani potwierdzeniem temperatury na posesji.'}};
}
export function weatherMeasurement(day,start,param,ref){
 if(param==='temperature'&&ref.components){
  const ids=[...new Set(ref.components)];if(ids.length!==2)return null;
  const parts=ids.map(id=>day?.measurements[start]?.[id]);if(parts.some(v=>v?.param!=='temperature'||v.basis!=='hourly_mean'||!Number.isFinite(v.value)))return null;
  return {param,value:(parts[0].value+parts[1].value)/2,entity:ref.entity,unit:'°C',basis:'hourly_mean',source:'two_sensor_mean',knownAt:Math.max(...parts.map(p=>p.knownAt||0)),components:ids};
 }
 const value=day?.measurements[start]?.[ref.entity];return value?.param===param&&Number.isFinite(value.value)?value:null;
}
export function temperatureSettings(settings,mode='home'){
 if(!Object.hasOwn(temperatureModes,mode))throw new Error('Niepoprawne odniesienie temperatury.');
 return {...settings,references:{...settings.references,temperature:temperatureReferences(settings)[mode]}};
}
export function temperatureRankComparison(days,mode,settings,now){
 const refs=temperatureReferences(settings),rows=[];
 for(const day of days.values())for(const r of Object.values(day.forecasts))if(r.mode===mode&&r.start+3600000<=now&&r.start>=now-90*86400000)rows.push({day,r});
 const ids=[...new Set(rows.flatMap(({r})=>Object.keys(r.sources).filter(id=>Number.isFinite(r.sources[id]?.temperature))))].sort(),paired=rows.filter(({day,r})=>Object.values(refs).every(ref=>weatherMeasurement(day,r.start,'temperature',ref))&&ids.every(id=>Number.isFinite(r.sources[id]?.temperature))),dates=[...new Set(paired.map(({day})=>day.date))].sort();
 const scores=Object.fromEntries(Object.entries(refs).map(([key,ref])=>{
  const a=ids.map(id=>{let abs=0,bias=0;for(const {day,r} of paired){const error=r.sources[id].temperature-weatherMeasurement(day,r.start,'temperature',ref).value;abs+=Math.abs(error);bias+=error;}return {id,n:paired.length,mae:paired.length?abs/paired.length:null,bias:paired.length?bias/paired.length:null};}).sort((a,b)=>(a.mae??Infinity)-(b.mae??Infinity)||a.id.localeCompare(b.id));
  let rank=0;for(let i=0;i<a.length;i++){if(!i||Math.abs(a[i].mae-a[i-1].mae)>1e-9)rank=i+1;a[i].rank=paired.length?rank:null;}return [key,a];
 }));
 return {modes:temperatureModes,references:refs,hours:paired.length,days:dates.length,from:dates[0]||null,to:dates.at(-1)||null,scores};
}
