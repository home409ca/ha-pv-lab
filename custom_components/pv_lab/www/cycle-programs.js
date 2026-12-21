export function normalizeCyclePrograms(request,programs={}){
 request.cycle_programs={...request.cycle_programs};request.profile_ids={...request.profile_ids};request.variants={...request.variants};
 for(const id of ['zmywarka','pralka']){
  const p=programs[id],choices=p?.choices||[],fallback={profileId:request.profile_ids[id]??p?.profileId??null,variant:request.variants[id]||p?.variant||'typical'};
  request.cycle_programs[id]=Array.from({length:request.counts?.[id]||0},(_,i)=>{const row=request.cycle_programs[id]?.[i]||fallback;return choices.length&&!choices.some(c=>c.profileId===row.profileId&&c.variant===row.variant)?{...fallback}:{...row};});
  const first=request.cycle_programs[id][0];if(first){request.profile_ids[id]=first.profileId;request.variants[id]=first.variant;}
 }
 return request;
}
export function setCycleProgram(request,id,index,choice){
 if(!request.cycle_programs?.[id]?.[index])throw new Error('Nie ma takiego uruchomienia.');
 request.cycle_programs[id][index]={profileId:choice.profileId,variant:choice.variant};
 if(index===0){request.profile_ids[id]=choice.profileId;request.variants[id]=choice.variant;}
}

export function planningRequest(q){const allowed=['counts','range','variants','profile_ids','cycle_programs','washer_finish_by'],body=Object.fromEntries(allowed.filter(k=>q[k]!==undefined).map(k=>[k,structuredClone(q[k])]));body.goal='cost';if(q.range==='custom'){body.earliest=q.earliest;body.latest=q.latest;}return body;}
