// OFFLINE_SYNC_BATCHES_V794
let offlineSyncPromiseV396=null;
const offlineSessionPauseKeyV1028='offline_session_pause_v1028';
function offlineSessionIdentityV1028(){
 const uid=typeof authV456!=='undefined'?authV456.currentUser?.uid:null,company=typeof empresaV456!=='undefined'?empresaV456:null;
 if(!uid||!company)throw Error('Entre novamente antes de enviar. Pendências preservadas.');return {uid,company};
}
let offlineSessionPauseV1028=null;
let offlineSessionPauseLoadedV1028=false;
function offlineSessionLoadV1028(){
 if(offlineSessionPauseLoadedV1028)return;
 if(!window.__v456Local)throw Error('Aguarde o armazenamento local antes de enviar. Pendências preservadas.');
 try{offlineSessionPauseV1028=JSON.parse(window.__v456Local.getItem?.(offlineSessionPauseKeyV1028)||'null');}catch{offlineSessionPauseV1028={uid:'',company:''};}
 offlineSessionPauseLoadedV1028=true;
}
window.__smPauseOfflineSessionV1028=identity=>{
 offlineSessionLoadV1028();
 offlineSessionPauseV1028=offlineSessionPauseV1028||identity;
 window.__v456Local.setItem?.(offlineSessionPauseKeyV1028,JSON.stringify(offlineSessionPauseV1028));
};
function offlineSessionAssertV1028(identity){
 offlineSessionLoadV1028();
 const current=offlineSessionIdentityV1028();
 if(current.uid!==identity.uid||current.company!==identity.company){window.__smPauseOfflineSessionV1028(identity);throw Error('A conta ou empresa mudou. Pendências preservadas, sem confirmação local.');}
 if(offlineSessionPauseV1028)throw Error('Entre novamente com a conta original e use Enviar pendências. Os dados foram preservados.');
}
async function offlineSessionResumeV1028(){
 offlineSessionLoadV1028();
 if(!offlineSessionPauseV1028)return;
 if(!conexaoOnline())throw Error('Conecte-se para validar a sessão. Pendências preservadas.');
 const identity=offlineSessionIdentityV1028();
 if(identity.uid!==offlineSessionPauseV1028.uid||identity.company!==offlineSessionPauseV1028.company)throw Error('Estas pendências aguardam a conta e empresa originais.');
 const token=await authV456.currentUser.getIdToken(true);
 const response=await (parent.__smAuthenticatedFetch||fetch)('/.netlify/functions/company-session',{headers:{Authorization:'Bearer '+token},cache:'no-store',signal:AbortSignal.timeout(15000)},{family:'bootstrap',expectedUid:identity.uid}),data=await response.json();
 const current=offlineSessionIdentityV1028();
 if(!response.ok||data.uid!==identity.uid||data.empresaId!==identity.company||current.uid!==identity.uid||current.company!==identity.company)throw Error('Não foi possível validar a conta original. Pendências preservadas.');
 window.__v456Local.setItem?.(offlineSessionPauseKeyV1028,'null');offlineSessionPauseV1028=null;
}
async function offlineSessionCheckDenialV1030(identity,error){
 if(!['permission-denied','firestore/permission-denied','unauthenticated','firestore/unauthenticated'].includes(error?.code))return;
 try{
  const current=offlineSessionIdentityV1028();if(current.uid!==identity.uid||current.company!==identity.company)return;
  const token=await authV456.currentUser.getIdToken();
  const response=await (parent.__smAuthenticatedFetch||fetch)('/.netlify/functions/company-session',{headers:{Authorization:'Bearer '+token},cache:'no-store',signal:AbortSignal.timeout(15000)},{family:'bootstrap',expectedUid:identity.uid}),data=await response.json();
  if(response.status===401&&data.sessionRequired===true)window.__smPauseOfflineSessionV1028(identity);
 }catch(cause){if(['auth/user-token-expired','auth/user-disabled','auth/id-token-revoked'].includes(cause.code))window.__smPauseOfflineSessionV1028(identity);}
}
const offlineSyncProgressV794={active:false,startedAt:0,lastConfirmedAt:0,confirmed:0,lastBatchSize:0,lastError:'',blockedReason:'',failedOperation:null};
// LAUNCH_SYNC_IDLE_V902 — only network dispatch waits; local rows and queue are already saved.
let launchSyncTimerV902=null,launchSyncFirstV902=null;
function cancelarSyncLancamentoV902(){
 if(launchSyncTimerV902!==null)clearTimeout(launchSyncTimerV902);
 launchSyncTimerV902=null;launchSyncFirstV902=null;
}
function agendarSyncLancamentoV902(){
 const now=Date.now(),first=launchSyncFirstV902===null;
 if(first)launchSyncFirstV902=now;
 if(launchSyncTimerV902!==null)clearTimeout(launchSyncTimerV902);
 const delay=Math.max(0,Math.min(1500,launchSyncFirstV902+6000-now));
 launchSyncTimerV902=setTimeout(()=>{
  launchSyncTimerV902=null;
  // An in-flight batch must finish acknowledging its own revision first.
  if(offlineSyncPromiseV396){launchSyncTimerV902=setTimeout(agendarSyncLancamentoV902,250);return;}
  launchSyncFirstV902=null;
  sincronizarOfflineOps({automatic:true}).catch(error=>marcarSyncErro(error,'Envio pendente • dados locais preservados'));
 },delay);
 if(first)atualizarStatusSync('aguarda','Lançamentos salvos neste aparelho • envio agrupado pendente');
}
if(typeof document!=='undefined')document.addEventListener('input',event=>{
 if(launchSyncFirstV902!==null&&event.target?.closest?.('#calculadora'))agendarSyncLancamentoV902();
},true);
if(typeof document!=='undefined')document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&launchSyncFirstV902!==null)sincronizarOfflineOps().catch(()=>{});
});
async function sincronizarOfflineOps({automatic=false}={}){
 if(!automatic)cancelarSyncLancamentoV902();
 if(offlineSyncPromiseV396)return offlineSyncPromiseV396;
 if(!acessoPlanoAtual().write){offlineSyncProgressV794.blockedReason='A conta está sem permissão de escrita.';atualizarStatusSync('aguarda','Envio pendente: '+offlineSyncProgressV794.blockedReason);return;}
 if(lotePacotesEmCurso){offlineSyncProgressV794.blockedReason='Há um lançamento em andamento.';return;}
 if(!conexaoOnline()){offlineSyncProgressV794.blockedReason='Sem conexão para enviar.';atualizarStatusSync('aguarda','Sem internet • dados locais preservados');return;}
 let sendingIdentity;try{sendingIdentity=offlineSessionIdentityV1028();offlineSessionAssertV1028(sendingIdentity);}catch(error){atualizarStatusSync('aguarda',error.message);return;}
 // Defer the task so the single-flight promise is installed before any callback.
 offlineSyncPromiseV396=Promise.resolve().then(async()=>{
  Object.assign(offlineSyncProgressV794,{active:true,startedAt:Date.now(),confirmed:0,lastBatchSize:0,lastError:'',blockedReason:'',failedOperation:null});
  await window.__v456Local.flush?.();
  while(conexaoOnline()&&!lotePacotesEmCurso&&acessoPlanoAtual().write){
   const snapshot=offlineOps();if(!snapshot.length)break;
   let progressed=false;
   for(const group of offlineSyncBatchesV794(snapshot,COL.orcamento)){
    if(automatic&&launchSyncFirstV902!==null)return; // New typing: yield between confirmed batches.
    if(!conexaoOnline()||lotePacotesEmCurso||!acessoPlanoAtual().write)return;
    const operations=group.operations;let currentOperation=operations[0];
    try{
     offlineSessionAssertV1028(sendingIdentity);
     for(const op of operations){currentOperation=op;const allowed=['reconcile-stock-v1025','refresh-stock-v1025'].includes(op.modo)?parent.__smEmployeeCan('loads',true)&&parent.__smEmployeeCan('stock',true):parent.__smEmployeeCollectionCan(op.nome,true);if(!allowed){const error=Error('Sem permissão de envio nesta coleção.');error.code='permission-denied';throw error;}}
     if(group.reconciliation){if(typeof window.__smSendStockReconciliationV1025!=='function')throw Error('Atualize a interface para enviar a conferência de estoque. A pendência foi preservada.');await window.__smSendStockReconciliationV1025(currentOperation);}
     else if(group.budget){await enviarOperacaoOrcamentoV705(currentOperation);}
     else{
      const batch=writeBatch(db);
      for(const op of operations){
       currentOperation=op;const reference=doc(db,op.nome,op.id);
       if(op.modo==='delete')batch.delete(reference);
       else if((op.modo==='set'||op.modo==null))batch.set(reference,op.obj||{});
       else if(op.modo==='merge')batch.set(reference,op.obj||{},{merge:true});
       else throw Error('Operação pendente com modo desconhecido.');
      }
      // The wrapper queues locally if connectivity changed; that is not an acknowledgement.
      if(!conexaoOnline())return;
      await batch.commit();
     }
     if(!conexaoOnline())return;
    }catch(error){
     try{offlineSessionAssertV1028(sendingIdentity);}catch{}
     await offlineSessionCheckDenialV1030(sendingIdentity,error);
     if(error.sessionRequired===true||['auth/user-token-expired','auth/user-disabled','auth/id-token-revoked'].includes(error.code))window.__smPauseOfflineSessionV1028(sendingIdentity);
     if(offlineSessionPauseV1028)await window.__v456Local.flush?.();
     const code=String(error?.code||error?.name||'falha no envio').slice(0,80);
     erroEnvioOfflineV792={key:currentOperation.chave,revision:String(currentOperation.revisao||currentOperation.criadoEm||0),code};
     offlineSyncProgressV794.lastError=code;
     offlineSyncProgressV794.failedOperation={collection:currentOperation.nome,id:currentOperation.id,mode:currentOperation.modo,fieldNames:Object.keys(currentOperation.obj||{}),message:String(error?.message||error).slice(0,250)};
     if(operations.some(op=>op.nome===COL.madeiras))erroCadastroSyncV457=code;
     atualizarStatusSync('erro','Envio não confirmado: '+code+' • pendências preservadas');
     return; // No automatic retry or destructive queue clearing after a rejected batch.
    }
    try{offlineSessionAssertV1028(sendingIdentity);}catch(error){await window.__v456Local.flush?.();atualizarStatusSync('aguarda',error.message);return;}
    const remaining=acknowledgeOfflineBatchV794(offlineOps(),operations);
    salvarOfflineOps(remaining);await window.__v456Local.flush?.();
    progressed=true;offlineSyncProgressV794.confirmed+=operations.length;offlineSyncProgressV794.lastConfirmedAt=Date.now();offlineSyncProgressV794.lastBatchSize=operations.length;
    if(group.budget||group.reconciliation)agendarAplicacaoV428();
    if(group.reconciliation)try{renderCarregamentosV392();atualizarFluxoCargaV388();}catch{}
    if(operations.some(op=>op.nome===COL.madeiras)&&!remaining.some(op=>op.nome===COL.madeiras)){erroCadastroSyncV457='';atualizarPendenciasCadastroV457();agendarAplicacaoV428();}
    atualizarStatusSync(remaining.length?'aguarda':'ok',remaining.length?remaining.length+' alteração(ões) pendente(s) • '+offlineSyncProgressV794.confirmed+' confirmada(s) nesta tentativa':'Envios confirmados');
    await new Promise(resolve=>setTimeout(resolve,0));
   }
   if(!progressed)break;
  }
 }).catch(error=>{
  offlineSyncProgressV794.lastError=String(error?.code||error?.name||'falha de persistência').slice(0,80);
  marcarSyncErro(error,'Envio interrompido • preserve os dados deste aparelho');
 }).finally(()=>{
  offlineSyncProgressV794.active=false;offlineSyncPromiseV396=null;
  if(offlineSessionPauseV1028)atualizarStatusSync('aguarda','Entre novamente com a conta original e use Enviar pendências. Os dados foram preservados.');
  else if(offlineSyncProgressV794.lastError)atualizarStatusSync('erro','Envio não confirmado: '+offlineSyncProgressV794.lastError+' • pendências preservadas');
  else if(offlineOps().length)atualizarStatusSync('aguarda','Lançamentos salvos neste aparelho • envio pendente');
  else atualizarStatusSync('ok','Envios confirmados');
 });
 return offlineSyncPromiseV396;
}
window.tentarEnviarPendenciasV794=async()=>{try{await offlineSessionResumeV1028();return await sincronizarOfflineOps();}catch(error){atualizarStatusSync('aguarda',error.message);}};
