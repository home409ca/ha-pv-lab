import {mkdir,readFile,writeFile,rename,appendFile,readdir,unlink,stat,lstat} from 'node:fs/promises';
import path from 'node:path';
import {isGzip,decodeBytes,verifiedGzip,gzipBytes} from './compression.mjs';
const JOURNAL=/^(sample|forecast|published|revision|execution|auto-decisions|weather-forecast|weather-evaluation|weather-availability|weather-model)-\d{4}-\d{2}-\d{2}\.jsonl$/;
const STATE=/^(model|statistics|historical-energy|influx-history|provider-cache-history|energy-forecast-archive|reports|daily-final|revisions|appliance-profiles|optimizer-load|optimizer-history|forecast-lab|weather-lab|weather-verification|weather-models|grid-risk|dashboard-plan|(influx-day|lab-day|weather-calendar|weather-observed)-\d{4}-\d{2}-\d{2})\.json$/;
const MIN_STATE_BYTES=32768,stamp=s=>String(s.size)+':'+String(s.mtimeMs);
export class Storage {
  constructor(dir) {this.dir=dir;this.queue=Promise.resolve();this.bytes=0;this.packed=new Set();this.compression=null;}
  async init(){await mkdir(this.dir,{recursive:true});}
  async read(name,fallback){try{return JSON.parse((await decodeBytes(await readFile(path.join(this.dir,name)))).bytes.toString('utf8'));}catch(e){if(e.code==='ENOENT')return structuredClone(fallback);throw new Error(`Nie można odczytać ${name}; plik zachowano do odzyskania.`);}}
  async atomic(name,value){const p=path.join(this.dir,name),text=JSON.stringify(value);const task=this.queue.then(async()=>{const bytes=Buffer.from(text),packed=STATE.test(name)&&bytes.length>=MIN_STATE_BYTES?await verifiedGzip(bytes):bytes;await writeFile(p+'.tmp',packed,{mode:0o600});await rename(p+'.tmp',p);});this.queue=task.catch(()=>{});return task;}
  async journal(kind,row){const name=`${kind}-${new Date(row.at).toISOString().slice(0,10)}.jsonl`,p=path.join(this.dir,name),text=JSON.stringify(row)+'\n';const task=this.queue.then(async()=>{if(JOURNAL.test(name)){await this.packFile(name);await appendFile(p,await gzipBytes(Buffer.from(text),{level:6}),{mode:0o600});}else await appendFile(p,text,{mode:0o600});});this.queue=task.catch(()=>{});return task;}
  async packFile(name){if(this.packed.has(name))return;const p=path.join(this.dir,name);let original;try{original=await readFile(p);}catch(e){if(e.code==='ENOENT')return;throw e;}if(isGzip(original)){this.packed.add(name);return;}const packed=await verifiedGzip(original);await writeFile(p+'.tmp',packed,{mode:0o600});await rename(p+'.tmp',p);this.packed.add(name);}
  compressForecastArchives(){return this.compactArchives();}
  compactArchives(now=Date.now()){
   const task=this.queue.then(async()=>{
    const indexName='storage-compression.json';let index;try{index=await this.read(indexName,{version:1,files:{}});}catch{index={version:1,files:{}};}const known=index.version===1&&index.files&&typeof index.files==='object'?index.files:{},next={},today=new Date(now).toISOString().slice(0,10),result={at:now,count:0,checked:0,beforeBytes:0,afterBytes:0,errors:[]};
    for(const name of (await readdir(this.dir)).sort()){
     if(!JOURNAL.test(name)&&!STATE.test(name))continue;
     const p=path.join(this.dir,name);try{const info=await lstat(p);if(!info.isFile()||info.isSymbolicLink())continue;
      if(known[name]===stamp(info)){next[name]=known[name];continue;}
      const original=await readFile(p),packed=isGzip(original),journal=JOURNAL.test(name),active=journal&&name.slice(-16,-6)>=today;
      if(packed&&active)continue;
      if(!journal&&info.size<MIN_STATE_BYTES&&!packed)continue;
      const decoded=await decodeBytes(original);if(!journal)JSON.parse(decoded.bytes.toString('utf8'));
      const candidate=await verifiedGzip(decoded.bytes);result.checked++;result.beforeBytes+=original.length;result.afterBytes+=original.length;
      if(candidate.length<original.length){await writeFile(p+'.tmp',candidate,{mode:0o600});const saved=await decodeBytes(await readFile(p+'.tmp'));if(!saved.bytes.equals(decoded.bytes))throw new Error('Weryfikacja pliku tymczasowego nie powiodła się');await rename(p+'.tmp',p);result.count++;if(journal)this.packed.add(name);}
      result.afterBytes+=(await stat(p)).size-original.length;next[name]=stamp(await stat(p));
     }catch(e){result.errors.push({name,reason:e.message});}
    }
    result.savedBytes=Math.max(0,result.beforeBytes-result.afterBytes);result.lastSaving=result.count?{at:now,files:result.count,savedBytes:result.savedBytes}:index.lastSaving||null;const encoded=JSON.stringify({version:1,files:next,lastSaving:result.lastSaving,last:result});try{await writeFile(path.join(this.dir,indexName+'.tmp'),encoded,{mode:0o600});await rename(path.join(this.dir,indexName+'.tmp'),path.join(this.dir,indexName));}catch(e){result.errors.push({name:indexName,reason:e.message});}
    this.compression=result;return result;
   });this.queue=task.catch(()=>{});return task;
  }
  async journalNames(kind,days){const since=Date.now()-days*86400000;return (await readdir(this.dir)).filter(n=>n.startsWith(kind+'-')&&n.endsWith('.jsonl')&&Date.parse(n.slice(kind.length+1,kind.length+11))+86400000>=since).sort();}
  async readJournalFile(name){
    const original=await readFile(path.join(this.dir,name)),decoded=await decodeBytes(original,{recoverTail:true}),lines=decoded.bytes.toString('utf8').split('\n'),good=[],rows=[];
    if(decoded.truncated)await writeFile(path.join(this.dir,name+'.partial'),original,{mode:0o600});
    for(let i=0;i<lines.length;i++){if(!lines[i])continue;try{const r=JSON.parse(lines[i]);good.push(lines[i]);rows.push(r);}catch(e){if(i!==lines.length-1)throw new Error(`Uszkodzony dziennik ${name}, wiersz ${i+1}.`);
      if(!decoded.truncated)await writeFile(path.join(this.dir,name+'.partial'),lines[i]);const repaired=Buffer.from(lines.slice(0,i).join('\n')+'\n');await writeFile(path.join(this.dir,name)+'.tmp',isGzip(original)?await verifiedGzip(repaired):repaired,{mode:0o600});await rename(path.join(this.dir,name)+'.tmp',path.join(this.dir,name));}}
    if(decoded.truncated){await writeFile(path.join(this.dir,name)+'.tmp',await verifiedGzip(Buffer.from(good.join('\n')+(good.length?'\n':''))),{mode:0o600});await rename(path.join(this.dir,name)+'.tmp',path.join(this.dir,name));}
    return rows;
  }
  async load(kind,days){const since=Date.now()-days*86400000,rows=[];for(const name of await this.journalNames(kind,days))for(const r of await this.readJournalFile(name))if(r.at>=since)rows.push(r);return rows;}
  async* iterateJournal(kind,days,until=Date.now()){
   const since=until-days*86400000,names=await this.journalNames(kind,days);
   for(const name of names){const task=this.queue.then(()=>this.readJournalFile(name));this.queue=task.catch(()=>{});const rows=await task;for(const row of rows)if(row.at>=since&&row.at<=until)yield row;}
  }
  loadJournalSnapshot(kind,days){const task=this.queue.then(()=>this.load(kind,days));this.queue=task.catch(()=>{});return task;}
  prune(c){const task=this.queue.then(()=>this.pruneFiles(c));this.queue=task.catch(()=>{});return task;}
  async pruneFiles(c){let bytes=0;for(const name of await readdir(this.dir)){const days=name.startsWith('sample-')?c.retention.samplesDays:name.startsWith('forecast-')||name.startsWith('published-')?c.retention.forecastsDays:name.startsWith('revision-')?c.retention.revisionsDays:null;const p=path.join(this.dir,name);if(name.startsWith('sample-')&&name.endsWith('.partial')&&c.retention.voltageHours===0){await unlink(p);continue;}if(days!==null&&Date.parse(name.split('-').slice(1).join('-').slice(0,10))+86400000<Date.now()-days*86400000){await unlink(p);continue;}
    if(/^sample-.*\.jsonl$/.test(name)){const original=await readFile(p),decoded=await decodeBytes(original),lines=decoded.bytes.toString('utf8').split('\n');let changed=false;const out=[];for(const line of lines){if(!line)continue;let row;try{row=JSON.parse(line);}catch{throw new Error(`Uszkodzony dziennik ${name}; retencja nie zmieniła jego zawartości.`);}const clean=withoutExpiredVoltage(row,c);if(clean!==row)changed=true;out.push(JSON.stringify(clean));}if(changed){await writeFile(p+'.tmp',isGzip(original)?await verifiedGzip(Buffer.from(out.join('\n')+'\n')):out.join('\n')+'\n');await rename(p+'.tmp',p);}}
    bytes+=(await stat(p)).size;}this.bytes=bytes;}
  async usage(codeDir){return {dataBytes:await directoryBytes(this.dir),codeBytes:codeDir?await directoryBytes(codeDir,new Set([path.resolve(this.dir)])):0,at:Date.now(),compression:this.compression};}
  async files(){const files=await Promise.all((await readdir(this.dir)).filter(n=>!['integration-key.json','influx-credentials.json','ai-private.json'].includes(n)&&!n.endsWith('.tmp')).map(async name=>{try{const info=await lstat(path.join(this.dir,name));if(!info.isFile())return null;let compressed=false;if(/\.jsonl?$/.test(name)){const {open}=await import('node:fs/promises'),handle=await open(path.join(this.dir,name),'r');try{const b=Buffer.alloc(3);await handle.read(b,0,3,0);compressed=isGzip(b);}finally{await handle.close();}}return {name,bytes:info.size,compressed};}catch(e){if(e.code==='ENOENT')return null;throw e;}}));return files.filter(Boolean);}

}
export function withoutExpiredVoltage(row,c,now=Date.now()){
  if(!Array.isArray(row.voltages)||c.retention.voltageHours>0&&row.at>=now-c.retention.voltageHours*3600000)return row;
  const {voltages,...rest}=row;return {...rest,voltageFlag:row.voltageFlag||(voltages.some(v=>v===null)?'missing':voltages.some(v=>v>=c.quality.voltageWarning)?'high':'normal'),voltageThreshold:row.voltageThreshold||c.quality.voltageWarning};
}

export async function directoryBytes(dir,excluded=new Set()){let total=0;for(const name of await readdir(dir)){const file=path.resolve(dir,name);if(excluded.has(file)||['.git','__pycache__','node_modules'].includes(name))continue;try{const info=await lstat(file);if(info.isSymbolicLink())continue;if(info.isDirectory())total+=await directoryBytes(file,excluded);else if(info.isFile())total+=info.size;}catch(e){if(e.code!=='ENOENT')throw e;}}return total;}
