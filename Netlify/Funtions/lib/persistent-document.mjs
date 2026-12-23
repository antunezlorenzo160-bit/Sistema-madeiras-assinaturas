import {createHash,randomBytes} from 'node:crypto';
import {prepareSharedDocument,authorizeSharedDocument} from './document-share.mjs';
import {PlatformError} from './platform.mjs';
export function sharedDocumentAvailableV979(saved,now=Date.now()){return !!saved&&!saved.disabled&&(saved.persistent===true?saved.expiresAt===null:Number.isFinite(saved.expiresAt)&&saved.expiresAt>now);}
export const persistentLinkRefV979=(db,token)=>db.doc('documentosCompartilhadosPrevia/'+createHash('sha256').update(token).digest('hex'));
export async function persistentDocumentV979(db,identity,input,now=Date.now()){
 if(!['reuse','update','disable'].includes(input.action)||!/^transferencia:[a-zA-Z0-9_-]{1,120}$/.test(input.sourceKey||'')||input.document?.tipo!=='resumo'||input.document?.destino!=='transferencia')throw new PlatformError(400,'Cópia de transferência inválida.');
 if(input.action!=='reuse'&&(!Number.isSafeInteger(input.revision)||input.revision<1))throw new PlatformError(400,'Confira a versão da cópia.');
 return db.runTransaction(async tx=>{
  const {empresaId}=await authorizeSharedDocument(db,identity,input.document,r=>tx.get(r));
  if(input.companyId!==empresaId)throw new PlatformError(403,'A empresa mudou.');
  const key=createHash('sha256').update(JSON.stringify([empresaId,identity.uid,input.sourceKey])).digest('hex'),index=db.doc('documentosCompartilhadosPreviaIndices/'+key),snap=await tx.get(index),saved=snap.data();
  let previous=null,ref;
  if(saved){ref=persistentLinkRefV979(db,saved.token);previous=(await tx.get(ref)).data();if(!previous||previous.empresaId!==empresaId||previous.createdBy!==identity.uid)throw new PlatformError(409,'Confira o vínculo da cópia.');}
  if(saved&&input.action==='reuse')return {empresaId,token:saved.token,revision:previous.revision,disabled:!!previous.disabled,updatedAt:previous.updatedAt,createdAt:previous.createdAt};
  if(input.action!=='reuse'&&(!previous||previous.revision!==input.revision))throw new PlatformError(409,'A cópia mudou. Reabra o compartilhamento antes de atualizar.');
  if(previous?.disabled)throw new PlatformError(409,'Este link foi desativado. Crie uma nova cópia para compartilhar novamente.');
  const document=input.action==='disable'?previous.document:(await prepareSharedDocument(db,identity,input.document,r=>tx.get(r))).document;
  const token=saved?.token||randomBytes(32).toString('base64url');ref=ref||persistentLinkRefV979(db,token);
  const next={...(previous||{}),empresaId,createdBy:identity.uid,createdAt:previous?.createdAt||now,updatedAt:now,revision:(previous?.revision||0)+1,expiresAt:null,persistent:true,disabled:input.action==='disable',...(input.action!=='disable'?{verifiedSource:true}:{}),document:input.action==='disable'?previous.document:document};
  if(previous)tx.set(ref,next);else{tx.create(ref,next);tx.create(index,{empresaId,createdBy:identity.uid,token,sourceKey:input.sourceKey});}
  tx.create(db.doc(ref.path+'/versoes/'+next.revision),{at:now,by:identity.uid,action:input.action,previous:previous||null,next});
  return {empresaId,token,revision:next.revision,disabled:next.disabled,updatedAt:now,createdAt:next.createdAt};
 });
}
