import {gzip,gunzip,constants,createGzip} from 'node:zlib';
import {promisify} from 'node:util';
import {Readable} from 'node:stream';
export const gzipBytes=promisify(gzip),gunzipBytes=promisify(gunzip);
export const isGzip=b=>b.length>=3&&b[0]===31&&b[1]===139&&b[2]===8;
export async function decodeBytes(b,{recoverTail=false}={}){if(!isGzip(b))return {bytes:b,truncated:false};try{return {bytes:await gunzipBytes(b),truncated:false};}catch(e){if(!recoverTail||e.code!=='Z_BUF_ERROR')throw e;return {bytes:await gunzipBytes(b,{finishFlush:constants.Z_SYNC_FLUSH}),truncated:true};}}
export async function verifiedGzip(bytes){const packed=await gzipBytes(bytes,{level:6});if(!(await gunzipBytes(packed)).equals(bytes))throw new Error('Nie udało się zweryfikować kompresji; oryginał pozostaje bez zmian.');return packed;}
// JSON tokens are synchronous and buffered; only journal iterators and bounded chunks await I/O.
// This also streams nested arrays/objects instead of allocating one giant JSON string.
function* jsonParts(value,key='',ancestors=new Set()){
 if(value&&typeof value.toJSON==='function')value=value.toJSON(key);
 if(value&&typeof value[Symbol.asyncIterator]==='function'){yield '[';yield {iterator:value};yield ']';return;}
 if(value&&typeof value==='object'){
  if(ancestors.has(value))throw new TypeError('Circular JSON data');ancestors.add(value);
  try{if(Array.isArray(value)){yield '[';for(let i=0;i<value.length;i++){if(i)yield ',';const v=value[i];if(v===undefined||typeof v==='function'||typeof v==='symbol')yield 'null';else yield* jsonParts(v,String(i),ancestors);}yield ']';}
   else{yield '{';let first=true;for(const k of Object.keys(value)){let v=value[k];if(v&&typeof v.toJSON==='function')v=v.toJSON(k);if(v===undefined||typeof v==='function'||typeof v==='symbol')continue;if(!first)yield ',';first=false;yield JSON.stringify(k)+':';yield* jsonParts(v,k,ancestors);}yield '}';}
  }finally{ancestors.delete(value);}return;
 }
 yield JSON.stringify(value)??'null';
}
export function exportStream(value){return Readable.from((async function*(){let buffer='';const limit=65536;
 async function* consume(parts){for(const part of parts){if(typeof part==='string'){buffer+=part;if(buffer.length>=limit){yield buffer;buffer='';}}else{let first=true;for await(const row of part.iterator){if(!first)buffer+=',';first=false;yield* consume(jsonParts(row));}}}}
 yield* consume(jsonParts(value));if(buffer)yield buffer;
})());}
export const exportGzip=()=>createGzip({level:6});
