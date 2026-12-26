import {businessRateIdentity,businessRateLimit} from './lib/business-rate-limit.mjs';
import {authenticate,failure,json,PlatformError} from './lib/platform-auth.mjs';
import {FINANCE_PREVIEW} from './lib/finance-context.mjs';
import {customerCreditV978} from './lib/customer-credit.mjs';
export default async function handler(req){
 if(!FINANCE_PREVIEW)return json(404,{error:'Módulo disponível na prévia de testes.'});
 if(req.method!=='POST')return json(405,{error:'Método não permitido.'});
 try{const raw=await req.text();if(raw.length>8000)throw new PlatformError(413,'Solicitação muito grande.');let input;try{input=JSON.parse(raw);}catch{throw new PlatformError(400,'Pedido inválido.');}const identity=await businessRateIdentity(await authenticate(req,false,{requireMembership:false}),'company-customer-credit',req,input);return json(200,await customerCreditV978(identity.db,identity,input));}catch(error){return failure(error);}
}
