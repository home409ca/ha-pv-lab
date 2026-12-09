// Reuse the ICU formatters across samples and refreshes; never cache readings.
const numbers=new Map(),dates=new Map(),days=new Map();
function cached(map,key,create){if(!map.has(key)){if(map.size>=32)map.clear();map.set(key,create());}return map.get(key);}
export function formatNumber(value,digits=2){if(!Number.isFinite(value))return '—';return cached(numbers,digits,()=>new Intl.NumberFormat('pl-PL',{maximumFractionDigits:digits,minimumFractionDigits:digits})).format(value);}
export function formatDateTime(at,zone='Europe/Warsaw'){return cached(dates,zone,()=>new Intl.DateTimeFormat('pl-PL',{timeZone:zone,dateStyle:'short',timeStyle:'short'})).format(at);}
export function formatLocalDay(at,zone='Europe/Warsaw'){return cached(days,zone,()=>new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'})).format(at);}
