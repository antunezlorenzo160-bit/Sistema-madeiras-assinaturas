// OFFLINE_SYNC_BATCHES_V794
let offlineSyncPromiseV396=null;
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
     const code=String(error?.code||error?.name||'falha no envio').slice(0,80);
     erroEnvioOfflineV792={key:currentOperation.chave,revision:String(currentOperation.revisao||currentOperation.criadoEm||0),code};
     offlineSyncProgressV794.lastError=code;
     offlineSyncProgressV794.failedOperation={collection:currentOperation.nome,id:currentOperation.id,mode:currentOperation.modo,fieldNames:Object.keys(currentOperation.obj||{}),message:String(error?.message||error).slice(0,250)};
     if(operations.some(op=>op.nome===COL.madeiras))erroCadastroSyncV457=code;
     atualizarStatusSync('erro','Envio não confirmado: '+code+' • pendências preservadas');
     return; // No automatic retry or destructive queue clearing after a rejected batch.
    }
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
  if(offlineSyncProgressV794.lastError)atualizarStatusSync('erro','Envio não confirmado: '+offlineSyncProgressV794.lastError+' • pendências preservadas');
  else if(offlineOps().length)atualizarStatusSync('aguarda','Lançamentos salvos neste aparelho • envio pendente');
  else atualizarStatusSync('ok','Envios confirmados');
 });
 return offlineSyncPromiseV396;
}
window.tentarEnviarPendenciasV794=()=>sincronizarOfflineOps();
