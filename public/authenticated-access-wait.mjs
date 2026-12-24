export function createAuthenticatedAccessFetch({getUid,request=(...args)=>fetch(...args),now=Date.now}={}){
 const waits=new Map(),pending=new Map();
 const changed=()=>Object.assign(Error('A conta mudou. Os dados pendentes foram preservados.'),{code:'session-changed'});
 const waitError=seconds=>Object.assign(Error('Aguarde '+seconds+' segundos antes de tentar novamente. Seus dados foram preservados.'),{status:429,code:'rate-limited',retryAfter:seconds});
 return async function authenticatedFetch(url,options,{family,expectedUid,dedupeKey=null}={}){
  const uid=getUid?.();if(!uid||uid!==expectedUid)throw changed();
  if(typeof family!=='string'||!family)throw Error('Ação de acesso não identificada.');
  const key=JSON.stringify([uid,family]),remaining=Math.ceil(((waits.get(key)||0)-now())/1000);
  if(remaining>0)throw waitError(remaining);
  const flight=dedupeKey===null?null:JSON.stringify([uid,family,dedupeKey]);
  if(flight&&pending.has(flight)){const response=await pending.get(flight);if(getUid()!==uid)throw changed();return response.clone?.()||response;}
  const run=(async()=>{
   const response=await request(url,options);
   if(getUid()!==uid)throw changed();
   if(response.status===429){
    const value=response.headers?.get('retry-after'),seconds=value&&/^\d+$/.test(value)?Number(value):Math.ceil((Date.parse(value)-now())/1000);
    const delay=Math.max(1,Math.min(86400,Number.isFinite(seconds)?seconds:60));
    waits.set(key,Math.max(waits.get(key)||0,now()+delay*1000));throw waitError(delay);
   }
   return response;
  })();
  if(flight)pending.set(flight,run);
  try{const response=await run;return flight?(response.clone?.()||response):response;}finally{if(flight&&pending.get(flight)===run)pending.delete(flight);}
 };
}
