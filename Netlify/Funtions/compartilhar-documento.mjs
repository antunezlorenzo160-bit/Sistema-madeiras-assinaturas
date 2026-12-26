import {businessRateIdentity,businessRateLimit} from './lib/business-rate-limit.mjs';
import {publicRateLimit,boundedPublicText} from './lib/public-rate-limit.mjs';
import {persistentDocumentV979,sharedDocumentAvailableV979} from './lib/persistent-document.mjs';
import {createHash,randomBytes} from 'node:crypto';
import {prepareSharedDocument} from './lib/document-share.mjs';
import {authenticate,failure,json,PlatformError,serverDb} from './lib/platform-auth.mjs';
import {FINANCE_PREVIEW} from './lib/finance-context.mjs';

const collection='documentosCompartilhadosPrevia';
const duration=30*24*60*60*1000;
const refFor=(db,token)=>db.doc(collection+'/'+createHash('sha256').update(token).digest('hex'));

export default async function handler(req){
  if(!FINANCE_PREVIEW)return json(404,{error:'Recurso disponível na prévia.'});
  if(req.method!=='POST')return json(405,{error:'Método não permitido.'});
  try{
    await publicRateLimit(req,'ingress',serverDb,{action:'compartilhar-documento'});
    const raw=await boundedPublicText(req,150000);
    if(raw.length>150000)throw new PlatformError(413,'Este documento é grande demais para compartilhar.');
    let input;
    try{input=JSON.parse(raw);}catch{throw new PlatformError(400,'Documento inválido.');}
    if(input?.action==='view'){
      await publicRateLimit(req,'document',serverDb);
      if(typeof input.token!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(input.token))throw new PlatformError(404,'Link inválido.');
      const saved=(await refFor(serverDb(),input.token).get()).data();
      if(!sharedDocumentAvailableV979(saved))throw new PlatformError(404,'Link inválido ou expirado. Peça um novo link à empresa.');
      return json(200,{document:saved.document,updatedAt:saved.updatedAt||null,transferCopy:saved.persistent===true&&saved.document.tipo==='resumo'});
    }
    if(['reuse','update','disable'].includes(input?.action)){const identity=await businessRateIdentity(await authenticate(req,false,{requireMembership:false}),'compartilhar-documento',req,input);return json(200,await persistentDocumentV979(identity.db,identity,input));}
    if(input?.action!=='create')throw new PlatformError(400,'Documento inválido.');
    const identity=await businessRateIdentity(await authenticate(req,false,{requireMembership:false}),'compartilhar-documento',req,input);
    const {db}=identity;
    const token=randomBytes(32).toString('base64url'),expiresAt=Date.now()+duration;
    const {empresaId}=await db.runTransaction(async tx=>{
      const {empresaId,document}=await prepareSharedDocument(db,identity,input.document,r=>tx.get(r));
      tx.create(refFor(db,token),{empresaId,createdBy:identity.uid,expiresAt,document,verifiedSource:true});
      return {empresaId};
    });
    return json(200,{empresaId,token,expiresAt});
  }catch(error){return failure(error);}
}

