import {createHmac} from 'node:crypto';
import policy from '../../../config/business-rate-policy.json' with {type:'json'};
import {FINANCE_PREVIEW} from './finance-context.mjs';
import {PlatformError} from './platform.mjs';
import {consumeRateBucket,rateUnavailable} from './rate-bucket.mjs';
export const businessRateEnabled=()=>process.env.BUSINESS_RATE_LIMIT_ENABLED==='true';
const invalid=()=>new PlatformError(400,'Ação inválida para esta operação.');
export function businessRateFamily(handler,req,input,options={}){
 const route=policy.routes[handler];if(!route)throw rateUnavailable();
 if(req.method==='GET'){
  if(handler==='company-shared-trips'){const q=new URL(req.url).searchParams;return q.has('loadIds')?'trips.candidates':q.get('id')?'trips.report':'trips.read';}
  if(!route.get)throw invalid();return route.get;
 }
 if(req.method!=='POST')throw invalid();
 if(handler==='budget-schema'){
  if(typeof options.budgetReadOnly!=='boolean')throw rateUnavailable();
  return options.budgetReadOnly?'budget-schema.read':'budget-schema.prepare';
 }
 if(!input||typeof input!=='object'||Array.isArray(input))throw invalid();
 if(handler==='company-crm'&&input.action==='mutate'){
  if(!['create','edit','move','sent','start','lost','reopen','link','unlink'].includes(input.command?.type))throw invalid();
  return 'crm.mutate.'+input.command.type;
 }
 if(handler==='company-material-returns'&&input.action==='proof-link'){
  const mode=input.mode||'reuse';if(!['reuse','update','disable'].includes(mode))throw invalid();return 'returns.proof-link.'+mode;
 }
 if(handler==='company-load-sale'&&input.include===false)return 'load-sale.disable';
 if(handler==='company-shared-trips'&&input.status==='cancelled')return 'trips.cancel';
 if(handler==='company-transport'&&input.costs&&Object.values(input.costs).length===6&&Object.values(input.costs).every(n=>n===0))return 'transport.clear';
 if(handler==='platform-admin'&&input.action==='company.access'){
  if(!['suspended','active'].includes(input.accessStatus))throw invalid();return input.accessStatus==='suspended'?'admin.company.block':'admin.company.activate';
 }
 if(handler==='platform-admin'&&input.action==='subscription.save'){
  if(!['trial','active','past_due','canceled'].includes(input.status))throw invalid();return input.status==='canceled'?'admin.subscription.cancel':input.status==='past_due'?'admin.subscription.restrict':'admin.subscription.save-active';
 }
 if(route.defaultPost)return route.defaultPost;
 if(typeof input.action!=='string'||!Object.hasOwn(route.post||{},input.action))throw invalid();return route.post[input.action];
}
export async function businessRateLimit(identity,handler,req,input,options={}){
 if(!businessRateEnabled())return;
 const secret=process.env.BUSINESS_RATE_LIMIT_SECRET;
 if(typeof secret!=='string'||secret.length<32||typeof identity?.uid!=='string'||!identity.uid.trim()||identity.uid.length>128||!identity.db)throw rateUnavailable();
 const family=businessRateFamily(handler,req,input,options),capacity=policy.limits[family];
 if(!Number.isSafeInteger(capacity)||capacity<1)throw rateUnavailable();
 const key=createHmac('sha256',secret).update(JSON.stringify([policy.version,FINANCE_PREVIEW?'preview':'production',identity.uid,family])).digest('hex');
 await consumeRateBucket(identity.db,{collection:'limitesAutenticadosV1034',key,capacity,now:options.now??Date.now()});
}
// GET requests are checked at authentication; pre-parsed POSTs supply their existing input.
// Other POST handlers call businessRateLimit after parsing, without consuming the body twice.
export async function businessRateIdentity(identity,handler,req,input){
 if(req.method==='GET'||input!==undefined)await businessRateLimit(identity,handler,req,input);
 return identity;
}
