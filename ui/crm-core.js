// Thin bridge to existing, guarded business screens. Card movement never calls these writes.
window.__smCrmCoreV913={
 identity(){const member=parent.__smEmployeeMember?.(),user=authV456.currentUser;return {companyId:empresaV456,uid:user?.uid||'',name:member?.nome||member?.email||user?.email||'Atendente',read:Boolean(user)&&parent.__smEmployeeCan('crm'),write:Boolean(user)&&parent.__smEmployeeCan('crm',true)};},
 clients(){if(!parent.__smEmployeeCan('clients'))return [];try{return listaClientesV492().map(row=>({id:String(row.id),companyId:empresaV456,name:String(row.nome||''),phone:crmPhone(row.telefone)}));}catch{return [];}},
 documents(){if(!parent.__smEmployeeCan('orders'))return [];return orcamentosGuardados.filter(row=>!row.excluido&&(!row.empresaId||row.empresaId===empresaV456)).flatMap(row=>{try{return [crmDocumentProjection(String(row.id),row)];}catch{return [];}});},
 documentPending(id){return offlineOps().some(op=>op.nome===COL.orcamentosGuardados&&String(op.id)===String(id));},
 canReadOrders(){return parent.__smEmployeeCan('orders');},
 checkStart(id,draftOwner){
  if(!parent.__smEmployeeCan('crm',true)||!parent.__smEmployeeCan('calculator')||!parent.__smEmployeeCan('budgets',true)||!parent.__smEmployeeCan('orders',true))throw Error('Libere CRM, Calculadora, Orçamentos e Pedidos para preparar o orçamento.');
  if(orcamento.length&&(draftOwner!==id||orcamentoGuardadoEmEdicao))throw Error('Há um orçamento em andamento. Guarde-o antes de iniciar outro atendimento. Nada foi substituído.');
 },
 startBudget(row,draftOwner){
  this.checkStart(row.id,draftOwner);
  $('orcCliente').value=row.contact.name;$('orcTelefone').value=row.contact.phone||'';$('orcCliente').dispatchEvent(new Event('input',{bubbles:true}));
  const target=document.querySelector('input[name="destinoLancamento"][value="orcamento"]');if(target){target.checked=true;target.dispatchEvent(new Event('change',{bubbles:true}));}
  abrirInicioDestinoV492('calculadora');
  const select=$('calcMadeira'),available=new Set(Array.from(select?.options||[],option=>option.value));
  const suggested=crmSuggestedWood(row.interest,madeiras.filter(wood=>available.has(String(wood.id))));
  if(suggested&&select){select.value=suggested;select.dispatchEvent(new Event('change',{bubbles:true}));}

 },
 openDocument(id){
  if(!parent.__smEmployeeCan('orders'))throw Error('Sem permissão de consultar Pedidos.');
  const record=orcamentosGuardados.find(row=>String(row.id)===String(id)&&!row.excluido);if(!record)throw Error('Documento não está disponível no aparelho. Sincronize os pedidos.');
  abrirInicioDestinoV492('pedidos');if(record.status==='entregue')abrirSubabaOrcamento('entregas');
  setTimeout(()=>document.getElementById('orcGuardado_'+id)?.scrollIntoView({block:'start',behavior:'smooth'}),100);
 }
};
