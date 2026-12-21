import {parseLocalInput} from '../public/presentation.js';
import {localParts} from './time.mjs';
const H=3600000,DAY=24*H;
export function washerFinishTime(value){if(value===undefined||value===null||value==='')return '';if(typeof value!=='string'||!/^([01]\d|2[0-3]):(00|30)$/.test(value))throw new Error('Zakończ pranie do godziny: wybierz czas co 30 minut albo Bez ograniczenia.');return value;}
export function laundryWindows(entry,range,zone){
 const time=washerFinishTime(entry.unloadBy);if(!time)return null;
 const first=localParts(range.earliest,zone).date,last=localParts(range.latest-1,zone).date,windows=[];
 for(let date=first;date<=last;date=new Date(Date.parse(date+'T12:00:00Z')+DAY).toISOString().slice(0,10)){
  if(entry.finishDate&&date!==entry.finishDate)continue;
  const end=parseLocalInput(date+'T'+time,zone);if(!Number.isFinite(end))throw new Error('Nie można określić godziny wyjęcia prania.');
  windows.push([end-3*H,end]);
 }return windows;
}
export const fitsLaundryWindow=(windows,end)=>!windows||windows.some(([a,b])=>end>=a&&end<=b);

export function cycleLaundryWindows(entry,index,range,zone){const windows=laundryWindows(entry,range,zone);return windows&&index<entry.count-1?[[range.earliest,Math.max(...windows.map(w=>w[1]))]]:windows;}
