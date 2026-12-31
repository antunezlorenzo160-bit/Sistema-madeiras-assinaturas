// OFFLINE_STOCK_QUEUE_V1025 — a durable intent, never an absolute stock balance.
const stockConferenceBusyV1025=new Set(),stockConferenceResultsV1025=new Map();
function localSummarySignatureV1025(row){const canonical=value=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(key=>[key,canonical(value[key])])):value;return JSON.stringify(canonical(row));}
function pendingStockConferencesV1025(){return offlineOps().filter(op=>['reconcile-stock-v1025','refresh-stock-v1025'].includes(op.modo)&&op.nome==='__stock_reconciliation_v1025');}
function pendingStockGroupV1025(gid){return pendingStockConferencesV1025().find(op=>op.obj?.companyId===empresaV456&&op.obj.loadId===String(gid));}
function supportsStockConferenceV1025(items){
 return Array.isArray(items)&&items.length>0&&items.length<=20&&new Set(items.map(row=>String(row.estoqueOrigem||'').startsWith('fechado')?closedStockOriginV1046(row.estoqueOrigem)?.stock:row.estoqueOrigem||'estoque1')).size===1&&items.every(row=>{
  const q=row.quantidade,v=Number(row.espessura)/100*Number(row.largura)/100*Number(row.comprimento)*q;
  return row.cargaStatus==='aguardando_conferencia'&&typeof row.id==='string'&&/^[-\w]{1,120}$/.test(row.id)&&typeof row.grupoCargaId==='string'&&/^[-\w]{1,120}$/.test(row.grupoCargaId)&&(row.tipoMedida||row.tipoCadastro||'m3')==='m3'&&!row.lastroM3V825&&!row.vendaFechadaM3&&!row.returnClosedVolumeV973&&(['estoque1','estoque2'].includes(row.estoqueOrigem||'estoque1')||/^fechado(Verde)?[12]$/.test(row.estoqueOrigem||''))&&typeof row.madeiraId==='string'&&/^[-\w]{1,120}$/.test(row.madeiraId)&&Number.isSafeInteger(q)&&q>0&&q<=1000000&&['largura','espessura','comprimento','volume'].every(key=>typeof row[key]==='number'&&Number.isFinite(row[key])&&row[key]>0)&&Math.abs(v-row.volume)<=Math.max(1e-9,v*1e-8);
 });
}
function stockClosedShortageV1050(items){
 const closed=items.filter(row=>!!closedStockOriginV1046(row.estoqueOrigem));if(!closed.length)return null;
 return linearConferenceV744(closed,fonteFisicaCargaV388,(stock,row)=>stock.stockReconciliationProtectedV1025===true&&closedStockMatchesV1046(stock,row),ehMadeiraVerde)[0]||null;
}
function stockQueueOutcomeV1050(gid,op){
 const pending=pendingStockGroupV1025(gid),progress=typeof offlineSyncProgressV794!=='undefined'?offlineSyncProgressV794:null;
 if(pending?.closedStockRefusalV1050)return {phase:'refused',message:'Baixa recusada: '+pending.closedStockRefusalV1050.message+' A conferência continua preservada para revisão; nenhuma baixa foi registrada.',details:'HTTP: 409\nOperação: '+pending.id};
 if(!pending){const result=stockConferenceResultsV1025.get(String(gid));return {phase:'success',message:'Carregamento confirmado no servidor.'+(result?.adjustedPieces?' Ajuste automático de '+result.adjustedPieces+' peça(s).':'')};}
 const count=offlineOps().length,failed=progress?.failedOperation;
 let reason=progress?.blockedReason||'';
 if(typeof offlineRatePauseV1035!=='undefined'&&offlineRatePauseV1035)reason=offlineRateMessageV1035();
 if(typeof offlineSessionPauseV1028!=='undefined'&&offlineSessionPauseV1028)reason='Entre novamente com a conta original para enviar as pendências.';
 if(failed)reason=(failed.id===op?.id?'Esta conferência não foi concluída. ':'Uma pendência anterior impediu o envio desta conferência. ')+(failed.message||progress.lastError);
 if(!conexaoOnline())reason='Sem conexão para enviar. A conferência permanece neste aparelho.';
 const receipt=!!pending.serverReceiptV1025;
 return {phase:'blocked',message:(receipt?'Baixa confirmada no servidor; atualização local ainda pendente. ':'Conferência salva neste aparelho; nenhuma baixa desta operação foi confirmada. ')+(reason||'O envio ainda não terminou. ')+ ' '+count+' pendência(s) preservada(s). Não repita a baixa.',details:failed?'Coleção: '+failed.collection+'\nOperação: '+failed.mode+'\nCódigo: '+(failed.errorCode||progress?.lastError||'não informado')+'\nEtapa: '+(failed.diagnostic?.stage||'não informada')+(failed.diagnostic?.httpStatus?'\nHTTP: '+failed.diagnostic.httpStatus:'')+(failed.diagnostic?.requestId?'\nRequisição: '+failed.diagnostic.requestId:''):''};
}
async function queuePhysicalStockConferenceV1025(gid,items){
 const company=empresaV456,key=String(gid),ui=window.__smStockUIV1050;
 if(stockConferenceBusyV1025.has(key)){ui.show(key,'Esta conferência já está em andamento. Aguarde a confirmação aberta ou o envio; as pendências foram preservadas.','info');return;}
 stockConferenceBusyV1025.add(key);
 try{
  employeeRequireLoadAdmin();exigirEscritaPlano();
  if(window.__smLoadRecoveryNeedsReload||window.__smLoadDeductionJournal.busy||lotePacotesEmCurso)throw Error('Aguarde a gravação em andamento.');
  if(!conexaoOnline()&&window.__v456Local.durable!==true)throw Error('O aparelho não confirmou o armazenamento offline. Preserve os dados e conecte à internet.');
  let op=pendingStockGroupV1025(key);
  if(op?.closedStockRefusalV1050){const outcome=stockQueueOutcomeV1050(key,op);ui.show(key,outcome.message,outcome.phase,outcome.details);return;}
  if(!op){
   if(!supportsStockConferenceV1025(items))throw Error('Esta modalidade ainda usa a conferência existente.');
   if(items.some(row=>row.cargaBaixadaEm||row.stockReconciliationProtectedV1025))throw Error('O carregamento já possui baixa. Atualize a tela.');
   const itemIds=new Set(items.map(row=>String(row.id)));
   if(offlineOps().some(old=>old.nome===COL.cargas&&old.modo==='delete'&&itemIds.has(String(old.id))))throw Error('Há uma exclusão pendente desta carga. Preserve os dados e confira antes de registrar a baixa.');
   if(offlineOps().some(old=>!['reconcile-stock-v1025','refresh-stock-v1025'].includes(old.modo)&&old.obj?.grupoCargaId===key&&(old.obj.cargaBaixadaEm||old.obj.tipo==='saida')))throw Error('Há uma baixa antiga pendente desta carga. Preserve-a para conferência; não registre outra.');
   const shortage=stockClosedShortageV1050(items);
   if(shortage){const fmt=n=>Number(n).toLocaleString('pt-BR',{minimumFractionDigits:4,maximumFractionDigits:9});throw Error('Saldo de m³ fechado insuficiente no saldo exibido: '+fmt(shortage.disponivel)+' m³ disponíveis para '+fmt(shortage.solicitado)+' m³ solicitados. Nenhuma baixa enviada. Sincronize e confira o estoque antes de continuar.');}
   const hasClosed=items.some(row=>/^fechado(Verde)?[12]$/.test(row.estoqueOrigem||''));
   ui.show(key,'Confira a confirmação aberta para este carregamento. Nenhuma baixa foi enviada.','confirm');
   if(!await ui.confirm(key,items,hasClosed)){ui.show(key,'Conferência cancelada. Nenhuma nova baixa foi enviada; dados e pendências preservados.','cancelled');return;}
   if(company!==empresaV456)throw Error('A empresa mudou. Reabra o carregamento na conta correta.');
   employeeRequireLoadAdmin();exigirEscritaPlano();
   const origin=items[0].estoqueOrigem||'estoque1',source=/^fechado/.test(origin)?closedStockOriginV1046(origin).stock:origin;
   const operationId=crypto.randomUUID(),command={operationId,companyId:company,loadId:key,source,physicallyConfirmed:true,lines:items.map(row=>({id:String(row.id),quantity:row.quantidade,volume:row.volume,materialKey:stockCostKey(row),finish:row.acabamentoV992||'normal'}))};
   op={chave:'stock-reconciliation|'+company+'|'+key,nome:'__stock_reconciliation_v1025',id:operationId,modo:'reconcile-stock-v1025',obj:command,criadoEm:Date.now(),revisao:operationId};
   if(typeof lancamentos!=='undefined'&&Array.isArray(lancamentos))op.localSummarySnapshotsV1025=lancamentos.filter(row=>itemIds.has(String(row.id))&&String(row.grupoCargaId||'')===key).map(row=>({id:String(row.id),signature:localSummarySignatureV1025(row)}));
   salvarOfflineOps([...offlineOps(),op]);
  }
  ui.show(key,'Gravando a conferência neste aparelho. '+offlineOps().length+' pendência(s) preservada(s).','local');
  await window.__v456Local.flush?.();
  if(company!==empresaV456)throw Error('A empresa mudou. A operação foi preservada no aparelho.');
  try{renderCarregamentosV392();atualizarFluxoCargaV388();}catch{}
  atualizarStatusSync('aguarda','Conferência física salva • reconciliação de estoque pendente');
  ui.show(key,conexaoOnline()?'Enviando pendências na ordem salva. Aguarde a confirmação do servidor.':'Conferência salva neste aparelho; sem conexão para enviar.','sending');
  if(conexaoOnline())await sincronizarOfflineOps();
  const outcome=stockQueueOutcomeV1050(key,op);ui.show(key,outcome.message,outcome.phase,outcome.details);
 }catch(error){const localFailure=window.__smRecordStorageFailureV779||window.__v456Local?.error;ui.show(key,localFailure?'Gravação neste aparelho não confirmada. Preserve esta página e use Tentar salvar sem lançar novamente. Não repita a baixa. '+String(error?.message||error):String(error?.message||error),'error');try{renderCarregamentosV392();atualizarFluxoCargaV388();}catch{}}
 finally{stockConferenceBusyV1025.delete(key);}
}
window.__smRetryStockConferenceV1050=async gid=>{
 const ui=window.__smStockUIV1050,key=String(gid),op=pendingStockGroupV1025(key);if(!op){ui.show(key,'Não há conferência pendente para reenviar. Atualize o carregamento.','info');return;}
 try{employeeRequireLoadAdmin();exigirEscritaPlano();
 if(op.closedStockRefusalV1050){const ids=new Set(op.obj.lines.map(row=>row.id)),items=carregamentos.filter(row=>ids.has(row.id)&&row.grupoCargaId===op.obj.loadId);if(items.length!==ids.size)throw Error('Reabra e confira os itens originais antes de reavaliar a conferência.');const shortage=stockClosedShortageV1050(items);if(shortage)throw Error('O saldo fechado exibido continua insuficiente. Sincronize e confira o estoque; a recusa e a conferência foram preservadas.');if(!await ui.confirm(key,items,true))return;employeeRequireLoadAdmin();exigirEscritaPlano();if(op.obj.companyId!==empresaV456)throw Error('A empresa mudou. Pendência preservada.');await updateStockQueuePhaseV1025(op,{closedStockRefusalV1050:null},':retry');}
 ui.show(key,'Tentando enviar as pendências preservadas. A mesma conferência será reutilizada.','sending');await window.tentarEnviarPendenciasV794();const outcome=stockQueueOutcomeV1050(key,op);ui.show(key,outcome.message,outcome.phase,outcome.details);}catch(error){ui.show(key,String(error?.message||error),'error');}
};

window.__smMarkStockRefusedV1050=async(op,error)=>{
 if(op.obj?.companyId!==empresaV456||op.modo!=='reconcile-stock-v1025'||op.serverReceiptV1025)throw Error('A recusa não pertence à conferência ativa. Pendência preservada.');
 const originalRows=offlineOps(),current=originalRows.find(row=>row.chave===op.chave&&row.revisao===op.revisao);if(!current)throw Error('A pendência mudou. Confira o carregamento.');
 try{salvarOfflineOps(originalRows.map(row=>row===current?{...row,closedStockRefusalV1050:{status:409,message:String(error.message).slice(0,350),recordedAt:Date.now()},revisao:String(op.revisao)+':refused'}:row));await window.__v456Local.flush?.();}
 catch(storageError){const rows=offlineOps(),tagged=rows.find(row=>row.chave===op.chave&&row.revisao===String(op.revisao)+':refused');if(tagged)salvarOfflineOps(rows.map(row=>row===tagged?current:row));throw storageError;}
 window.__smStockUIV1050?.refused?.(op.obj.loadId,String(error.message));
};
async function updateStockQueuePhaseV1025(op,patch,suffix){
 const current=offlineOps(),active=current.find(row=>row.chave===op.chave&&row.revisao===op.revisao);
 if(!active)return;
 salvarOfflineOps([...current.filter(row=>row!==active),{...active,...patch,revisao:String(active.revisao)+suffix}]);
 await window.__v456Local.flush?.();
}
async function refreshConfirmedStockCacheV1025(op,result){
 const command=op.obj,company=empresaV456,source=command.source==='estoque1'?COL.estoque1:command.source==='estoque2'?COL.estoque2:null;
 if(!source||typeof getDocFromServer!=='function'||typeof serverReadWithDeadlineV792!=='function')throw Error('Atualize a interface para conferir o saldo confirmado.');
 const keys=new Set(command.lines.map(line=>line.materialKey+'|'+line.finish));
 const currentStock=()=>command.source==='estoque1'?estoque1Lancamentos:estoque2Lancamentos;
 const stockIds=new Set(result.stockRecordIds);
 for(const row of currentStock())if(keys.has(stockCostKey(row)+'|'+(row.acabamentoV992||'normal')))stockIds.add(String(row.id));
 if([...stockIds].some(id=>typeof id!=='string'||id.includes('/')))throw Error('Identificação de estoque inválida; preserve a confirmação.');
 if(stockIds.size>1000)throw Error('Há muitos registros locais desta medida. Preserve a pendência e atualize o estoque.');
 const loadIds=new Set(command.lines.map(line=>line.id));
 const conflicts=()=>offlineOps().some(row=>!['reconcile-stock-v1025','refresh-stock-v1025'].includes(row.modo)&&((row.nome===source)||(row.nome===COL.cargas&&(loadIds.has(String(row.id))||row.obj?.grupoCargaId===command.loadId))));
 if(conflicts()){await updateStockQueuePhaseV1025(op,{},':later');return false;}
 const targets=[...[...stockIds].map(id=>({name:source,id})),...command.lines.map(line=>({name:COL.cargas,id:line.id}))],snapshots=[];
 for(let start=0;start<targets.length;start+=10){
  const part=await Promise.all(targets.slice(start,start+10).map(async target=>({target,snapshot:await serverReadWithDeadlineV792(()=>getDocFromServer(doc(db,target.name,target.id)))})));
  snapshots.push(...part);if(company!==empresaV456)throw Error('A empresa mudou. A confirmação foi preservada.');
 }
 const expectedStock=[],expectedLoads=[];
 for(const {target,snapshot}of snapshots){
  const row=snapshot.exists()?snapshot.data():null;
  if(target.name===source)expectedStock.push({id:target.id,row});
  else{
   const line=command.lines.find(item=>item.id===target.id);
   if(!row||row.cargaStatus!=='concluido'||row.offlineReconciliationIdV1024!==command.operationId||row.grupoCargaId!==command.loadId||(closedStockOriginV1046(row.estoqueOrigem)?.stock||row.estoqueOrigem||'estoque1')!==command.source||row.quantidade!==line.quantity||Math.abs(row.volume-line.volume)>Math.max(1e-9,Math.abs(row.volume)*1e-8)||stockCostKey(row)!==line.materialKey)throw Error('A confirmação remota da carga não corresponde às peças conferidas.');
   expectedLoads.push({id:target.id,row});
  }
 }
 const deadline=Date.now()+5000;
 for(;;){
  if(company!==empresaV456)throw Error('A empresa mudou. A confirmação foi preservada.');
  if(conflicts()){await updateStockQueuePhaseV1025(op,{},':later');return false;}
  const stock=currentStock(),readyStock=expectedStock.every(({id,row})=>{
   const local=stock.find(item=>String(item.id)===id);
   if(!row||row.quantidade===0&&row.volume===0)return !local||local.quantidade===0&&local.volume===0;
   return !!local&&local.stockReconciliationProtectedV1025===true&&row.stockReconciliationProtectedV1025===true&&(Number(local.atualizadoEm)>Number(row.atualizadoEm)||Number(local.atualizadoEm)===Number(row.atualizadoEm)&&local.quantidade===row.quantidade&&local.volume===row.volume);
  });
  const readyLoads=expectedLoads.every(({id,row})=>carregamentos.some(local=>String(local.id)===id&&local.cargaStatus==='concluido'&&local.offlineReconciliationIdV1024===row.offlineReconciliationIdV1024&&local.cargaBaixadaEm===row.cargaBaixadaEm));
  if(readyStock&&readyLoads){
   window.__v456Local.setItem(command.source==='estoque1'?'estoque1_lancamentos_v1':'estoque2_lancamentos_v1',JSON.stringify(currentStock()));
   window.__v456Local.setItem('carregamentos_lancamentos_v1',JSON.stringify(carregamentos));
   await window.__v456Local.flush?.();return true;
  }
  if(Date.now()>=deadline)throw Error('Baixa confirmada no servidor. Aguarde a atualização local e tente enviar novamente; não repita a baixa.');
  agendarAplicacaoV428();await new Promise(resolve=>setTimeout(resolve,50));
 }
}
window.__smSendStockReconciliationV1025=async op=>{
 const command=op?.obj,company=empresaV456;
 if(op.nome!=='__stock_reconciliation_v1025'||!['reconcile-stock-v1025','refresh-stock-v1025'].includes(op.modo)||command?.companyId!==company||op.id!==command.operationId)throw Error('A conferência pertence a outra sessão ou está inválida. Preserve a pendência.');
 employeeRequireLoadAdmin();exigirEscritaPlano();
 const result=op.modo==='refresh-stock-v1025'?op.serverReceiptV1025:await financeRequestV722({action:'reconcile',...command},null,'company-offline-stock');
 if(company!==empresaV456||result?.operationId!==command.operationId||result.companyId!==company||!Number.isSafeInteger(result.confirmedAt)||!Number.isSafeInteger(result.adjustedPieces)||result.adjustedPieces<0||!Array.isArray(result.stockRecordIds)||!result.stockRecordIds.every(id=>typeof id==='string'&&!id.includes('/')))throw Error('A confirmação não corresponde à operação enviada. Preserve a pendência.');
 if(op.modo==='reconcile-stock-v1025'){
  await updateStockQueuePhaseV1025(op,{modo:'refresh-stock-v1025',serverReceiptV1025:result},':refresh');
  stockConferenceResultsV1025.set(command.loadId,result);return result;
 }
 if(!await refreshConfirmedStockCacheV1025(op,result))return result;
 // Remove only the exact, unchanged local summary lines confirmed by this command.
 // A locally edited line or another load must remain available for reconciliation.
 if(typeof lancamentos!=='undefined'&&Array.isArray(lancamentos)&&typeof STORAGE!=='undefined'){
  const snapshots=new Map((op.localSummarySnapshotsV1025||[]).map(row=>[row.id,row.signature])),before=lancamentos;
  const next=before.filter(row=>!snapshots.has(String(row.id))||String(row.grupoCargaId||'')!==command.loadId||localSummarySignatureV1025(row)!==snapshots.get(String(row.id)));
  if(next.length!==before.length){
   lancamentos=next;
   try{window.__v456Local.setItem(STORAGE.lancamentos,JSON.stringify(next));}catch(error){lancamentos=before;throw error;}
   await window.__v456Local.flush?.();
   try{window.__smSyncSummaryTabsV606?.();renderLancamentos();}catch{}
  }
 }
 stockConferenceResultsV1025.set(command.loadId,result);
 return result;
};
window.__smStockPendingBadgeV1025=gid=>{const op=pendingStockGroupV1025(gid);return !op?'':op.closedStockRefusalV1050?'<span class="note" role="status">Baixa recusada • conferência preservada para revisão</span>':op.serverReceiptV1025?'<span class="note" role="status">Baixa confirmada no servidor • atualização local pendente</span>':window.__smRecordStorageFailureV779||window.__v456Local?.error?'<span class="note" role="status">Gravação no aparelho não confirmada • preserve esta página; não repita a baixa</span>':'<span class="note" role="status">Conferido no aparelho • baixa e ajuste pendentes de sincronização</span>';};
