import {businessRateIdentity,businessRateLimit} from './lib/business-rate-limit.mjs';
import {authenticate,failure,json,PlatformError} from './lib/platform-auth.mjs';
import {FINANCE_PREVIEW} from './lib/finance-context.mjs';
import {settleProductionSurplus} from './lib/production-surplus.mjs';

export default async function handler(req){
  if(!FINANCE_PREVIEW)return json(404,{error:'Recurso disponível na prévia.'});
  if(req.method!=='POST')return json(405,{error:'Método não permitido.'});
  try{
    const identity=await businessRateIdentity(await authenticate(req,false,{requireMembership:false}),'company-production-surplus',req);
    const raw=await req.text();
    if(raw.length>40000)throw new PlatformError(413,'Registro de sobra muito grande.');
    let input;
    try{input=JSON.parse(raw);}catch{throw new PlatformError(400,'Pedido inválido.');}await businessRateLimit(identity,'company-production-surplus',req,input);
    return json(200,await settleProductionSurplus(identity.db,identity,input));
  }catch(error){return failure(error);}
}
