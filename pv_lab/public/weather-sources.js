const known={
 'weather.imgw_prognoza_podleszany':'IMGW · Podleszany',
 'weather.openweathermap':'OpenWeatherMap',
 'weather.pirateweather':'Pirate Weather',
 'weather.dom':'Open-Meteo',
 'weather.dom_2':'Gismeteo',
 'weather.mielec':'IMGW · Mielec',
 'model.ecmwf_ifs025':'ECMWF IFS',
 'model.ncep_gfs_global':'NOAA GFS',
 'model.icon_seamless':'DWD ICON',
 'model.meteofrance_seamless':'Météo-France',
 'model.ukmo_seamless':'UK Met Office',
 'model.ecmwf_aifs025_single':'ECMWF AIFS',
 'derived.pv_lab':'Pogoda PV Lab — wynik opublikowany'
};
const platforms={open_meteo:'Open-Meteo',gismeteo:'Gismeteo',met:'Met.no',openweathermap:'OpenWeatherMap',pirateweather:'Pirate Weather',imgw_pib_monitor:'IMGW-PIB Monitor'};
export function weatherSourceLabel(source){
 const id=typeof source==='string'?source:source?.id||'',platform=typeof source==='object'?source.platform:null;
 const label=platforms[platform]||known[id]||(id.startsWith('model.')?'Model '+id.slice(6):typeof source==='object'&&source.name&&source.name!==id?source.name:'Źródło pogody');
 return label+' · '+id;
}
export function weatherFields(settings={}){
 return Object.fromEntries(Object.entries({temperature:'Temperatura',humidity:'Wilgotność',pressure:'Ciśnienie',dewPoint:'Punkt rosy',windSpeed:'Wiatr',windBearing:'Kierunek wiatru',cloud:'Zachmurzenie',radiation:'Promieniowanie'}).filter(([id])=>!['cloud','radiation'].includes(id)||settings.references?.[id]?.confirmed===true));
}
