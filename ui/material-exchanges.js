// A replacement is a separate native order. Returning goods is never undone by leaving the draft.
let exchangeDraftV990=null,exchangeBalanceV990=null,exchangeSessionV990='';
function exchangeCurrentV990(){return [empresaV456,authV456.currentUser?.uid||''].join(':');}
function exchangeRestoreV990(order={},contactOnly=false){
 if(contactOnly)return;
 exchangeDraftV990=order.exchangeV990&&!order.exchangeV990.confirmed?JSON.parse(JSON.stringify(order.exchangeV990)):null;
 exchangeBalanceV990=null;exchangeSessionV990=exchangeCurrentV990();
 if(exchangeDraftV990)exchangeRefreshV990();else exchangeRenderV990();
}
async function exchangeRefreshV990(){
 if(!exchangeDraftV990)return;const draft=exchangeDraftV990,session=exchangeCurrentV990();
 try{const result=await creditRequestV978({action:'balance',kind:draft.kind,sourceId:draft.sourceId});if(exchangeDraftV990!==draft||session!==exchangeCurrentV990())return;exchangeBalanceV990=result.availableCents;exchangeRenderV990();}
 catch(error){if(exchangeDraftV990===draft){exchangeBalanceV990=null;exchangeRenderV990(error.message);}}
}
function exchangeSnapshotV990(validate=true){
 if(!exchangeDraftV990)return null;
 if(!validate)return exchangeSessionV990===exchangeCurrentV990()?{returnIds:[...exchangeDraftV990.returnIds],kind:exchangeDraftV990.kind,sourceId:exchangeDraftV990.sourceId,customerId:exchangeDraftV990.customerId,creditLimitCents:exchangeDraftV990.creditLimitCents}:null;
 if(exchangeSessionV990!==exchangeCurrentV990()||!finOwnerV722())throw Error('Reabra a troca na conta do responsável.');
 if(customerIdForBudgetV938()!==exchangeDraftV990.customerId)throw Error('Mantenha o cliente cadastrado da troca.');
 if(exchangeBalanceV990===null)throw Error('Confira o saldo da troca antes de guardar.');
 const amount=Math.min(exchangeBalanceV990,exchangeDraftV990.creditLimitCents,creditBudgetTotalV978()||0);
 const field=document.getElementById('creditBudgetAmountV978');if(field)field.value=amount?(amount/100).toFixed(2).replace('.',','):'';
 // Existing credit guard validates the same customer, total and aggregate wallet before saving.
 return {returnIds:[...exchangeDraftV990.returnIds],kind:exchangeDraftV990.kind,sourceId:exchangeDraftV990.sourceId,customerId:exchangeDraftV990.customerId,creditLimitCents:exchangeDraftV990.creditLimitCents};
}
function exchangeRenderV990(error=''){
 try{exchangeHydrateDraftV1006();exchangePublishDraftV1006();}catch(e){error=e.message;}
 if(exchangeDraftV990&&exchangeSessionV990!==exchangeCurrentV990()){exchangeDraftV990=null;exchangeBalanceV990=null;}
 const creditInput=document.getElementById('creditBudgetAmountV978');if(creditInput)creditInput.readOnly=Boolean(exchangeDraftV990);
 for(const [id,route]of [['exchangeCalcV990','calculadora'],['exchangeBudgetV990','orcamento']]){
  let host=document.getElementById(id);if(!host){const parent=document.getElementById(route);if(!parent)continue;host=document.createElement('section');host.id=id;host.className='card no-print';parent.prepend(host);}
  host.replaceChildren();host.hidden=!exchangeDraftV990;if(!exchangeDraftV990)continue;
  const add=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;host.append(n);return n;};
  add('strong','Troca — materiais substitutos');
  const total=creditBudgetTotalV978()||0,credit=Math.min(total,exchangeBalanceV990||0,exchangeDraftV990.creditLimitCents);
  add('p',error||('Lance os novos materiais no Orçamento. Substitutos: '+creditMoneyLabelV978(total)+' · Crédito previsto: '+creditMoneyLabelV978(credit)+' · Diferença a pagar: '+creditMoneyLabelV978(total-credit)));
  add('p','A devolução já foi registrada. A troca e o uso do crédito serão confirmados ao confirmar o novo pedido; a entrega segue o fluxo normal.');
  const refresh=add('button','Atualizar saldo da troca');refresh.type='button';refresh.className='btn btn-secondary';refresh.onclick=()=>exchangeRefreshV990();
  const leave=add('button','Sair da preparação da troca');leave.type='button';leave.className='btn btn-secondary';leave.onclick=()=>{if(orcamento.length)return alert('Guarde ou limpe os materiais do orçamento antes de sair da preparação.');if(!confirm('Sair da preparação? A devolução já registrada será preservada.'))return;exchangeDraftV990=null;exchangeBalanceV990=null;if(creditInput)creditInput.value='';window.__v456Local.setItem(STORAGE.cliente,JSON.stringify({...budgetExtraSnapshotV950(false),cliente:$('orcCliente').value,telefone:$('orcTelefone').value,desconto:$('orcDesconto').value}));exchangeRenderV990();};
 }
 if(typeof creditRenderSummaryV1002==='function')creditRenderSummaryV1002();
}
async function beginExchangeV990(receipts){
 if(!finOwnerV722())throw Error('A troca deve ser preparada pelo responsável.');
 if(!receipts?.length)throw Error('Registre primeiro o material que voltou.');
 if(orcamento.length||orcamentoGuardadoEmEdicao||exchangeDraftV990)throw Error('Guarde o orçamento em andamento antes de preparar a troca.');
 if(receipts.some(r=>r.kind!==receipts[0].kind||r.sourceId!==receipts[0].sourceId))throw Error('Use materiais da mesma entrega.');
 const linkedIds=[...new Set(receipts.map(r=>r.customer?.clientId).filter(Boolean))];if(linkedIds.length>1)throw Error('Os comprovantes estão vinculados a clientes diferentes. Confira a entrega original.');
 if(!linkedIds.length&&receipts[0].kind==='order'&&typeof orderCustomerLinkRequestV1007==='function'){const target=await orderCustomerLinkRequestV1007({action:'link-target',source:'orders',recordId:receipts[0].sourceId});if(target.clientId)linkedIds.push(target.clientId);}
 const linkedClient=linkedIds.length?listaClientesV492().find(c=>String(c.id)===String(linkedIds[0])):null;
 const dialog=document.createElement('dialog');dialog.className='customer-history-dialog';const add=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;dialog.append(n);return n;};
 add('h3','Preparar troca de materiais');add('p',linkedClient?'Cliente da troca: '+linkedClient.nome:'Escolha o cadastro do cliente da entrega. Se o documento antigo ainda não estiver vinculado, confirme o vínculo na Consulta do cliente antes da troca.');
 const label=add('label','Cliente cadastrado'),select=document.createElement('select');label.append(select);select.add(new Option('Selecione o cliente',''));for(const c of listaClientesV492())select.add(new Option(c.nome,c.id));if(linkedClient){select.value=String(linkedClient.id);select.disabled=true;label.hidden=true;}else if(receipts[0].customer.clientId)select.value=receipts[0].customer.clientId;
 const message=add('p',''),start=add('button','Escolher materiais substitutos');start.type='button';start.className='btn btn-primary';
 start.onclick=async()=>{if(start.disabled)return;start.disabled=true;try{
  const client=listaClientesV492().find(c=>String(c.id)===select.value);if(!client)throw Error('Selecione o cadastro do cliente.');
  const session=exchangeCurrentV990();const check=await creditRequestV978({action:'balance',kind:receipts[0].kind,sourceId:receipts[0].sourceId});
  if(session!==exchangeCurrentV990()||!finOwnerV722())throw Error('A sessão mudou. Reabra a troca.');
  if(orcamento.length||orcamentoGuardadoEmEdicao||exchangeDraftV990)throw Error('Há outro orçamento em andamento.');
  window.__smReturnCalcV973?.stop();fillBudgetExtrasV950({});
  exchangeDraftV990={returnIds:receipts.map(r=>r.id),kind:receipts[0].kind,sourceId:receipts[0].sourceId,customerId:String(client.id),creditLimitCents:receipts.reduce((s,r)=>s+r.creditCents,0)};exchangeBalanceV990=check.availableCents;exchangeSessionV990=session;
  $('orcCliente').dataset.customerIdV938=String(client.id);$('orcCliente').value=client.nome||'';$('orcTelefone').value=client.telefone||'';$('orcDesconto').value=0;
  const target=document.querySelector('input[name="destinoLancamento"][value="orcamento"]');if(target){target.checked=true;target.dispatchEvent(new Event('change',{bubbles:true}));}
  await creditRefreshV978(true);if(session!==exchangeCurrentV990())throw Error('A sessão mudou.');
  window.__v456Local.setItem(STORAGE.cliente,JSON.stringify({...budgetExtraSnapshotV950(false),cliente:$('orcCliente').value,telefone:$('orcTelefone').value,desconto:0}));
  renderOrcamento();exchangeRenderV990();dialog.close();abrirInicioDestinoV492('calculadora');
 }catch(error){message.textContent=error.message;start.disabled=false;}};
 if(receipts[0].kind==='order'&&typeof openOrderCustomerLinkV1007==='function'){const link=add('button','Vincular cliente do pedido original');link.type='button';link.className='btn btn-secondary';link.onclick=()=>openOrderCustomerLinkV1007(receipts[0].sourceId,()=>{dialog.close();beginExchangeV990(receipts).catch(error=>alert(error.message));});}
 const close=add('button','Fechar');close.type='button';close.onclick=()=>dialog.close();dialog.addEventListener('close',()=>dialog.remove());document.body.append(dialog);dialog.showModal();if(linkedClient)await start.onclick();
}
window.__smExchangeV990={begin:beginExchangeV990};

// Keep exchange preparation failures next to the receipt action, including on mobile.
function mountReceiptExchangeActionV1000(actions,receipt){
 const button=document.createElement('button');button.type='button';button.className='btn btn-secondary';button.textContent='Trocar materiais';button.dataset.exchangeStartV990='1';actions.append(button);
 const message=document.createElement('p');message.setAttribute('role','status');message.setAttribute('aria-live','polite');message.hidden=true;actions.append(message);
 button.onclick=async()=>{
  if(button.disabled)return;button.disabled=true;message.hidden=false;message.textContent='Preparando troca…';
  try{await beginExchangeV990([receipt]);message.textContent='';message.hidden=true;}
  catch(error){message.textContent=error.message;message.scrollIntoView?.({block:'nearest',behavior:'smooth'});}
  finally{button.disabled=false;}
 };
 return button;
}

// Exchange context travels with its actual shared budget lines, never inferred from names or sizes.
function exchangeEnvelopeV1006(value){
 const key=v=>typeof v==='string'&&/^[-\w]{1,120}$/.test(v),m=value?.exchange;
 if(value?.version!==1006||value.companyId!==empresaV456||!m||!['order','load'].includes(m.kind)||!key(m.sourceId)||!key(m.customerId)||!Array.isArray(m.returnIds)||!m.returnIds.length||m.returnIds.length>50||new Set(m.returnIds).size!==m.returnIds.length||m.returnIds.some(id=>!key(id))||!Number.isSafeInteger(m.creditLimitCents)||m.creditLimitCents<0||value.client?.id!==m.customerId||typeof value.client?.nome!=='string'||typeof value.client?.telefone!=='string')throw Error('Confira a referência da troca sincronizada.');
 return {version:1006,companyId:value.companyId,exchange:{returnIds:[...m.returnIds],kind:m.kind,sourceId:m.sourceId,customerId:m.customerId,creditLimitCents:m.creditLimitCents},client:{id:value.client.id,nome:value.client.nome.slice(0,180),telefone:value.client.telefone.slice(0,60)}};
}
function exchangeHydrateDraftV1006(){
 if(exchangeDraftV990||typeof orcamento==='undefined'||!orcamento.length||!finOwnerV722())return;
 if(typeof orcamentoGuardadoEmEdicao!=='undefined'&&orcamentoGuardadoEmEdicao&&typeof orcamentosGuardados!=='undefined'&&orcamentosGuardados.find(o=>o.id===orcamentoGuardadoEmEdicao)?.exchangeV990?.confirmed)return;
 if(!orcamento.some(row=>row.exchangeDraftV1006))return;
 const contexts=orcamento.map(row=>exchangeEnvelopeV1006(row.exchangeDraftV1006)),first=contexts[0],signature=JSON.stringify(first);
 if(contexts.some(value=>JSON.stringify(value)!==signature))throw Error('Os itens sincronizados pertencem a trocas diferentes. Confira o orçamento antes de continuar.');
 exchangeDraftV990=first.exchange;exchangeSessionV990=exchangeCurrentV990();exchangeBalanceV990=null;
 $('orcCliente').dataset.customerIdV938=first.client.id;$('orcCliente').value=first.client.nome;$('orcTelefone').value=first.client.telefone;
 creditRestoreV978({clienteIdV938:first.client.id,creditIntentV978:{customerId:first.client.id,amountCents:Math.min(first.exchange.creditLimitCents,creditBudgetTotalV978()||0)}},false);
 window.__v456Local.setItem(STORAGE.cliente,JSON.stringify({...budgetExtraSnapshotV950(false),cliente:first.client.nome,telefone:first.client.telefone,desconto:$('orcDesconto').value}));
 exchangeRefreshV990();
}
function exchangePublishDraftV1006(){
 if(!exchangeDraftV990||exchangeSessionV990!==exchangeCurrentV990()||typeof orcamento==='undefined'||!orcamento.length||!finOwnerV722()||typeof enfileirarOffline!=='function')return;
 if(customerIdForBudgetV938()!==exchangeDraftV990.customerId)return;
 let context=exchangeEnvelopeV1006({version:1006,companyId:empresaV456,exchange:exchangeDraftV990,client:{id:exchangeDraftV990.customerId,nome:$('orcCliente').value,telefone:$('orcTelefone').value}});
 const existing=orcamento.filter(row=>row.exchangeDraftV1006).map(row=>exchangeEnvelopeV1006(row.exchangeDraftV1006));
 if(existing.some(value=>JSON.stringify(value.exchange)!==JSON.stringify(context.exchange)))throw Error('Há item de outra troca no orçamento. Confira antes de continuar.');
 // Reuse the sent identity snapshot; formatting changes in local fields are not new associations.
 if(existing.length)context=existing[0];const signature=JSON.stringify(context);let changed=false;
 for(const row of orcamento){
  if(row.exchangeDraftV1006&&JSON.stringify(exchangeEnvelopeV1006(row.exchangeDraftV1006))===signature)continue;
  enfileirarOffline(COL.orcamento,row.id,{exchangeDraftV1006:context,atualizadoEm:Date.now()},'merge');row.exchangeDraftV1006=context;changed=true;
 }
 if(changed){window.__v456Local.setItem(STORAGE.orcamento,JSON.stringify(orcamento));if(typeof agendarSyncLancamentoV902==='function')agendarSyncLancamentoV902();}
}
