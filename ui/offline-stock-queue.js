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
async function queuePhysicalStockConferenceV1025(gid,items){
 const company=empresaV456,key=String(gid);if(stockConferenceBusyV1025.has(key))return;
 stockConferenceBusyV1025.add(key);
 try{
  employeeRequireLoadAdmin();exigirEscritaPlano();
  if(window.__smLoadRecoveryNeedsReload||window.__smLoadDeductionJournal.busy||lotePacotesEmCurso)throw Error('Aguarde a gravação em andamento.');
  if(!conexaoOnline()&&window.__v456Local.durable!==true)throw Error('O aparelho não confirmou o armazenamento offline. Preserve os dados e conecte à internet.');
  let op=pendingStockGroupV1025(key);
  if(!op){
   if(!supportsStockConferenceV1025(items))throw Error('Esta modalidade ainda usa a conferência existente.');
   if(items.some(row=>row.cargaBaixadaEm||row.stockReconciliationProtectedV1025))throw Error('O carregamento já possui baixa. Atualize a tela.');
   const itemIds=new Set(items.map(row=>String(row.id)));
   if(offlineOps().some(old=>old.nome===COL.cargas&&old.modo==='delete'&&itemIds.has(String(old.id))))throw Error('Há uma exclusão pendente desta carga. Preserve os dados e confira antes de registrar a baixa.');
   if(offlineOps().some(old=>!['reconcile-stock-v1025','refresh-stock-v1025'].includes(old.modo)&&old.obj?.grupoCargaId===key&&(old.obj.cargaBaixadaEm||old.obj.tipo==='saida')))throw Error('Há uma baixa antiga pendente desta carga. Preserve-a para conferência; não registre outra.');
   const hasClosed=items.some(row=>/^fechado(Verde)?[12]$/.test(row.estoqueOrigem||''));
   if(!confirm(hasClosed?'Confirma estas peças? A parte escolhida como m³ fechado será descontada pelo volume das peças, sem ajuste automático de falta.':'Confirma que estas peças foram carregadas e conferidas? A diferença de quantidade será ajustada automaticamente ao sincronizar, sem gerar outra compra.'))return;
   const origin=items[0].estoqueOrigem||'estoque1',source=/^fechado/.test(origin)?closedStockOriginV1046(origin).stock:origin;
   const operationId=crypto.randomUUID(),command={operationId,companyId:company,loadId:key,source,physicallyConfirmed:true,lines:items.map(row=>({id:String(row.id),quantity:row.quantidade,volume:row.volume,materialKey:stockCostKey(row),finish:row.acabamentoV992||'normal'}))};
   op={chave:'stock-reconciliation|'+company+'|'+key,nome:'__stock_reconciliation_v1025',id:operationId,modo:'reconcile-stock-v1025',obj:command,criadoEm:Date.now(),revisao:operationId};
   if(typeof lancamentos!=='undefined'&&Array.isArray(lancamentos))op.localSummarySnapshotsV1025=lancamentos.filter(row=>itemIds.has(String(row.id))&&String(row.grupoCargaId||'')===key).map(row=>({id:String(row.id),signature:localSummarySignatureV1025(row)}));
   salvarOfflineOps([...offlineOps(),op]);
  }
  await window.__v456Local.flush?.();
  if(company!==empresaV456)throw Error('A empresa mudou. A operação foi preservada no aparelho.');
  try{renderCarregamentosV392();atualizarFluxoCargaV388();}catch{}
  atualizarStatusSync('aguarda','Conferência física salva • reconciliação de estoque pendente');
  if(conexaoOnline())await sincronizarOfflineOps();
  if(pendingStockGroupV1025(key)){
   const failed=typeof offlineSyncProgressV794!=='undefined'?offlineSyncProgressV794.failedOperation:null;
   alert((pendingStockGroupV1025(key)?.serverReceiptV1025?'Baixa confirmada no servidor. A atualização deste aparelho continua pendente.':'Conferência salva neste aparelho. A baixa e o ajuste automático serão confirmados na sincronização.')+(failed?.id===op.id?'\n\nEnvio não confirmado: '+failed.message:'')+'\n\nNão repita a baixa.');
  }
  else{const result=stockConferenceResultsV1025.get(key);alert('Carregamento confirmado no servidor.'+(result?.adjustedPieces?' Ajuste automático de '+result.adjustedPieces+' peça(s).':''));}
 }catch(error){alert(String(error?.message||error));}
 finally{stockConferenceBusyV1025.delete(key);}
}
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
window.__smStockPendingBadgeV1025=gid=>{const op=pendingStockGroupV1025(gid);return !op?'':op.serverReceiptV1025?'<span class="note" role="status">Baixa confirmada no servidor • atualização local pendente</span>':'<span class="note" role="status">Conferido no aparelho • baixa e ajuste pendentes de sincronização</span>';};
