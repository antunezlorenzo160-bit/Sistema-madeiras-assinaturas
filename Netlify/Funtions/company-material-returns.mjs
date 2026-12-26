import {businessRateIdentity,businessRateLimit} from './lib/business-rate-limit.mjs';
import {returnProofV980} from './lib/return-proof.mjs';
import {authenticate,failure,json,PlatformError} from './lib/platform-auth.mjs';
import {FINANCE_PREVIEW} from './lib/finance-context.mjs';
import {readReturnDocumentSummaryV991,listReturnOriginsV970,readReturnSourceV970,confirmReturnV970,listReturnsV970,readReturnReceiptV970} from './lib/material-returns.mjs';
export default async function handler(req){
 if(!FINANCE_PREVIEW)return json(404,{error:'Módulo disponível na prévia de testes.'});
 if(req.method!=='POST')return json(405,{error:'Método não permitido.'});
 try{
  const raw=await req.text();if(raw.length>32000)throw new PlatformError(413,'Devolução muito grande.');
  let input;try{input=JSON.parse(raw);}catch{throw new PlatformError(400,'Pedido inválido.');}
  const identity=await businessRateIdentity(await authenticate(req,false,{requireMembership:false}),'company-material-returns',req,input),actions={'document-returns':readReturnDocumentSummaryV991,settlement:returnProofV980,'proof-link':returnProofV980,origins:listReturnOriginsV970,source:readReturnSourceV970,confirm:confirmReturnV970,list:listReturnsV970,receipt:readReturnReceiptV970};
  if(!Object.hasOwn(actions,input?.action))throw new PlatformError(400,'Ação inválida.');
  return json(200,await actions[input.action](identity.db,identity,input));
 }catch(error){return failure(error);}
}
