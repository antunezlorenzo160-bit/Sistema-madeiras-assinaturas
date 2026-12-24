import {authenticatedRateLimit} from './lib/authenticated-rate-limit.mjs';
import {getApp} from 'firebase-admin/app';
import {authenticate,failure,json,PlatformError} from './lib/platform-auth.mjs';
import {requireEmployeeRules} from './lib/employee-rules.mjs';
import {reconcileOfflinePiecesV1024} from './lib/offline-stock-reconciliation.mjs';
async function deployedRules(){const token=await getApp().options.credential.getAccessToken();await requireEmployeeRules({accessToken:token.access_token});}
export function makeOfflineStockHandlerV1025({auth=authenticate,verifyRules=deployedRules,reconcile=reconcileOfflinePiecesV1024}={}){
 return async req=>{
  if(req.method!=='POST')return json(405,{error:'Método não permitido.'});
  try{
   const raw=await req.text();if(raw.length>40000)throw new PlatformError(413,'Carregamento muito grande para uma operação.');
   let input;try{input=JSON.parse(raw);}catch{throw new PlatformError(400,'Operação inválida.');}
   if(input?.action!=='reconcile')throw new PlatformError(400,'Ação inválida.');
   const identity=await auth(req,false,{requireMembership:false});
   // Do not activate protected stock writes before their matching rules are deployed.
   await verifyRules();
   await authenticatedRateLimit(identity,'offline.reconcile');
   const result=await reconcile(identity.db,identity,input);
   return json(200,{...result,empresaId:result.companyId});
  }catch(error){return failure(error);}
 };
}
export default makeOfflineStockHandlerV1025();
