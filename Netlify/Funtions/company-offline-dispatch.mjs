import {authenticate,failure,json,PlatformError} from './lib/platform-auth.mjs';
import {authenticatedRateLimit} from './lib/authenticated-rate-limit.mjs';
import {companySession} from './lib/company-session.mjs';
import {employeeCollectionCan} from '../../public/employee-permissions.mjs';
const collections=new Set(['sm2_clientes','sm2_madeiras','sm2_estoque1','sm2_estoque2','sm2_movimentos','sm2_carregamentos','sm2_orcamento_itens','sm2_orcamentos_guardados','sm2_servicos','sm2_resumos_calculadora','sm2_sync_status','sm2_empresas_perfis_dev']);
export default async function handler(req){
 if(req.method!=='POST')return json(405,{error:'Método não permitido.'});
 try{
  const identity=await authenticate(req,false,{requireMembership:false}),raw=await req.text();
  if(raw.length>3000)throw new PlatformError(413,'Lote muito grande.');
  let input;try{input=JSON.parse(raw);}catch{throw new PlatformError(400,'Lote inválido.');}
  if(!input||!['batch','budget'].includes(input.kind)||!Number.isSafeInteger(input.count)||input.count<1||input.count>100||!Array.isArray(input.collections)||!input.collections.length||input.collections.length>12||input.collections.length>input.count||new Set(input.collections).size!==input.collections.length||input.collections.some(name=>!collections.has(name))||input.kind==='budget'&&(input.count!==1||input.collections.length!==1||input.collections[0]!=='sm2_orcamento_itens'))throw new PlatformError(400,'Lote inválido.');
  const session=await companySession(identity.db,identity);
  if(input.companyId!==session.empresaId||!session.capabilities.write||!input.collections.every(name=>employeeCollectionCan(session.member,name,true)))throw new PlatformError(403,'Sem permissão de envio para este lote. Pendências preservadas.');
  await authenticatedRateLimit(identity,'offline.dispatch');
  // This is admission for the official sender, not a bearer permit or an Admin SDK business write.
  return json(200,{allowed:true,uid:identity.uid,empresaId:session.empresaId});
 }catch(error){return failure(error);}
}
