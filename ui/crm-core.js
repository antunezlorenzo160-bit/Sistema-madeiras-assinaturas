// Thin bridge to existing, guarded business screens. Card movement never calls these writes.
window.__smCrmCoreV913={
 identity(){const member=parent.__smEmployeeMember?.(),user=authV456.currentUser;return {companyId:empresaV456,uid:user?.uid||'',name:member?.nome||member?.email||user?.email||'Atendente',read:Boolean(user)&&parent.__smEmployeeCan('crm'),write:Boolean(user)&&parent.__smEmployeeCan('crm',true)};},
 clients(){if(!parent.__smEmployeeCan('clients'))return [];try{return listaClientesV492().map(row=>({id:String(row.id),companyId:empresaV456,name:String(row.nome||''),phone:crmPhone(row.telefone)}));}catch{return [];}},
 documents(){if(!parent.__smEmployeeCan('orders'))return [];return orcamentosGuardados.filter(row=>!row.excluido&&(!row.empresaId||row.empresaId===empresaV456)).flatMap(row=>{try{return [crmDocumentProjection(String(row.id),row)];}catch{return [];}});},
 documentPending(id){return offlineOps().some(op=>op.nome===COL.orcamentosGuardados&&String(op.id)===String(id));},
 canReadOrders(){return parent.__smEmployeeCan('orders');},
 requote(row){
  if(!parent.__smEmployeeCan('orders')||!parent.__smEmployeeCan('budgets',true))throw Error('Libere a consulta de Pedidos e a alteração de Orçamentos para atualizar os preços.');
  const id=row.document?.id||row.quoteSource?.id;
  const source=orcamentosGuardados.find(doc=>String(doc.id)===String(id)&&!doc.excluido&&(!doc.empresaId||doc.empresaId===empresaV456));
  if(!source)throw Error('Sincronize o orçamento anterior neste aparelho antes de recalcular os preços.');
  if(source.status!=='pendente')throw Error('O documento já é um pedido ou entrega. Confira-o no fluxo original.');
  const woods=madeiras.map(wood=>({...wood,bitolas:normalizarBitolasCadastroV347(wood.bitolas||[])}));
  const quote=crmRequote(source,woods,pricePolicyV710,servicosM3,aplicarCobrancaOrcamento);
  return {sourceId:String(source.id),sourceUpdatedAt:Number(source.atualizadoEm||source.criadoEm||0),estimatedCents:crmDocumentValue(quote),quote};
 },
 checkStart(id,draftOwner){
  if(!parent.__smEmployeeCan('crm',true)||!parent.__smEmployeeCan('calculator')||!parent.__smEmployeeCan('budgets',true)||!parent.__smEmployeeCan('orders',true))throw Error('Libere CRM, Calculadora, Orçamentos e Pedidos para preparar o orçamento.');
  if(orcamento.length&&(draftOwner!==id||orcamentoGuardadoEmEdicao))throw Error('Há um orçamento em andamento. Guarde-o antes de iniciar outro atendimento. Nada foi substituído.');
 },
 startBudget(row,draftOwner){
  this.checkStart(row.id,draftOwner);
  if(!orcamento.length)definirOrcamentoGuardadoEmEdicao(null);
  const revision=row.quoteSource&&!orcamento.length?this.requote(row):row.publicQuote&&!orcamento.length?{quote:crmRequote({status:'pendente',desconto:0,itens:row.publicQuote.items},madeiras.map(wood=>({...wood,bitolas:normalizarBitolasCadastroV347(wood.bitolas||[])})),pricePolicyV710,servicosM3,aplicarCobrancaOrcamento)}:null;
  if(revision){
   const items=revision.quote.itens.map(item=>({...item,id:crypto.randomUUID()}));
   // Keep the original budget and use the existing guarded offline budget queue.
   for(const item of items)enfileirarOffline(COL.orcamento,item.id,item);
   window.__v456Local.setItem(STORAGE.orcamento,JSON.stringify(items));orcamento=items;
   definirOrcamentoGuardadoEmEdicao(null);
   $('orcDesconto').value=Number(revision.quote.desconto||0);if($('orcReservaAte'))$('orcReservaAte').value='';
   renderAll();
  }
  $('orcCliente').value=row.contact.name;$('orcTelefone').value=row.contact.phone||'';$('orcCliente').dispatchEvent(new Event('input',{bubbles:true}));
  const target=document.querySelector('input[name="destinoLancamento"][value="orcamento"]');if(target){target.checked=true;target.dispatchEvent(new Event('change',{bubbles:true}));}
  abrirInicioDestinoV492('calculadora');
  const select=$('calcMadeira'),available=new Set(Array.from(select?.options||[],option=>option.value));
  const suggested=crmSuggestedWood(row.interest,madeiras.filter(wood=>available.has(String(wood.id))));
  if(suggested&&select){select.value=suggested;select.dispatchEvent(new Event('change',{bubbles:true}));}

 },
 closedLoadItems(row){
  if(!this.identity().write||row.companyId!==empresaV456||row.status!=='aberta'||!row.document||!this.canReadOrders())return [];
  const order=orcamentosGuardados.find(record=>String(record.id)===String(row.document.id)&&!record.excluido&&(!record.empresaId||record.empresaId===empresaV456));
  if(!order||order.status!=='confirmado')return [];
  return pedidoProducaoDados(order).itens.flatMap((item,index)=>item.vendaFechadaM3===true&&(item.tipoMedida||item.tipoCadastro||'m3')==='m3'?[{index,name:String(item.madeira||item.especie||'Madeira'),volume:Number(item.volumeFechado||item.volume),thickness:Number(item.espessura),length:Number(item.comprimento||item.comp)}]:[]);
 },
 prepareLoad(row,index){
  if(!this.closedLoadItems(row).some(item=>item.index===index))throw Error('Vincule um pedido confirmado desta empresa para preparar a carga.');
  prepareClosedOrderLoadV930(row.document.id,index);
 },
 openDocument(id,{onReturn}={}){
  if(!parent.__smEmployeeCan('orders'))throw Error('Sem permissão de consultar Pedidos.');
  const record=orcamentosGuardados.find(row=>String(row.id)===String(id)&&!row.excluido&&(!row.empresaId||row.empresaId===empresaV456));if(!record)throw Error('Documento não está disponível no aparelho. Sincronize os pedidos.');
  if(typeof onReturn==='function')return openCrmDocumentV1019(record,onReturn);
  abrirInicioDestinoV492('pedidos');if(record.status==='entregue')abrirSubabaOrcamento('entregas');
  setTimeout(()=>document.getElementById('orcGuardado_'+id)?.scrollIntoView({block:'start',behavior:'smooth'}),100);
 }
};
