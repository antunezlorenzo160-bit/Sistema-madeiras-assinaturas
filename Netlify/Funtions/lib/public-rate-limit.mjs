import {consumeRateBucket} from './rate-bucket.mjs';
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
 try{await consumeRateBucket(getDb(),{collection:'limitesPublicosV1032',key,capacity,now});}catch(error){if(error?.status===429)throw error;throw unavailable();}
}
export async function boundedPublicText(req,maxBytes){
 const length=req.headers?.get('content-length');
 if(length&&/^\d+$/.test(length)&&Number(length)>maxBytes)throw new PlatformError(413,'Solicitação muito grande.');
 if(!req.body?.getReader){const text=await req.text();if(Buffer.byteLength(text,'utf8')>maxBytes)throw new PlatformError(413,'Solicitação muito grande.');return text;}
 const reader=req.body.getReader(),chunks=[];let size=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>maxBytes){await reader.cancel();throw new PlatformError(413,'Solicitação muito grande.');}chunks.push(Buffer.from(value));}}finally{reader.releaseLock();}
 return Buffer.concat(chunks).toString('utf8');
}
