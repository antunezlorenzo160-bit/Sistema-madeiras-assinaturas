// OFFLINE_SYNC_BATCHES_V794
function isClosedStockRefusalV1050(op,error){return op?.nome==='__stock_reconciliation_v1025'&&op.modo==='reconcile-stock-v1025'&&!op.serverReceiptV1025&&error?.status===409&&String(error.message||'').startsWith('Saldo de m³ fechado insuficiente');}
function offlineErrorTextV1050(error){return error?.name==='TimeoutError'||error?.code===23||error?.code==='23'?'Tempo esgotado ao aguardar a confirmação do envio. As pendências foram preservadas.':String(error?.message||error?.code||'Falha no envio.').slice(0,250);}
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
// OFFLINE_RATE_PAUSE_V1035 — persistent manual latch; expiry never schedules a resend.
const offlineRatePauseKeyV1035='offline_rate_pause_v1035';
let offlineRatePauseV1035=null,offlineRateLoadedV1035=false,offlineRatePersistenceFailedV1035=false;
function offlineRateLoadV1035(){
 if(offlineRateLoadedV1035)return offlineRatePauseV1035;
 const local=window.__v456Local;if(typeof local?.getItem!=='function')throw Error('Aguarde o armazenamento local. Pendências preservadas.');
 try{const value=JSON.parse(local.getItem(offlineRatePauseKeyV1035)||'null');if(value!==null&&(!value||typeof value.uid!=='string'||typeof value.company!=='string'||!Number.isSafeInteger(value.retryAt)||value.retryAt<0||value.manual!==true))throw Error();offlineRatePauseV1035=value;}
 catch{offlineRatePauseV1035={uid:'',company:'',retryAt:Number.MAX_SAFE_INTEGER,manual:true};}
 offlineRateLoadedV1035=true;return offlineRatePauseV1035;
}
function offlineRateErrorV1035(error){return error?.status===429||error?.code==='rate-limited'||['resource-exhausted','firestore/resource-exhausted',8].includes(error?.code);}
function offlineRateRenderControlV1035(){
 if(typeof document==='undefined'||typeof document.getElementById!=='function')return;
 let button=document.getElementById('offlineRateResumeV1035');
 if(!offlineRatePauseV1035){button?.remove();return;}
 const host=document.getElementById('syncStatus')?.parentElement;if(!host)return;
 if(!button){button=document.createElement('button');button.id='offlineRateResumeV1035';button.type='button';button.className='sync-test-btn';button.textContent='Enviar pendências';button.style.cssText='min-height:44px;padding:6px 10px;font-size:14px;max-width:100%;white-space:normal';button.onclick=async()=>{button.disabled=true;try{await window.tentarEnviarPendenciasV794();}finally{const current=document.getElementById('offlineRateResumeV1035');if(current)current.disabled=false;}};host.append(button);}
}
function offlineRateMessageV1035(){
 if(offlineRatePersistenceFailedV1035)return 'Não foi possível gravar a pausa neste aparelho. Preserve os dados e não repita o envio até conferir o armazenamento.';
 if(offlineRatePauseV1035&&!offlineRatePauseV1035.uid)return 'A pausa de envio precisa de conferência. Preserve os dados deste aparelho.';
 const seconds=Math.max(0,Math.ceil(((offlineRatePauseV1035?.retryAt||0)-Date.now())/1000));
 return (seconds?'Limite de envio: aguarde '+seconds+' segundos. ':'Envio pausado por limite de acesso. ')+'Depois, use Enviar pendências. Os dados foram preservados.';
}
async function offlineRateRecordV1035(identity,error){
 const delay=Number(error?.retryAfter),seconds=Number.isFinite(delay)&&delay>0?Math.min(86400,Math.ceil(delay)):60;
 const previous=offlineRateLoadV1035();
 offlineRatePauseV1035={uid:identity.uid,company:identity.company,retryAt:Math.max(previous?.retryAt||0,Date.now()+seconds*1000),manual:true};
 cancelarSyncLancamentoV902();offlineRateRenderControlV1035();
 try{window.__v456Local.setItem(offlineRatePauseKeyV1035,JSON.stringify(offlineRatePauseV1035));await window.__v456Local.flush?.();offlineRatePersistenceFailedV1035=false;}catch(error){offlineRatePersistenceFailedV1035=true;throw error;}
}
async function offlineRateResumeV1035(){
 const pause=offlineRateLoadV1035();if(!pause)return;
 const identity=offlineSessionIdentityV1028();
 if(identity.uid!==pause.uid||identity.company!==pause.company)throw Error('A pausa de envio pertence à conta e empresa originais. Pendências preservadas.');
 if(Date.now()<pause.retryAt)throw Object.assign(Error(offlineRateMessageV1035()),{code:'rate-limited',status:429,localRateWait:true,retryAfter:Math.ceil((pause.retryAt-Date.now())/1000)});
 if(!conexaoOnline())throw Error('Conecte-se para validar o envio. Pendências preservadas.');
 if(typeof parent.__smAuthenticatedFetch!=='function')throw Error('Atualize a interface para retomar o envio. Pendências preservadas.');
 const token=await authV456.currentUser.getIdToken(true);
 const response=await parent.__smAuthenticatedFetch('/.netlify/functions/company-session',{headers:{Authorization:'Bearer '+token},cache:'no-store',signal:AbortSignal.timeout(15000)},{family:'bootstrap',expectedUid:identity.uid}),data=await response.json();
 const current=offlineSessionIdentityV1028();
 if(response.status===401&&data.sessionRequired===true)window.__smPauseOfflineSessionV1028(identity);
 if(response.status===429)throw Object.assign(Error('Aguarde antes de validar o envio.'),{status:429,retryAfter:Number(response.headers?.get('retry-after'))||60});
 if(!response.ok||data.uid!==identity.uid||data.empresaId!==identity.company||data.member?.ativo!==true||data.capabilities?.write!==true||current.uid!==identity.uid||current.company!==identity.company)throw Error('A conta não confirmou a retomada com escrita. Pendências preservadas.');
 try{window.__v456Local.setItem(offlineRatePauseKeyV1035,'null');await window.__v456Local.flush?.();offlineRatePauseV1035=null;offlineRatePersistenceFailedV1035=false;offlineRateRenderControlV1035();}
 catch(error){window.__v456Local.setItem(offlineRatePauseKeyV1035,JSON.stringify(pause));throw error;}
}
const offlineSyncProgressV794={active:false,startedAt:0,lastConfirmedAt:0,confirmed:0,lastBatchSize:0,lastError:'',lastErrorMessage:'',blockedReason:'',failedOperation:null};
// LAUNCH_SYNC_IDLE_V902 — only network dispatch waits; local rows and queue are already saved.
let launchSyncTimerV902=null,launchSyncFirstV902=null;
function cancelarSyncLancamentoV902(){
 if(launchSyncTimerV902!==null)clearTimeout(launchSyncTimerV902);
 launchSyncTimerV902=null;launchSyncFirstV902=null;
}
function agendarSyncLancamentoV902(){
 try{if(offlineRateLoadV1035()){offlineRateRenderControlV1035();cancelarSyncLancamentoV902();atualizarStatusSync('aguarda',offlineRateMessageV1035());return;}}catch(error){atualizarStatusSync('aguarda',error.message);return;}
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
 let sendingIdentity;try{sendingIdentity=offlineSessionIdentityV1028();offlineSessionAssertV1028(sendingIdentity);if(offlineRateLoadV1035()){offlineRateRenderControlV1035();atualizarStatusSync('aguarda',offlineRateMessageV1035());return;}}catch(error){atualizarStatusSync('aguarda',error.message);return;}
 // Defer the task so the single-flight promise is installed before any callback.
 offlineSyncPromiseV396=Promise.resolve().then(async()=>{
  Object.assign(offlineSyncProgressV794,{active:true,startedAt:Date.now(),confirmed:0,lastBatchSize:0,lastError:'',lastErrorMessage:'',blockedReason:'',failedOperation:null});
  await window.__v456Local.flush?.();
  while(conexaoOnline()&&!lotePacotesEmCurso&&acessoPlanoAtual().write){
   const snapshot=offlineOps();if(!snapshot.length)break;
   let progressed=false;
   for(const group of offlineSyncBatchesV794(snapshot,COL.orcamento)){
    if(automatic&&launchSyncFirstV902!==null)return; // New typing: yield between confirmed batches.
    if(!conexaoOnline()||lotePacotesEmCurso||!acessoPlanoAtual().write)return;
    const operations=group.operations;let currentOperation=operations[0],dispatchStageV1051='permissões';
    try{
     offlineSessionAssertV1028(sendingIdentity);
     for(const op of operations){currentOperation=op;const allowed=['reconcile-stock-v1025','refresh-stock-v1025'].includes(op.modo)?parent.__smEmployeeCan('loads',true)&&parent.__smEmployeeCan('stock',true):parent.__smEmployeeCollectionCan(op.nome,true);if(!allowed){const error=Error('Sem permissão de envio nesta coleção.');error.code='permission-denied';throw error;}}
     if(group.reconciliation&&currentOperation.closedStockRefusalV1050)continue; // Known server refusal: preserve intent, never automatically resend it.
     if(!group.reconciliation){
      if(typeof parent.__smOfflineDispatchPermit!=='function')throw Error('Atualize a interface para liberar o envio. Pendências preservadas.');
      dispatchStageV1051='autorização da fila';
      await parent.__smOfflineDispatchPermit({companyId:sendingIdentity.company,kind:group.budget?'budget':'batch',count:operations.length,collections:[...new Set(operations.map(op=>op.nome))]},sendingIdentity.uid);
      offlineSessionAssertV1028(sendingIdentity);
      if(!acessoPlanoAtual().write)throw Error('A conta perdeu a permissão de escrita. Pendências preservadas.');
     }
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
      dispatchStageV1051='gravação dos dados';await batch.commit();
     }
     if(!conexaoOnline())return;
    }catch(error){
     if(isClosedStockRefusalV1050(currentOperation,error)&&typeof window.__smMarkStockRefusedV1050==='function'){
      try{offlineSessionAssertV1028(sendingIdentity);await window.__smMarkStockRefusedV1050(currentOperation,error);progressed=true;continue;}catch(storageError){error=storageError;}
     }
     if(offlineRateErrorV1035(error)){try{await offlineRateRecordV1035(sendingIdentity,error);}catch(storageError){atualizarStatusSync('erro','Não foi possível confirmar a pausa no aparelho. Preserve os dados e não repita o envio.');}}
     try{offlineSessionAssertV1028(sendingIdentity);}catch{}
     await offlineSessionCheckDenialV1030(sendingIdentity,error);
     if(error.sessionRequired===true||['auth/user-token-expired','auth/user-disabled','auth/id-token-revoked'].includes(error.code))window.__smPauseOfflineSessionV1028(sendingIdentity);
     if(offlineSessionPauseV1028)await window.__v456Local.flush?.();
     const code=String(error?.code||error?.name||'falha no envio').slice(0,80);
     erroEnvioOfflineV792={key:currentOperation.chave,revision:String(currentOperation.revisao||currentOperation.criadoEm||0),code};
     offlineSyncProgressV794.lastError=code;offlineSyncProgressV794.lastErrorMessage=offlineErrorTextV1050(error);
     offlineSyncProgressV794.failedOperation={collection:currentOperation.nome,id:currentOperation.id,mode:currentOperation.modo,fieldNames:Object.keys(currentOperation.obj||{}),errorCode:code,diagnostic:error.requestDiagnosticV1051||{kind:'fila',stage:dispatchStageV1051},message:offlineErrorTextV1050(error)};
     if(operations.some(op=>op.nome===COL.madeiras))erroCadastroSyncV457=code;
     atualizarStatusSync('erro','Envio não confirmado: '+offlineSyncProgressV794.lastErrorMessage+' • pendências preservadas');
     return; // No automatic retry or destructive queue clearing after a rejected batch.
    }
    try{offlineSessionAssertV1028(sendingIdentity);}catch(error){await window.__v456Local.flush?.();atualizarStatusSync('aguarda',error.message);return;}
    const remaining=acknowledgeOfflineBatchV794(offlineOps(),operations);
    salvarOfflineOps(remaining);await window.__v456Local.flush?.();
    if(group.reconciliation&&currentOperation.modo==='refresh-stock-v1025')window.__smStockUIV1050?.settled?.(currentOperation.obj.loadId);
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
  offlineSyncProgressV794.lastErrorMessage=offlineErrorTextV1050(error);
  marcarSyncErro(error,'Envio interrompido • preserve os dados deste aparelho');
 }).finally(()=>{
  offlineSyncProgressV794.active=false;offlineSyncPromiseV396=null;
  offlineRateRenderControlV1035();
  if(offlineRatePauseV1035)atualizarStatusSync('aguarda',offlineRateMessageV1035());
  else if(offlineSessionPauseV1028)atualizarStatusSync('aguarda','Entre novamente com a conta original e use Enviar pendências. Os dados foram preservados.');
  else if(offlineSyncProgressV794.lastError)atualizarStatusSync('erro','Envio não confirmado: '+(offlineSyncProgressV794.lastErrorMessage||offlineSyncProgressV794.lastError)+' • pendências preservadas');
  else if(offlineOps().some(op=>op.closedStockRefusalV1050))atualizarStatusSync('aguarda','Conferência recusada por saldo fechado insuficiente • preservada para revisão; nenhum reenvio automático dessa conferência');
  else if(offlineOps().length)atualizarStatusSync('aguarda','Lançamentos salvos neste aparelho • envio pendente');
  else atualizarStatusSync('ok','Envios confirmados');
 });
 return offlineSyncPromiseV396;
}
window.tentarEnviarPendenciasV794=async()=>{try{if(offlineSyncPromiseV396)await offlineSyncPromiseV396;await offlineRateResumeV1035();await offlineSessionResumeV1028();return await sincronizarOfflineOps();}catch(error){if(offlineRateErrorV1035(error)&&!error.localRateWait)try{await offlineRateRecordV1035(offlineSessionIdentityV1028(),error);}catch{}atualizarStatusSync('aguarda',error.message);}};
