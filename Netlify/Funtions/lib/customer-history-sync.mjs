import {createHmac,timingSafeEqual} from 'node:crypto';
import {PlatformError} from './platform.mjs';
const CH_SYNC_VERSION=941;
const stamp=value=>{
 const seconds=String(value?.seconds??''),nanos=Number(value?.nanos??value?.nanoseconds??0);
 return /^\d{1,13}$/.test(seconds)&&Number.isInteger(nanos)&&nanos>=0&&nanos<1e9?{seconds,nanos}:null;
};
export function historySyncSecretV941(){
 try{const account=JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON||'{}');return account.project_id==='estoque-madeiras-cc4d7'&&account.private_key?account.private_key:null;}catch{return null;}
}
const binding=ctx=>JSON.stringify([CH_SYNC_VERSION,ctx.companyId,ctx.uid,ctx.fingerprint]);
export function signHistoryCheckpointV941(ctx,source,state,secret,now=Date.now()){
 if(!secret)return null;
 const payload=Buffer.from(JSON.stringify({v:CH_SYNC_VERSION,scope:binding(ctx),source,issuedAt:now,...state})).toString('base64url');
 return payload+'.'+createHmac('sha256',secret).update(payload).digest('base64url');
}
export function readHistoryCheckpointV941(ctx,source,token,secret,now=Date.now()){
 if(!secret)throw new PlatformError(503,'Atualização da consulta indisponível no servidor.');
 if(typeof token!=='string'||token.length>14000)throw new PlatformError(400,'Ponto de atualização inválido.');
 const [payload,mac,extra]=token.split('.'),expected=createHmac('sha256',secret).update(payload||'').digest(),supplied=Buffer.from(mac||'','base64url');
 if(extra||expected.length!==supplied.length||!timingSafeEqual(expected,supplied))throw new PlatformError(400,'Ponto de atualização inválido.');
 let result;try{result=JSON.parse(Buffer.from(payload,'base64url'));}catch{throw new PlatformError(400,'Ponto de atualização inválido.');}
 if(result.v!==CH_SYNC_VERSION||![binding(ctx),...(ctx.cacheAliases||[]).filter(a=>a.sources.includes(source)).map(a=>binding({...ctx,fingerprint:a.fingerprint}))].includes(result.scope)||result.source!==source)throw new PlatformError(403,'O ponto de atualização pertence a outra sessão ou permissão.');
 if(!Number.isSafeInteger(result.issuedAt)||result.issuedAt>now+60000||now-result.issuedAt>7*86400000)return null;
 if(result.kind==='read'&&stamp(result.readTime))return {...result,readTime:stamp(result.readTime)};
 if(result.kind==='resume'&&typeof result.resumeToken==='string'&&result.resumeToken.length>0&&result.resumeToken.length<10000&&/^[A-Za-z0-9+/=]+$/.test(result.resumeToken))return result;
 throw new PlatformError(400,'Ponto de atualização incompleto.');
}
export function historyBaselineCheckpointV941(ctx,source,readTime,secret,now=Date.now()){
 const value=stamp(readTime);return value?signHistoryCheckpointV941(ctx,source,{kind:'read',readTime:value},secret,now):null;
}
export function decodeHistoryFirestoreValueV941(value){
 if(value==null)return null;
 if(value.nullValue!==undefined&&value.nullValue!==null)return null;
 if(value.booleanValue!==undefined&&value.booleanValue!==null)return value.booleanValue;
 if(value.integerValue!==undefined&&value.integerValue!==null)return Number(value.integerValue);
 if(value.doubleValue!==undefined&&value.doubleValue!==null)return Number(value.doubleValue);
 if(value.stringValue!==undefined&&value.stringValue!==null)return value.stringValue;
 if(value.timestampValue){const t=stamp(value.timestampValue);return t?Number(t.seconds)*1000+t.nanos/1e6:Date.parse(value.timestampValue);}
 if(value.arrayValue)return (value.arrayValue.values||[]).map(decodeHistoryFirestoreValueV941);
 if(value.mapValue)return Object.fromEntries(Object.entries(value.mapValue.fields||{}).map(([key,v])=>[key,decodeHistoryFirestoreValueV941(v)]));
 if(value.referenceValue)return value.referenceValue;
 return null;
}
// The Firestore SDK exposes v1 through a lazy, non-enumerable CommonJS
// getter. Node ESM does not necessarily synthesize that named export.
export function historyFirestoreClientV942(sdk){
 const v1=sdk?.v1||sdk?.default?.v1;
 const Client=v1?.FirestoreClient||(typeof v1==='function'?v1:null);
 if(typeof Client!=='function')throw new PlatformError(503,'Não foi possível iniciar a atualização da consulta. Tente novamente.');
 return Client;
}
let clientPromise;
async function productionHistoryStreamV941(){
 if(!clientPromise)clientPromise=(async()=>{
  const sdk=await import('@google-cloud/firestore'),FirestoreClient=historyFirestoreClientV942(sdk);
  const account=JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON||'{}');
  if(account.project_id!=='estoque-madeiras-cc4d7')throw new PlatformError(503,'Projeto da consulta indisponível.');
  return new FirestoreClient({projectId:account.project_id,credentials:{client_email:account.client_email,private_key:account.private_key}});
 })().catch(error=>{clientPromise=null;throw error;});
 const client=await clientPromise;return client.listen({timeout:12000,otherArgs:{headers:{'google-cloud-resource-prefix':'projects/estoque-madeiras-cc4d7/databases/(default)','x-goog-request-params':'database=projects%2Festoque-madeiras-cc4d7%2Fdatabases%2F(default)'}}});
}
export function historyListenRequestV941(path,company,checkpoint,knownCount){
 const database='projects/estoque-madeiras-cc4d7/databases/(default)',parts=path.split('/'),collectionId=parts.pop();
 const query={parent:database+'/documents'+(parts.length?'/'+parts.join('/'):''),structuredQuery:{from:[{collectionId}]}};
 if(path==='promissoriasAssinaturaPrevia')query.structuredQuery.where={fieldFilter:{field:{fieldPath:'empresaId'},op:'EQUAL',value:{stringValue:company}}};
 const target={targetId:1,query};
 if(checkpoint.kind==='resume'){target.resumeToken=Buffer.from(checkpoint.resumeToken,'base64');target.expectedCount={value:knownCount};}
 else target.readTime=checkpoint.readTime;
 return {database,addTarget:target};
}
// A short native Firestore listen resumes the exact query and stops at a consistent
// snapshot. Native deletes/removals are included; no date field is trusted as a changelog.
export async function listenHistoryDeltaV941({path,company,checkpoint,knownCount,streamFactory=productionHistoryStreamV941,timeoutMs=13000,maxChanges=600,maxBytes=2200000}){
 if(!Number.isSafeInteger(knownCount)||knownCount<0||knownCount>1e8)throw new PlatformError(400,'Contagem local inválida.');
 const request=historyListenRequestV941(path,company,checkpoint,knownCount),prefix=request.database+'/documents/'+path+'/',stream=await streamFactory();
 return new Promise((resolve,reject)=>{
  let settled=false,current=false,lastToken=null,filterCount=null,size=0;const changes=new Map(),removed=new Set();
  const close=()=>{try{stream.cancel?.();}catch{}try{stream.destroy?.();}catch{}};
  const finish=(error,value)=>{if(settled)return;settled=true;clearTimeout(timer);close();error?reject(error):resolve(value);};
  const reset=reason=>finish(null,{resetRequired:true,reason});
  const timer=setTimeout(()=>finish(new PlatformError(503,'A atualização demorou. Os dados guardados foram preservados.')),timeoutMs);
  const idFor=name=>{if(typeof name!=='string'||!name.startsWith(prefix)||!/^[\w-]{1,180}$/.test(name.slice(prefix.length)))throw new PlatformError(403,'Documento fora da consulta autorizada.');return name.slice(prefix.length);};
  stream.on('data',message=>{
   if(settled)return;
   try{
    const change=message.documentChange;
    if(change){
     const id=idFor(change.document?.name);
     if((change.removedTargetIds||[]).includes(1)&&!(change.targetIds||[]).includes(1)){removed.add(id);changes.delete(id);}
     else if(!change.targetIds?.length||change.targetIds.includes(1)){
      const fields=change.document.fields||{},row=Object.fromEntries(Object.entries(fields).map(([key,value])=>[key,decodeHistoryFirestoreValueV941(value)]));
      changes.set(id,row);removed.delete(id);
     }
     size+=JSON.stringify(change).length;
    }
    const deletion=message.documentDelete||message.documentRemove;
    if(deletion){const id=idFor(deletion.document);removed.add(id);changes.delete(id);}
    if(changes.size+removed.size>maxChanges||size>maxBytes){reset('many-changes');return;}
    if(message.filter&&message.filter.targetId===1){if(!Number.isSafeInteger(message.filter.count)||message.filter.count<0)throw new PlatformError(503,'Contagem de atualização inválida.');filterCount=message.filter.count;}
    const target=message.targetChange;
    if(!target)return;
    if(target.targetIds?.length&&!target.targetIds.includes(1))return;
    const type=typeof target.targetChangeType==='number'?['NO_CHANGE','ADD','REMOVE','CURRENT','RESET'][target.targetChangeType]:target.targetChangeType;
    if(type==='RESET'){reset('expired');return;}
    if(type==='REMOVE'){
     if(target.cause&&[3,9,11].includes(Number(target.cause.code))){reset('expired');return;}
     throw new PlatformError(503,'O banco não confirmou a atualização da consulta.');
    }
    if(target.resumeToken?.length)lastToken=typeof target.resumeToken==='string'?Buffer.from(target.resumeToken,'base64').toString('base64'):Buffer.from(target.resumeToken).toString('base64');
    if(type==='CURRENT')current=true;
    const readTime=stamp(target.readTime);
    if(current&&readTime){
     finish(null,{rows:[...changes].map(([id,row])=>({id,row})),removedIds:[...removed],filterCount,state:lastToken?{kind:'resume',resumeToken:lastToken}:{kind:'read',readTime}});
    }
   }catch(error){finish(error);}
  });
  stream.on('error',error=>{if(settled)return;if([3,9,11].includes(Number(error.code)))reset('expired');else finish(new PlatformError(503,'Não foi possível conferir as novidades. Os dados guardados foram preservados.'));});
  stream.on('end',()=>{if(!settled)finish(new PlatformError(503,'A atualização terminou antes da confirmação do banco.'));});
  stream.on('close',()=>{if(!settled)finish(new PlatformError(503,'A conexão da atualização foi interrompida.'));});
  try{stream.write(request);}catch(error){finish(error);}
 });
}
