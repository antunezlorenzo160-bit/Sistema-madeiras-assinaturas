import {businessRateIdentity,businessRateLimit} from './lib/business-rate-limit.mjs';
import {authenticate,failure,json,PlatformError} from './lib/platform-auth.mjs';
import {FINANCE_PREVIEW} from './lib/finance-context.mjs';
import {readCustomerHistoryV938,linkCustomerHistoryV938} from './lib/customer-history.mjs';
export default async function handler(req){
 if(!FINANCE_PREVIEW)return json(404,{error:'Consulta disponível na prévia de testes.'});
 if(req.method!=='POST')return json(405,{error:'Método não permitido.'});
 try{
  const raw=await req.text();if(raw.length>20000)throw new PlatformError(413,'Consulta muito grande.');
  let input;try{input=JSON.parse(raw);}catch{throw new PlatformError(400,'Consulta inválida.');}
  if(!input||typeof input!=='object'||Array.isArray(input))throw new PlatformError(400,'Consulta inválida.');
  const identity=await businessRateIdentity(await authenticate(req,false,{requireMembership:false}),'company-customer-history',req,input);
  return json(200,await (input.action==='link'?linkCustomerHistoryV938:readCustomerHistoryV938)(identity.db,identity,input));
 }catch(error){return failure(error);}
}
