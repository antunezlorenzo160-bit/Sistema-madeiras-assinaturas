// LOCAL_PENDING_EXPORT_V1055 — no app bootstrap, persistence, authentication or network calls.
export const LOCAL_DB_V1055='sm-offline-records-v779';
export const EXPORT_KEYS_V1055=Object.freeze(['sm_offline_ops_v1','carregamentos_lancamentos_v1']);
export const validExportScopeV1055=scope=>typeof scope==='string'&&/^sm_v462_principal:[^:\s/]+:(?:employee:[^:\s/]+:)?$/.test(scope);
const errorText=error=>'Leitura indisponível ('+(['AbortError','InvalidStateError','NotFoundError','VersionError','SecurityError','UnknownError','TimeoutError','Error'].includes(error?.name)?error.name:'Error')+'). Nenhum dado foi alterado.';
async function readExistingDatabase(factory,task){
 if(typeof factory?.databases!=='function')return {status:'unavailable',reason:'Não foi possível verificar a existência do banco sem abri-lo. Nenhuma abertura tentada.'};
 let entries;try{entries=await factory.databases();}catch(error){return {status:'unavailable',reason:errorText(error)};}
 const found=entries.find(row=>row.name===LOCAL_DB_V1055);if(!found)return {status:'missing',reason:'Banco não encontrado neste navegador. Isso não informa o estado de outro ambiente.'};
 if(found.version!==1)return {status:'unavailable',reason:'Versão local diferente da esperada. Nenhuma abertura ou migração tentada.'};
 let db;
 try{
  db=await new Promise((resolve,reject)=>{let done=false,request;const fail=error=>{if(done)return;done=true;clearTimeout(timer);reject(error);};const timer=setTimeout(()=>fail(Error('Tempo de leitura esgotado.')),8000);
   try{request=factory.open(LOCAL_DB_V1055);}catch(error){fail(error);return;}
   request.onupgradeneeded=()=>{request.transaction?.abort();fail(Error('O banco mudou durante a leitura. A criação/atualização foi recusada.'));};
   request.onerror=()=>fail(request.error||Error('Não foi possível abrir para leitura.'));
   request.onblocked=()=>fail(Error('Leitura bloqueada por outra aba. Nenhuma aba foi fechada.'));
   request.onsuccess=()=>{if(done){request.result.close();return;}done=true;clearTimeout(timer);resolve(request.result);};
  });
  if(db.version!==1||!db.objectStoreNames.contains('scopes'))throw Error('Estrutura local inesperada. Nenhuma alteração realizada.');
  db.onversionchange=()=>db.close();return {status:'read',value:await task(db)};
 }catch(error){return {status:'unavailable',reason:errorText(error)};}finally{db?.close();}
}
function readTransaction(db,task){return new Promise((resolve,reject)=>{const tx=db.transaction('scopes','readonly');let result,failure;const timer=setTimeout(()=>{failure=Error('Tempo da consulta local esgotado.');try{tx.abort();}catch{reject(failure);}},8000);tx.oncomplete=()=>{clearTimeout(timer);resolve(result);};tx.onabort=()=>{clearTimeout(timer);reject(failure||tx.error||Error('Leitura interrompida.'));};tx.onerror=()=>{};try{task(tx.objectStore('scopes'),value=>{result=value;});}catch(error){failure=error;try{tx.abort();}catch{clearTimeout(timer);reject(error);}}});}
export async function listLocalExportScopesV1055(factory){return readExistingDatabase(factory,db=>readTransaction(db,(store,set)=>{const scopes=new Set();const request=store.openKeyCursor();request.onsuccess=()=>{const cursor=request.result;if(!cursor){set([...scopes].sort());return;}if(Array.isArray(cursor.key)&&validExportScopeV1055(cursor.key[0]))scopes.add(cursor.key[0]);cursor.continue();};}));}
export async function readLocalExportDiskV1055(factory,scope){
 if(!validExportScopeV1055(scope))throw Error('Selecione uma sessão local válida.');
 return readExistingDatabase(factory,db=>readTransaction(db,(store,set)=>{const values={};let left=EXPORT_KEYS_V1055.length;for(const key of EXPORT_KEYS_V1055){const request=store.get([scope,key]);request.onsuccess=()=>{const row=request.result;if(row===undefined)values[key]=null;else if(typeof row?.value==='string')values[key]=row.value;else values[key]={invalid:true};if(!--left)set(values);};}}));
}
export function readLocalExportMemoryV1055(context,scope){
 if(!context)return {status:'unavailable',reason:'Sem acesso à memória de uma aba principal. A memória de abas perdidas não pode ser recuperada por esta página.'};
 if(context.prefix!==scope)return {status:'unavailable',reason:'A memória acessível pertence a outra sessão local; não foi lida.'};
 try{return {status:'read',value:Object.fromEntries(EXPORT_KEYS_V1055.map(key=>[key,context.getItem(key)]))};}catch(error){return {status:'unavailable',reason:errorText(error)};}
}
function parseArray(value){if(value===null)return {status:'missing',entries:null};if(typeof value!=='string')return {status:'invalid',entries:null};try{const entries=JSON.parse(value);if(!Array.isArray(entries))throw Error();return {status:'present',entries};}catch{return {status:'invalid',entries:null};}}
function safeCopy(value,path,redactions){
 const secret=/password|passwd|senha|token|secret|credential|credencial|authorization|cookie|api.?key|private.?key|service.?account/i;
 if(Array.isArray(value))return value.map((v,i)=>safeCopy(v,path+'['+i+']',redactions));
 if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([key,v])=>{const next=path+'.'+key;if(secret.test(key)||['__proto__','constructor','prototype'].includes(key)){redactions.push(next);return [key,'[omitido]'];}return [key,safeCopy(v,next,redactions)];}));
 if(typeof value==='string'){
  if(/Bearer\s+\S+|-----BEGIN .*PRIVATE KEY-----|^[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}$/.test(value)){redactions.push(path);return '[omitido]';}
  if(/^[\s]*[\[{]/.test(value)){try{const parsed=JSON.parse(value),before=redactions.length,clean=safeCopy(parsed,path+'(JSON)',redactions);return redactions.length===before?value:JSON.stringify(clean);}catch{}}
 }
 return value;
}
function operationSummary(op){return {nome:op?.nome??null,id:op?.id??null,modo:op?.modo??null,revisao:op?.revisao??null,chave:op?.chave??null,operationId:op?.obj?.operationId??null,loadId:op?.obj?.loadId??null,hasServerReceipt:!!op?.serverReceiptV1025,closedStockRefusal:!!op?.closedStockRefusalV1050};}
export function makeLocalExportReportV1055({scope,memory,disk,appTitle=null,now=()=>new Date().toISOString()}){
 if(!validExportScopeV1055(scope))throw Error('Sessão local inválida.');const redactions=[];
 const source=(data,label)=>{if(data.status!=='read')return {status:data.status,reason:data.reason||'Leitura indisponível',queue:null,loads:null};const q=parseArray(data.value?.[EXPORT_KEYS_V1055[0]]),l=parseArray(data.value?.[EXPORT_KEYS_V1055[1]]);return {status:'read',queue:{status:q.status,count:q.entries?.length??null,operations:q.entries===null?null:safeCopy(q.entries.map(operationSummary),label+'.operations',redactions),entries:q.entries===null?null:safeCopy(q.entries,label+'.queue',redactions)},loads:{status:l.status,count:l.entries?.length??null,entries:l.entries===null?null:safeCopy(l.entries,label+'.loads',redactions)}};};
 const m=source(memory,'memory'),d=source(disk,'indexedDB');
 const comparisons=EXPORT_KEYS_V1055.map(key=>({key,bytesEqual:memory.status==='read'&&disk.status==='read'&&typeof memory.value?.[key]==='string'&&typeof disk.value?.[key]==='string'?memory.value[key]===disk.value[key]:null}));
 const reconciliation=label=>{const data=label==='memory'?m:d;return data.queue?.operations===null||!data.queue?{status:'unknown',operations:null}:{status:'inspected',operations:data.queue.operations.filter(op=>op.nome==='__stock_reconciliation_v1025')};};
 return {format:'sm-local-pending-readonly-v1055',exportedAt:now(),context:'Somente o navegador e a sessão local selecionados neste instante.',appTitle,scope,memory:m,indexedDB:d,reconciliation:{memory:reconciliation('memory'),indexedDB:reconciliation('indexedDB')},comparison:comparisons,redactions,limitations:['Não consulta servidor e não confirma baixa remota.','Não recupera memória de abas ou ambientes perdidos.','Campos sensíveis são omitidos; o arquivo não é um importador nem autoriza reenvio ou recarregamento.','Sem gravar, reenviar, apagar, autenticar ou carregar o sistema principal.']};
}
