import {createHmac} from 'node:crypto';
import {isIP} from 'node:net';
import {PlatformError} from './platform.mjs';
export const publicRateEnabled=()=>process.env.PUBLIC_RATE_LIMIT_ENABLED==='true';
const limits={ingress:600,catalog:120,quote:30,document:120,receipt:120,promissoria:120,status:60,mutation:60,sign:10,'confirm-delivery':10};
function unavailable(){return new PlatformError(503,'A proteção de acesso está temporariamente indisponível. Tente novamente mais tarde.');}
function network(req){
 if(process.env.PUBLIC_RATE_LIMIT_TRUST_NETLIFY_IP!=='true')throw unavailable();
 const raw=req.headers.get('x-nf-client-connection-ip');if(!raw||raw!==raw.trim()||!isIP(raw))throw unavailable();
 // URL canonicalizes IPv6, including IPv4-mapped addresses; normalize mapped IPv4 to the same identity.
 if(isIP(raw)===4)return raw;
 const host=new URL('http://['+raw+']/').hostname.slice(1,-1).toLowerCase();
 const mapped=host.match(/^::ffff:([a-f0-9]{1,4}):([a-f0-9]{1,4})$/);
 if(mapped){const n=parseInt(mapped[1],16)*65536+parseInt(mapped[2],16);return [n>>>24,(n>>>16)&255,(n>>>8)&255,n&255].join('.');}
 return host;
}
export async function publicRateLimit(req,family,getDb,{now=Date.now(),token=null,action=''}={}){
 if(!publicRateEnabled())return;
 const secret=process.env.PUBLIC_RATE_LIMIT_SECRET;
 if(typeof secret!=='string'||secret.length<32||!Object.hasOwn(limits,family)||!Number.isSafeInteger(now)||now<0)throw unavailable();
 const ip=network(req),capacity=limits[family];
 const key=createHmac('sha256',secret).update(JSON.stringify(['v1',family,ip,token,action])).digest('hex');
 try{
  const db=getDb(),ref=db.doc('limitesPublicosV1032/'+key);
  await db.runTransaction(async tx=>{
   const snapshot=await tx.get(ref),old=snapshot.exists?snapshot.data():null;
   if(old&&(!Number.isFinite(old.tokens)||old.tokens<0||old.tokens>capacity||!Number.isSafeInteger(old.at)||old.at<0))throw unavailable();
   // A server clock rollback never creates additional tokens.
   const at=Math.max(now,old?.at||0),available=old?Math.min(capacity,old.tokens+(at-old.at)*capacity/60000):capacity;
   if(available<1)throw Object.assign(new PlatformError(429,'Muitos acessos em pouco tempo. Aguarde antes de tentar novamente.'),{retryAfter:Math.max(1,Math.ceil((Math.max(0,at-now)+(1-available)*60000/capacity)/1000))});
   tx.set(ref,{tokens:available-1,at,expiresAt:new Date(at+2*86400000)});
  });
 }catch(error){if(error?.status===429)throw error;throw unavailable();}
}
export async function boundedPublicText(req,maxBytes){
 const length=req.headers?.get('content-length');
 if(length&&/^\d+$/.test(length)&&Number(length)>maxBytes)throw new PlatformError(413,'Solicitação muito grande.');
 if(!req.body?.getReader){const text=await req.text();if(Buffer.byteLength(text,'utf8')>maxBytes)throw new PlatformError(413,'Solicitação muito grande.');return text;}
 const reader=req.body.getReader(),chunks=[];let size=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>maxBytes){await reader.cancel();throw new PlatformError(413,'Solicitação muito grande.');}chunks.push(Buffer.from(value));}}finally{reader.releaseLock();}
 return Buffer.concat(chunks).toString('utf8');
}
