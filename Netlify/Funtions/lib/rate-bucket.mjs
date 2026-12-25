import {PlatformError} from './platform.mjs';
export const rateUnavailable=()=>new PlatformError(503,'A proteção de acesso está temporariamente indisponível. Tente novamente mais tarde.');
// Server-only primitive. Callers derive the key from a verified identity and a closed policy table.
export async function consumeRateBucket(db,{collection,key,capacity,now=Date.now()}){
 if(!['limitesPublicosV1032','limitesAutenticadosV1034','limitesWebhooksV1036'].includes(collection)||!/^([a-f0-9]{64})$/.test(key)||!Number.isSafeInteger(capacity)||capacity<1||!Number.isSafeInteger(now)||now<0)throw rateUnavailable();
 try{
  const ref=db.doc(collection+'/'+key);
  await db.runTransaction(async tx=>{
   const snapshot=await tx.get(ref),old=snapshot.exists?snapshot.data():null;
   if(old&&(!Number.isFinite(old.tokens)||old.tokens<0||old.tokens>capacity||!Number.isSafeInteger(old.at)||old.at<0))throw rateUnavailable();
   const at=Math.max(now,old?.at||0),available=old?Math.min(capacity,old.tokens+(at-old.at)*capacity/60000):capacity;
   if(available<1)throw Object.assign(new PlatformError(429,'Muitos acessos em pouco tempo. Aguarde antes de tentar novamente.'),{retryAfter:Math.max(1,Math.ceil((Math.max(0,at-now)+(1-available)*60000/capacity)/1000))});
   tx.set(ref,{tokens:available-1,at,expiresAt:new Date(at+2*86400000)});
  });
 }catch(error){if(error?.status===429)throw error;throw rateUnavailable();}
}
