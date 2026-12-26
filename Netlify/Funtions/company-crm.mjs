import {businessRateIdentity,businessRateLimit} from './lib/business-rate-limit.mjs';
import {authenticate,failure,json,PlatformError} from './lib/platform-auth.mjs';
import {FINANCE_PREVIEW} from './lib/finance-context.mjs';
import {mutateCrm,readCrm,syncCrmDocument} from './lib/crm.mjs';
export default async function handler(req){
 if(!FINANCE_PREVIEW)return json(404,{error:'CRM disponível na prévia de testes.'});
 if(req.method!=='POST')return json(405,{error:'Método não permitido.'});
 try{
  const raw=await req.text();if(raw.length>24000)throw new PlatformError(413,'Operação muito grande.');let input;try{input=JSON.parse(raw);}catch{throw new PlatformError(400,'Operação inválida.');}
  const identity=await businessRateIdentity(await authenticate(req,false,{requireMembership:false}),'company-crm',req,input),options={preview:true};
  const result=input.action==='mutate'?await mutateCrm(identity.db,identity,input,options):input.action==='sync'?await syncCrmDocument(identity.db,identity,input,options):await readCrm(identity.db,identity,input,options);
  return json(200,result);
 }catch(error){return failure(error);}
}
