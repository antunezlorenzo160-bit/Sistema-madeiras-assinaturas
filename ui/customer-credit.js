// Manual payouts and store credit share an idempotent command journal.
const creditV978={clientId:'',available:null,generation:0,loadedFor:'',restored:null,busy:false};
function creditSessionV978(){return [empresaV456,authV456.currentUser?.uid||''].join(':');}
const creditMoneyLabelV978=c=>(c/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const creditPendingKeyV978=()=> 'customer_credit_pending_v978:'+creditSessionV978();
function creditPendingV978(){try{return JSON.parse(window.localStorage.getItem(creditPendingKeyV978())||'null');}catch{throw Error('Não foi possível consultar a confirmação pendente.');}}
async function creditRequestV978(input){
 if(!navigator.onLine)throw Error('Conecte-se à internet para conferir o saldo de crédito.');
 const session=creditSessionV978(),user=authV456.currentUser;if(!user)throw Error('Entre novamente no sistema.');
 let response,result;
 try{response=await fetch('/.netlify/functions/company-customer-credit',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+await user.getIdToken()},body:JSON.stringify({...input,companyId:empresaV456}),signal:AbortSignal.timeout(30000)});result=await response.json();}catch{throw Error('Não foi possível conferir o resultado. Use Conferir acerto pendente antes de repetir.');}
 if(creditSessionV978()!==session)throw Error('A sessão mudou. Reabra a tela.');
 if(!response.ok){const e=Error(result.error||'Não foi possível conferir o crédito.');e.rejected=[400,401,403,404,409,413].includes(response.status);throw e;}
 if(result.companyId!==empresaV456)throw Error('Resposta de outra empresa descartada.');return result;
}
function creditApplyLocalV978(result){
 if(result.order){orcamentosGuardados=orcamentosGuardados.map(o=>o.id===result.order.id?result.order:o);try{window.__v456Local.setItem(STORAGE.orcamentosGuardados,JSON.stringify(orcamentosGuardados));}catch{}renderOrcamentosGuardados();}
 window.dispatchEvent(new Event('sm-credit-settled-v980'));
 creditV978.loadedFor='';creditRefreshV978(true);
}
async function creditSendV978(command){
 if(creditV978.busy)throw Error('Aguarde a confirmação em andamento.');
 const session=creditSessionV978(),key=creditPendingKeyV978(),pending=creditPendingV978();
 if(pending&&JSON.stringify(pending)!==JSON.stringify(command))throw Error('Confira o acerto pendente em Créditos de clientes antes de iniciar outro.');
 const raw=JSON.stringify(command);window.localStorage.setItem(key,raw);if(window.localStorage.getItem(key)!==raw)throw Error('Libere armazenamento para preservar a confirmação.');
 creditV978.busy=true;
 try{const result=await creditRequestV978(command);if(session!==creditSessionV978())throw Error('A sessão mudou.');window.localStorage.removeItem(key);creditApplyLocalV978(result);return result;}
 catch(error){if(error.rejected&&session===creditSessionV978())window.localStorage.removeItem(key);throw error;}
 finally{creditV978.busy=false;}
}
function creditBudgetTotalV978(){
 if(typeof orcamento==='undefined'||typeof totaisOrcItens!=='function')return null;
 return Math.max(0,Math.round(totaisOrcItens(orcamento.map(aplicarCobrancaOrcamento),Number(document.getElementById('orcDesconto')?.value||0),budgetSurchargeInputV950()).total*100));
}
function creditIntentV978(validate=true){
 const input=document.getElementById('creditBudgetAmountV978'),text=input?.value.trim();
 if(!text)return null;
 const customerId=customerIdForBudgetV938();
 if(!validate){try{return {customerId:customerId||creditV978.restored?.customerId||null,amountCents:creditMoneyV978(text)};}catch{return creditV978.restored||null;}}
 const amountCents=creditMoneyV978(text);
 if(!customerId)throw Error('Selecione o cliente cadastrado antes de usar crédito.');
 if(creditV978.clientId!==customerId||creditV978.loadedFor!==creditSessionV978()+':'+customerId||creditV978.available===null)throw Error('Confira o saldo de crédito deste cliente antes de guardar.');
 const total=creditBudgetTotalV978();if(total!==null&&amountCents>total)throw Error('O crédito a usar não pode ultrapassar o total do orçamento.');
 if(amountCents>creditV978.available)throw Error('O uso pretendido ultrapassa o saldo de crédito disponível.');
 return {customerId,amountCents};
}
function creditRestoreV978(order,contactOnly){
 if(contactOnly){
  const exchange=typeof exchangeDraftV990==='undefined'?null:exchangeDraftV990;
  if(exchange&&customerIdForBudgetV938()===exchange.customerId){const value=document.getElementById('creditBudgetAmountV978')?.value.trim();if(value){try{creditV978.restored={customerId:exchange.customerId,amountCents:creditMoneyV978(value)};}catch{}}}
  else creditV978.restored=null;
  return;
 }
 creditV978.restored=order?.creditAppliedV978?null:order?.creditIntentV978||null;
 const selectedId=order?.clienteIdV938||order?.exchangeV990?.customerId||order?.creditIntentV978?.customerId,customer=document.getElementById('orcCliente');if(selectedId&&customer?.dataset)customer.dataset.customerIdV938=String(selectedId);
 const input=document.getElementById('creditBudgetAmountV978');if(input)input.value=creditV978.restored?(creditV978.restored.amountCents/100).toFixed(2).replace('.',','):'';
 creditV978.loadedFor='';setTimeout(()=>creditRefreshV978(true),0);
}
async function creditRefreshV978(force=false){
 const host=document.getElementById('creditBudgetV978');if(!host)return;
 const clientId=customerIdForBudgetV938(),session=creditSessionV978(),token=session+':'+(clientId||'');
 if(!force&&token===creditV978.loadedFor)return;
 const amount=document.getElementById('creditBudgetAmountV978'),label=document.getElementById('creditBudgetStatusV978');
 if(creditV978.clientId!==clientId){amount.value=creditV978.restored?.customerId===clientId?(creditV978.restored.amountCents/100).toFixed(2).replace('.',','):'';creditV978.restored=null;}
 creditV978.clientId=clientId;creditV978.available=null;creditV978.loadedFor=token;const generation=++creditV978.generation;
 host.hidden=!clientId;if(!clientId)return;
 label.textContent='Conferindo crédito do cliente…';
 try{const exchange=typeof exchangeDraftV990==='undefined'?null:exchangeDraftV990;const scope=exchange?{action:'balance',kind:exchange.kind,sourceId:exchange.sourceId,expectedClientId:clientId}:{action:'balance',clientId};if(exchange&&clientId!==exchange.customerId)throw Error('Mantenha o cliente cadastrado da troca.');const result=await creditRequestV978(scope);if(generation!==creditV978.generation||session!==creditSessionV978())return;creditV978.available=result.availableCents;creditRenderSummaryV1002();label.textContent=result.availableCents?'Este cliente tem '+creditMoneyLabelV978(result.availableCents)+' de crédito disponível.':'Este cliente não tem crédito disponível.';}
 catch(error){if(generation===creditV978.generation){label.textContent=error.message;creditV978.loadedFor='';}}
}
async function creditConfirmOrderV978(order,next){
 if(order.creditAppliedV978)throw Error('O crédito já foi usado neste pedido. Atualize a lista.');
 const pending=creditPendingV978();
 if(pending){if(pending.action!=='confirm-order'||pending.orderId!==order.id)throw Error('Confira o acerto pendente em Créditos de clientes.');const result=await creditSendV978(pending);return result.order;}
 const intent=order.creditIntentV978;if(!intent?.amountCents&&!order.exchangeV990)return null;
 if(!navigator.onLine)throw Error('A confirmação com crédito precisa de internet. O orçamento foi preservado.');
 const bytes=new TextEncoder().encode(creditOrderSnapshotV978(order)),digest=await crypto.subtle.digest('SHA-256',bytes),orderSignature=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
 const result=await creditSendV978({action:'confirm-order',id:crypto.randomUUID(),clientId:order.clienteIdV938,orderId:order.id,amountCents:intent?.amountCents||0,...(order.exchangeV990?{exchange:true}:{}),orderSignature,dataEntrega:next.dataEntrega,urgencia:next.urgencia,ordemFila:next.ordemFila,acknowledged:true});return result.order;
}
function openCreditV978(scope=null){
 let dialog=document.getElementById('creditDialogV978');if(dialog?.open)return;
 dialog=document.createElement('dialog');dialog.id='creditDialogV978';dialog.style.cssText='width:min(560px,calc(100vw - 40px));max-height:85vh;overflow:auto;background:var(--panel,#18392d);color:inherit;border:1px solid #789985;border-radius:16px;padding:20px';document.body.append(dialog);
 const add=(tag,text,host=dialog)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;host.append(n);return n;};
 const button=(text,fn,host=dialog)=>{const n=add('button',text,host);n.type='button';n.className='btn btn-secondary';n.onclick=fn;return n;};
 add('h2','Créditos de clientes');const status=add('p','Consulte o saldo antes de registrar um acerto.');status.setAttribute('role','status');
 let closed=false,selection=scope;
 if(!scope){add('label','Cliente cadastrado');const select=add('select');let opt=add('option','Selecione o cliente',select);opt.value='';for(const c of listaClientesV492()){opt=add('option',c.nome||c.cliente||'Cliente',select);opt.value=c.id;}select.onchange=()=>{selection=select.value?{clientId:select.value}:null;body.replaceChildren();};}
 const body=add('div');const pendingHost=add('div');
 const key=creditPendingKeyV978(),session=creditSessionV978();
 const current=()=>!closed&&session===creditSessionV978();
 const showResult=result=>{if(!current())return;body.replaceChildren();add('h3',result.exchange?'Troca confirmada':result.action==='refund'?'Devolução do dinheiro registrada':'Crédito aplicado ao pedido',body);add('p','Valor: '+creditMoneyLabelV978(result.amountCents)+' · '+result.date.split('-').reverse().join('/'),body);add('p','Referência: '+result.id,body);add('p','Saldo restante no acerto: '+creditMoneyLabelV978(result.availableCents),body);status.textContent='Acerto confirmado. A referência permanece no histórico.';pendingHost.replaceChildren();};
 const pending=creditPendingV978();
 if(pending){add('p','Há um acerto pendente de conferência.',pendingHost);button('Conferir acerto pendente',async()=>{try{const found=await creditRequestV978({action:'operation',id:pending.id,...(pending.clientId?{clientId:pending.clientId}:{})});if(!current())return;if(found.operation){window.localStorage.removeItem(key);creditApplyLocalV978(found.operation);showResult(found.operation);}else{status.textContent='Acerto ainda não encontrado. Repita a mesma confirmação para conferir.';button('Repetir a mesma confirmação',async()=>{try{showResult(await creditSendV978(pending));}catch(e){if(current())status.textContent=e.message;}},pendingHost);}}catch(e){if(current())status.textContent=e.message;}},pendingHost);}
 button('Histórico dos acertos',async()=>{
  if(!selection){status.textContent='Selecione o cliente.';return;}
  const requestScope={...selection};body.replaceChildren();
  async function page(cursor=null){try{const result=await creditRequestV978({action:'history',...requestScope,...(cursor?{cursor}:{})});if(!current()||JSON.stringify(selection)!==JSON.stringify(requestScope))return;for(const op of result.operations){const card=add('div',undefined,body);add('strong',(op.action==='refund'?'Dinheiro devolvido':'Crédito usado no pedido')+' · '+creditMoneyLabelV978(op.amountCents),card);add('p',op.date.split('-').reverse().join('/')+' · Referência: '+op.id,card);if(op.method)add('p',({pix:'Pix',cash:'Dinheiro',transfer:'Transferência'}[op.method])+(op.reference?' · '+op.reference:''),card);}if(result.cursor)button('Mais acertos',()=>page(result.cursor),body);status.textContent=result.operations.length?'Acertos confirmados.':'Nenhum acerto encontrado nesta consulta.';}catch(e){if(current())status.textContent=e.message;}}
  page();
 });
 button('Consultar saldo',async()=>{
  if(!selection){status.textContent='Selecione o cliente.';return;}
  if(creditV978.busy)return;
  const requestScope={...selection};status.textContent='Consultando…';body.replaceChildren();
  try{
   const result=await creditRequestV978({action:'balance',...requestScope});if(!current()||JSON.stringify(selection)!==JSON.stringify(requestScope))return;
   add('h3','Crédito disponível: '+creditMoneyLabelV978(result.availableCents),body);
   if(requestScope.sourceId&&result.origins?.[0]?.partner)add('p','Cliente: '+result.origins[0].partner,body);
   add('p','O saldo pode ficar para os próximos pedidos. Para registrar dinheiro já devolvido, preencha o acerto abaixo.',body);
   if(result.origins?.length){const details=add('details',undefined,body);add('summary','Documentos que compõem o saldo',details);for(const row of result.origins)add('p',(row.kind==='order'?'Pedido ':'Carregamento ')+row.sourceId+' · '+creditMoneyLabelV978(row.availableCents),details);}
   if(!finOwnerV722()||!result.availableCents){status.textContent='Saldo atualizado.';return;}
   const field=(label,type,value)=>{const wrap=add('label',label,body),input=add('input',undefined,wrap);input.type=type;input.value=value;input.style.cssText='display:block;width:100%;box-sizing:border-box;margin:8px 0 12px';return input;};
   const amount=field('Valor a devolver (R$)','text',(result.availableCents/100).toFixed(2).replace('.',','));amount.inputMode='decimal';
   const date=field('Data da devolução do dinheiro','date',new Date().toLocaleDateString('en-CA'));date.value=cashDayV759();
   const label=add('label','Forma de devolução',body),method=add('select',undefined,label);for(const [value,text]of [['pix','Pix'],['cash','Dinheiro'],['transfer','Transferência']]){const option=add('option',text,method);option.value=value;}
   const reference=field('Referência / comprovante (opcional)','text','');reference.maxLength=120;
   const ackLabel=add('label',undefined,body),ack=add('input',undefined,ackLabel);ack.type='checkbox';ackLabel.append(document.createTextNode(' Já devolvi este dinheiro ao cliente.'));
   const send=button('Confirmar devolução do dinheiro',async()=>{
    if(creditV978.busy)return;
    try{if(!ack.checked)throw Error('Confirme somente depois de devolver o dinheiro ao cliente.');const cents=creditMoneyV978(amount.value);if(cents>result.availableCents)throw Error('O valor ultrapassa o saldo disponível.');send.disabled=true;status.textContent='Registrando o acerto…';showResult(await creditSendV978({action:'refund',id:crypto.randomUUID(),...requestScope,amountCents:cents,date:date.value,method:method.value,reference:reference.value.trim(),acknowledged:true}));}
    catch(e){if(current())status.textContent=e.message;send.disabled=false;}
   },body);
   status.textContent='A confirmação registra a saída no caixa; o dinheiro deve ter sido devolvido antes.';
  }catch(e){if(current())status.textContent=e.message;}
 });
 button('Fechar',()=>dialog.close());dialog.addEventListener('close',()=>{closed=true;dialog.remove();});dialog.showModal();
}
window.__smCreditV978={open:openCreditV978};
function mountCreditV978(){
 const input=document.getElementById('orcCliente'),amount=document.getElementById('creditBudgetAmountV978');if(!input||!amount)return;
 document.getElementById('creditBudgetRefreshV978').onclick=()=>creditRefreshV978(true);
 document.getElementById('creditBudgetAllV978').onclick=()=>{if(creditV978.available){try{const total=creditBudgetTotalV978();amount.value=(Math.min(creditV978.available,total??creditV978.available)/100).toFixed(2).replace('.',',');creditRenderSummaryV1002();}catch(error){document.getElementById('creditBudgetStatusV978').textContent=error.message;}}};
 amount.addEventListener('input',creditRenderSummaryV1002);
 const changed=()=>setTimeout(()=>{creditRefreshV978();creditRenderSummaryV1002();},0);input.addEventListener('change',changed);input.addEventListener('input',changed);document.getElementById('orcTelefone')?.addEventListener('input',changed);
 new MutationObserver(changed).observe(input,{attributes:true,attributeFilter:['data-customer-id-v938']});
 document.addEventListener('click',e=>{const link=e.target.closest('[data-order-customer-link-v1007]');if(link)openOrderCustomerLinkV1007(link.dataset.orderCustomerLinkV1007);if(e.target.closest('[data-open-credit-v978]'))openCreditV978();if(e.target.closest('[data-tab="orcamento"]'))changed();});
 creditRefreshV978();
}
setTimeout(mountCreditV978,0);

function creditCurrentDocumentV1002(total){
 const editing=typeof orcamentoGuardadoEmEdicao==='undefined'?null:orcamentosGuardados.find(o=>o.id===orcamentoGuardadoEmEdicao);
 if(editing?.creditAppliedV978)return editing;
 if(typeof exchangeDraftV990!=='undefined'&&exchangeDraftV990){
  if(exchangeSessionV990!==creditSessionV978()||exchangeBalanceV990===null)throw Error('Confira o saldo da troca.');
  return {exchangeV990:exchangeDraftV990,creditIntentV978:{amountCents:Math.min(total,exchangeBalanceV990,exchangeDraftV990.creditLimitCents)}};
 }
 const value=document.getElementById('creditBudgetAmountV978')?.value.trim();
 return value?{creditIntentV978:{amountCents:creditMoneyV978(value)}}:{};
}
function creditSummaryHtmlV1002(order,total){
 return creditDocumentSummaryV1002(order,total).map(row=>'<div><span>'+row.label+'</span><strong>'+(row.cents<0?'− ':'')+creditMoneyLabelV978(Math.abs(row.cents))+'</strong></div>').join('');
}
function creditRenderSummaryV1002(){
 const totalNode=document.getElementById('orcTotal');if(!totalNode?.parentElement?.parentElement)return;
 let host=document.getElementById('creditSummaryV1002');
 if(!host){host=document.createElement('div');host.id='creditSummaryV1002';host.className='stat';host.style.gridColumn='1 / -1';host.setAttribute('aria-live','polite');totalNode.parentElement.parentElement.append(host);}
 try{
  const total=creditBudgetTotalV978();if(total===null)throw Error('Confira o total do orçamento.');
  const order=creditCurrentDocumentV1002(total),rows=creditDocumentSummaryV1002(order,total);host.hidden=!rows.length;host.replaceChildren();
  for(const row of rows){const line=document.createElement('div');line.style.cssText='display:flex;justify-content:space-between;gap:12px;margin:6px 0';const label=document.createElement('span'),value=document.createElement('strong');label.textContent=row.label;value.textContent=(row.cents<0?'− ':'')+creditMoneyLabelV978(Math.abs(row.cents));line.append(label,value);host.append(line);}
 }catch(error){host.hidden=false;host.replaceChildren();host.textContent=error.message;}
}

async function creditPrepareSharedDocumentV1003(button){
 if(button.dataset.shareDocument!=='orcamento')return;
 const session=creditSessionV978();
 if(typeof exchangeDraftV990!=='undefined'&&exchangeDraftV990){
  await exchangeRefreshV990();
  if(exchangeBalanceV990===null)throw Error('Não foi possível conferir o saldo da troca. Tente Atualizar saldo da troca antes de compartilhar.');
 }
 if(document.getElementById('creditBudgetAmountV978')?.value.trim()||(typeof exchangeDraftV990!=='undefined'&&exchangeDraftV990)){
  await creditRefreshV978(true);
  if(creditV978.available===null)throw Error('Não foi possível conferir o crédito. Use Atualizar saldo antes de compartilhar.');
 }
 if(session!==creditSessionV978())throw Error('A sessão mudou. Reabra o compartilhamento.');
}

function creditSelectCustomerV1004(client,apply){
 try{
  const exchange=typeof exchangeDraftV990==='undefined'?null:exchangeDraftV990;
  if(exchange&&String(client.id)!==exchange.customerId)throw Error('Esta troca pertence a outro cliente. Escolha o cadastro original da troca.');
  apply();
 }catch(error){const status=document.getElementById('creditBudgetStatusV978');if(status)status.textContent=error.message;alert(error.message);}
}
