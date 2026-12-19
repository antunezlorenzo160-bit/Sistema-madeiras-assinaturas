// Read-only reminder: never changes receipts or sends a message automatically.
function promissoriaReminderUrl(record,link,today,now=Date.now()){
 const due=record?.parcela?.vencimento??record?.document?.vencimento;
 if(!/^\d{4}-\d{2}-\d{2}$/.test(due||'')||due>=today||!(Number.isSafeInteger(record?.chargeAmountCents)&&record.chargeAmountCents>0))return '';
 const customer=record.document.snapshot?.cliente||{};
 let phone=String(customer.telefone||'').replace(/\D/g,'');if(phone.length===10||phone.length===11)phone='55'+phone;
 if(phone.length<10||phone.length>15)phone='';
 const installment=record.parcela?' · parcela '+record.parcela.numero+'/'+record.document.parcelas.length:'';
 const message='Olá'+(customer.nome?', '+customer.nome:'')+'!\n\nPedido nº '+record.document.numeroPedido+installment+
 '\nSaldo pendente: '+valorPromissoria(record.chargeAmountCents)+'\nVenceu em: '+vencimentoDaPromissoria(due)+
 (link&&now<record.expiresAt?'\n\n👉 Consultar promissória:\n'+link:'');
 return 'https://wa.me/'+phone+'?text='+encodeURIComponent(message);
}

function promissoriaDraftCreditV1011(receipt,total,plan){
 if(!receipt||receipt.totalCents!==total)return 0;
 let credit=receipt.appliedIncomingCents||0;if(!plan)return credit;
 const parts=calcularParcelasPromissoria(plan.input.map(row=>row.percentual),total);let paid=receipt.amountCents||0;
 for(let index=0;index<parts.length;index++){
  const usedCash=Math.min(paid,parts[index]);paid-=usedCash;const usedCredit=Math.min(credit,parts[index]-usedCash);credit-=usedCredit;
  if(index+1===plan.selected.numero)return usedCredit;
 }return 0;
}

function promissoriaButton(gid){
  return '<button type="button" class="btn btn-secondary" data-promissoria-load="'+esc(gid)+'">Promissória</button>';
}

// Derive a display reference that stays the same across devices and exports.
function promissoriaNumeroPedido(gid){
  let hash=14695981039346656037n;
  for(const char of String(gid)){
    hash=BigInt.asUintN(64,(hash^BigInt(char.codePointAt(0)))*1099511628211n);
  }
  return String(10000n+hash%90000n);
}

function promissoriaSnapshot(gid, commercial, bundle){
  const itens=itensGrupoCargaV400(gid).map(linhaEntregaCarga);
  if(!itens.length||statusGrupoV392(itens).chave==='montagem')throw Error('Feche o carregamento antes de emitir a promissória.');
  const cliente=dadosClienteV407(itens), empresa=lerEmpresaDocumentoV421();
  if(!orderCustomerIdentifiedV768(cliente.nome)||!empresa.nome?.trim())throw Error('Confira o nome do cliente e da empresa no cadastro.');
  const grupos=commercial?gruposProdutosCopiaV400(itens):null;
  if(grupos?.some(group=>group.percentual===null))throw Error('Salve os percentuais de todos os produtos na cópia comercial.');
  const copia=commercial?dadosCopiaComercialV400(gid,itens,grupos):null;
  const calc=calcularFinanceiroV403(copia?.valorComercial??valorTotalOriginalCargaV402(itens),obterAjusteV403(itens,commercial?'copia':'original'));
  if(!calc.valido)throw Error('Confira os ajustes financeiros do documento escolhido.');
  const orders=bundle?.orders||[];
  const anexos=commercial&&orders.length?orders.map(order=>projectOrderCopyV771(order,orderDocCopyPhysicalV771(gid),orderDocCopyMapV771(gid))):orders;
  const totalPedidos=anexos.reduce((sum,order)=>sum+order.totalCents,0);
  const total=Math.round(calc.total*100)+totalPedidos;
  if(!Number.isSafeInteger(total)||total<=0)throw Error('O valor total da promissória precisa ser maior que zero.');
  const produtos=promissoriaLoadProducts(itens,anexos,copia);
  const transporte=dadosTransporteV414(itens);
  return {cliente,empresa,produtos,calc,totalPedidos,total,transporte:[transporte.transportadora,transporte.motorista,transporte.placa].filter(Boolean).join(' · ')};
}

function promissoriaSnapshotPedido(order){
  const pedido=orderCommercialV767({...order,status:'confirmado'},true);
  const empresa=lerEmpresaDocumentoV421();
  const cliente={...(order.dadosCliente||order.clienteDados),nome:orderCustomerLabelV768(order)};
  cliente.telefone=cliente.telefone||order.telefone||'';
  if(!orderCustomerIdentifiedV768(cliente.nome)||!empresa.nome?.trim())throw Error('Confira o nome do cliente e da empresa no cadastro.');
  if(pedido.totalCents<=0)throw Error('O valor total da promissória precisa ser maior que zero.');
  return {origem:'pedido',cliente,empresa,produtos:orderPromissoriaItems(order,pedido),calc:{subtotal:pedido.subtotalCents/100,desconto:pedido.discountCents/100,frete:0,outras:(pedido.surchargeCents||0)/100},totalPedidos:0,total:pedido.totalCents,transporte:''};
}

function promissoriaLinkPanel(dialog, source, prepare, onRecord, issuedOnly=false){
  const panel=dialog.querySelector('[data-share-panel]');
  const create=panel.querySelector('[data-create-link]'), copy=panel.querySelector('[data-copy-link]');
  const view=dialog.querySelector('[data-view-signed]'), status=panel.querySelector('[role="status"]');
  const link=panel.querySelector('input'), whatsapp=panel.querySelector('[data-promissoria-whatsapp]');
  const reminder=dialog.querySelector('[data-charge-reminder]');
  const selector=dialog.querySelector('[data-parcela-select]');
  const paymentForm=dialog.querySelector('[data-payment-form]');
  const chargePanel=dialog.querySelector('[data-charge-panel]');
  const chargeForm=chargePanel.querySelector('form'),chargeUrl=chargeForm.elements.url;
  const chargeStatus=chargePanel.querySelector('[role="status"]');
  const removeCharge=chargeForm.querySelector('[data-remove-charge]');
  const linkPaymentForm=dialog.querySelector('[data-link-payment-form]');
  const existingPayment=linkPaymentForm.elements.receipt;
  const linkPayment=linkPaymentForm.querySelector('button');
  const paymentStatus=dialog.querySelector('[data-payment-status]');
  const paymentDate=paymentForm.elements.date;
  const confirmPayment=paymentForm.querySelector('button');
  const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo'}).format(new Date());
  paymentDate.value=paymentDate.max=today;
  let paying=false;
  const showPayment=record=>{
    const payment=record?.payment;
    paymentForm.hidden=!!source.orderId||!record||!!payment;
    const matches=record?.matchingPayments??[];
    linkPaymentForm.hidden=!!source.orderId||!record||!!payment;
    existingPayment.closest('label').hidden=!matches.length;
    existingPayment.required=matches.length>0;
    existingPayment.replaceChildren(new Option('Selecione o recebimento',''),...matches.map(row=>
      new Option(vencimentoDaPromissoria(row.date)+' · '+valorPromissoria(row.amountCents)+' · ref. '+row.id.slice(-6),row.id)
    ));
    paymentStatus.textContent=payment?(payment.voided?'Recebimento anulado':'Pago em '+vencimentoDaPromissoria(payment.date))+' · '+valorPromissoria(payment.amountCents):'';
    if(record?.orderCreditCents&&!payment)paymentStatus.textContent='Já quitado no pedido ou nos pedidos incluídos '+valorPromissoria(record.orderCreditCents)+'.';
    if(record)paymentForm.querySelector('strong').textContent=valorPromissoria(record.remainingCents??record.parcela?.centavos??record.document.snapshot.total);
    chargePanel.hidden=!record?.chargeAmountCents;
    chargePanel.querySelector('strong').textContent=record?.chargeAmountCents?valorPromissoria(record.chargeAmountCents):'';
    chargeUrl.value=record?.paymentLink?.url||'';
    removeCharge.hidden=!record?.paymentLinkConfigured;
    chargeStatus.textContent=record?.paymentLink?'Link disponível para o cliente.':
      record?.paymentLinkConfigured&&record.chargeAmountCents?'O saldo mudou. Gere um link com o valor atualizado.':'';
  };
  let saved=null,busy=false;
  const company=empresaV456;
  const updateReminder=()=>{
    const date=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo'}).format(new Date());
    const url=promissoriaReminderUrl(saved,link.value,date);
    reminder.hidden=busy||paying||company!==empresaV456||!finOwnerV722()||!url;
    if(reminder.hidden){reminder.removeAttribute('href');return;}
    reminder.href=url;
  };
  reminder.onclick=event=>{updateReminder();if(reminder.hidden)event.preventDefault();};
  const load=async(action,payload={})=>{
    if(busy||paying||company!==empresaV456||!finOwnerV722())return;
    busy=true;
    updateReminder();
    chargeForm.querySelector('fieldset').disabled=true;
    whatsapp.inert=true;
    for(const button of [create,copy,view,panel.querySelector('[data-refresh-link]')])button.disabled=true;
    selector.disabled=true;
    confirmPayment.disabled=linkPayment.disabled=true;
    status.textContent='Consultando assinatura…';
    try{
      const result=await financeRequestV722({action,...source,...(saved?.document.parcelas?{parcela:Number(selector.value)}:{}),...payload},null,'assinatura-promissoria');
      if(!dialog.open||company!==empresaV456)return;
      saved=result.document?result:null;
      showPayment(saved);
      await onRecord(saved,result);
      link.value='';
      whatsapp.removeAttribute('href');
      if(saved){
        const url=new URL('/assinar-promissoria/',document.baseURI);
        url.hash=saved.token;
        link.value=url.href;
        const message=saved.document.parcelas?'Olá! Confira todas as parcelas da promissória do pedido nº ':saved.signedAt?'Olá! Consulte a promissória assinada do pedido nº ':'Olá! Confira e assine a promissória do pedido nº ';
        whatsapp.href='https://wa.me/?text='+encodeURIComponent(message+saved.document.numeroPedido+'.\n\n👉 Abrir promissória:\n'+url.href);
      }
      const expired=saved&&Date.now()>=saved.expiresAt;
      const vencimento=saved?vencimentoDaPromissoria(saved.parcela?.vencimento??saved.document.vencimento):'';
      const validade=saved&&!expired?' Link válido até '+new Date(saved.expiresAt).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'short',timeStyle:'short'})+'.':'';
      status.textContent=(expired?'Link expirado. Renove para enviar novamente.':saved?.signedAt?'Promissória assinada.':saved?'Aguardando assinatura para '+valorPromissoria(saved.parcela?.centavos??saved.document.snapshot.total)+' com vencimento em '+vencimento+'.':'Gere o link depois de conferir o valor e o vencimento.')+validade;
      return result;
    }catch(error){
      if(saved?.parcela)selector.value=String(saved.parcela.numero);
      status.textContent=error.message;
      if(action==='save-payment-link')chargeStatus.textContent=error.message;
      dialog.querySelector('[data-record-status]').textContent=error.message;
    }
    finally{
      busy=false;
      updateReminder();
      chargeForm.querySelector('fieldset').disabled=false;
      const active=saved&&Date.now()<saved.expiresAt;
      const shareable=active&&!!link.value;
      link.parentElement.hidden=!shareable;
      copy.hidden=!shareable;
      whatsapp.hidden=!shareable;
      whatsapp.inert=!shareable;
      view.hidden=!saved;
      selector.disabled=false;
      confirmPayment.disabled=linkPayment.disabled=false;
      create.hidden=!!active||issuedOnly&&!saved;
      create.textContent=saved?'Renovar link':'Gerar link de assinatura';
      for(const button of [create,copy,view,panel.querySelector('[data-refresh-link]')])button.disabled=false;
    }
  };
  chargeForm.onsubmit=event=>{
    event.preventDefault();
    if(saved?.chargeAmountCents)load('save-payment-link',{paymentUrl:chargeUrl.value.trim(),amountCents:saved.chargeAmountCents});
  };
  removeCharge.onclick=async()=>{
    if(await load('save-payment-link',{paymentUrl:null}))chargeStatus.textContent='Link removido.';
  };
  const savePayment=async(action,payload,message)=>{
    if(!saved||saved.payment||busy||paying||company!==empresaV456||!finOwnerV722()||!window.confirm(message))return;
    paying=true;
    updateReminder();
    selector.disabled=confirmPayment.disabled=linkPayment.disabled=true;
    paymentStatus.textContent=action==='link-payment'?'Vinculando recebimento…':'Registrando recebimento…';
    try{
      const result=await financeRequestV722({action,...source,...payload,
        ...(saved.parcela?{parcela:saved.parcela.numero}:{})},null,'assinatura-promissoria');
      if(!dialog.open||company!==empresaV456)return;
      Object.assign(saved,result);
      showPayment(saved);
      await onRecord(saved);
      view.hidden=false;
    }catch(error){paymentStatus.textContent=error.message;}
    finally{paying=false;updateReminder();selector.disabled=confirmPayment.disabled=linkPayment.disabled=false;}
  };
  paymentForm.onsubmit=event=>{
    event.preventDefault();
    if(!saved)return;
    const amount=saved.remainingCents??saved.parcela?.centavos??saved.document.snapshot.total;
    savePayment('confirm-payment',{date:paymentDate.value,acknowledged:true,amountCents:amount},
      'Confirma o recebimento de '+valorPromissoria(amount)+' em '+vencimentoDaPromissoria(paymentDate.value)+'? Prossiga somente se este valor ainda não foi lançado no caixa.');
  };
  linkPaymentForm.onsubmit=async event=>{
    event.preventDefault();
    if(!saved||saved.payment||busy||paying||company!==empresaV456||!finOwnerV722())return;
    if(!saved.matchingPayments?.length){
      const result=await load('owner-read');
      if(!result||!dialog.open||result.payment)return;
      if(result.matchingPayments?.length){existingPayment.focus();return;}
      paymentStatus.textContent='Nenhum recebimento registrado para este carregamento com o valor desta promissória. Ela continua pendente.';
      return;
    }
    const receipt=saved?.matchingPayments?.find(row=>row.id===existingPayment.value);
    if(receipt)savePayment('link-payment',{paymentId:receipt.id},
      'Vincular o recebimento de '+valorPromissoria(receipt.amountCents)+' em '+vencimentoDaPromissoria(receipt.date)+' a esta promissória? O caixa fica com o lançamento existente.');
  };
  panel.addEventListener('toggle',()=>{if(panel.open)load('owner-read');});
  panel.querySelector('[data-refresh-link]').onclick=()=>load('owner-read');
  create.onclick=()=>{
    const payload=saved?{}:prepare();
    if(payload)load('create',payload);
  };
  copy.onclick=async()=>{
    try{await navigator.clipboard.writeText(link.value);status.textContent='Link copiado.';}
    catch{link.focus();link.select();status.textContent='Copie o link selecionado.';}
  };
  return (action='owner-read',payload)=>load(action,payload);
}

function promissoriaParcelas(form,selector){
  const toggle=form.elements.parcelado, rows=form.querySelector('[data-parcela-rows]');
  const add=form.querySelector('[data-parcela-add]');
  const append=()=>{
    const row=document.createElement('fieldset');
    row.innerHTML='<legend></legend><label>Percentual (%) <input type="text" inputmode="decimal" maxlength="6" data-percentual></label><label>Vencimento <input type="date" data-vencimento></label><button type="button" class="btn btn-secondary">Remover parcela</button>';
    row.querySelector('button').onclick=()=>{row.remove();update();};
    rows.append(row);
  };
  const update=()=>{
    const enabled=toggle.checked;
    rows.parentElement.hidden=!enabled;
    form.elements.vencimento.disabled=enabled;
    form.elements.vencimento.closest('label').hidden=enabled;
    const children=[...rows.children];
    children.forEach((row,index)=>{
      row.disabled=!enabled;
      row.querySelector('legend').textContent='Parcela '+(index+1);
      row.querySelector('button').hidden=children.length<=2;
    });
    add.disabled=children.length>=12;
    const selected=selector.value;
    selector.replaceChildren(...children.map((_,i)=>new Option('Parcela '+(i+1)+'/'+children.length,String(i+1))));
    selector.value=selected&&Number(selected)<=children.length?selected:'1';
    selector.closest('label').hidden=!enabled;
    form.dispatchEvent(new Event('input',{bubbles:true}));
  };
  append();append();
  toggle.onchange=update;
  add.onclick=()=>{if(rows.children.length<12){append();update();}};
  update();
  return total=>{
    if(!toggle.checked)return null;
    const input=[...rows.children].map(row=>({percentual:row.querySelector('[data-percentual]').value,vencimento:row.querySelector('[data-vencimento]').value}));
    rows.querySelectorAll('output').forEach(output=>{output.textContent='';});
    const centavos=calcularParcelasPromissoria(input.map(row=>row.percentual),total);
    input.forEach((row,i)=>{
      let output=rows.children[i].querySelector('output');
      if(!output){output=document.createElement('output');rows.children[i].append(output);}
      output.textContent=valorPromissoria(centavos[i]);
    });
    if(input.some(row=>!row.vencimento))throw new Error('Informe o vencimento de cada parcela.');
    const index=Number(selector.value)-1;
    return {input,selected:{...input[index],centavos:centavos[index],numero:index+1,quantidade:input.length}};
  };
}

async function promissoriaOpen(gid, orderId, issuedOnly=false){
  if(!finOwnerV722()||document.querySelector('.promissoria-dialog'))return;
  const company=empresaV456;
  const source=orderId?{orderId}:{loadId:gid};
  const numeroPedido=promissoriaNumeroPedido(orderId||gid);
  const emissao=new Date().toLocaleDateString('pt-BR');
  const dialog=document.createElement('dialog');
  dialog.className='promissoria-dialog';
  dialog.style.cssText='width:min(800px,94vw);max-height:90vh;overflow:auto;background:white;color:#16231b;padding:16px;border:1px solid #355845;border-radius:8px';
  dialog.setAttribute('aria-label','Promissória');
  dialog.innerHTML=`<style>${promissoriaCss}
    .promissoria-dialog :is(label,legend,summary,p){color:#16231b!important;text-shadow:none!important}
    .promissoria-dialog label{display:grid;gap:5px;margin:0 0 12px;font-size:15px;font-weight:650;line-height:1.4}
    .promissoria-dialog :is(legend,summary){font-weight:650}
    .promissoria-dialog label:has(input[type=checkbox]){display:flex;align-items:center}
    .promissoria-dialog input[type=checkbox]{width:auto}
    .promissoria-dialog fieldset{margin:0 0 10px;border:1px solid #788b7e;border-radius:6px}
    .promissoria-dialog [hidden]{display:none!important}
    .promissoria-dialog [data-charge-reminder]:not([hidden]){display:flex;align-items:center;width:fit-content;max-width:100%;box-sizing:border-box;white-space:normal;overflow-wrap:anywhere;margin:12px 0 16px;text-decoration:none}
    .promissoria-actions{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}
    </style><h3>Promissória</h3>
    <p data-record-status role="status">Consultando promissória…</p>
    <form hidden>
      <label ${orderId?'hidden':''}>Usar valores de <select name="origem"><option value="original">Carregamento original</option><option value="copia">Cópia comercial</option></select></label>
      <label><input type="checkbox" name="parcelado"> Parcelar por percentual</label>
      <label>Vencimento <input type="date" name="vencimento" required></label>
      <div hidden>
        <p>Informe percentuais que somem 100%. Cada parcela tem seu vencimento. O cliente acessa todas pelo mesmo link.</p>
        <div data-parcela-rows></div>
        <button type="button" class="btn btn-secondary" data-parcela-add>Adicionar parcela</button>
      </div>
      <label>Local de emissão e pagamento <input name="local" type="text" maxlength="120" required></label>
      <div class="promissoria-actions">
        <button class="btn btn-primary" type="submit" disabled>Salvar PDF</button>
      </div>
      <p>Na impressão, escolha Salvar como PDF. Para o cliente assinar à distância, gere o link em Enviar ao cliente.</p>
      <p role="status"></p>
    </form>
    <label hidden>Parcela da promissória <select data-parcela-select></select></label>
    <a class="btn btn-primary" data-charge-reminder target="_blank" rel="noopener noreferrer" hidden>Cobrar pelo WhatsApp</a>
    <details data-share-panel>
      <summary>Enviar ao cliente</summary>
      <div class="promissoria-actions">
        <button class="btn btn-primary" type="button" data-create-link disabled>Gerar link de assinatura</button>
        <button class="btn btn-secondary" type="button" data-copy-link hidden>Copiar link</button>
        <a class="btn btn-secondary" data-promissoria-whatsapp target="_blank" rel="noopener noreferrer" hidden>Enviar link pelo WhatsApp</a>
        <button class="btn btn-secondary" type="button" data-refresh-link>Consultar assinatura</button>
      </div>
      <label hidden>Link para o cliente <input type="url" readonly></label>
      <p role="status"></p>
    </details>
    <details data-charge-panel hidden>
      <summary>Link de pagamento</summary>
      <p>Valor da cobrança <strong></strong></p>
      <p>Gere o link no seu banco ou serviço de pagamentos com esse valor e cole abaixo.</p>
      <form>
        <fieldset>
          <label>Link de cobrança <input name="url" type="url" maxlength="2048" placeholder="https://" required></label>
          <button type="submit" class="btn btn-primary">Salvar link de pagamento</button>
          <button type="button" class="btn btn-secondary" data-remove-charge hidden>Remover link</button>
        </fieldset>
      </form>
      <p role="status"></p>
    </details>
    <form data-payment-form hidden>
      <p>Valor a receber <strong></strong></p>
      <label>Data do recebimento <input type="date" name="date" required></label>
      <button class="btn btn-primary" type="submit">Confirmar pagamento</button>
    </form>
    <form data-link-payment-form hidden>
      <label>Recebimento já registrado <select name="receipt" required></select></label>
      <button class="btn btn-secondary" type="submit">Vincular recebimento existente</button>
    </form>
    <p data-payment-status role="status"></p>
    <div class="promissoria-actions">
      <button class="btn btn-primary" type="button" data-view-signed hidden>Salvar PDF assinado</button>
      ${orderId?'<button class="btn btn-primary" type="button" data-order-payment hidden>Confirmar pago</button>':''}
      <button class="btn btn-secondary" type="button" data-close>Fechar</button>
    </div>
    <div data-preview></div>`;
  document.body.append(dialog);
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  dialog.querySelector('[data-close]').onclick=()=>dialog.close();
  dialog.showModal();
  const form=dialog.querySelector('form:not([data-payment-form])'),fields=form.elements,status=form.querySelector('[role="status"]');
  const preview=dialog.querySelector('[data-preview]'),submit=form.querySelector('[type="submit"]');
  const empresa=lerEmpresaDocumentoV421();
  fields.local.value=[empresa.cidade,empresa.uf].filter(Boolean).join(' / ');
  const recordStatus=dialog.querySelector('[data-record-status]');
  const signedPdf=dialog.querySelector('[data-view-signed]');
  const orderPayment=dialog.querySelector('[data-order-payment]');
  const selector=dialog.querySelector('[data-parcela-select]');
  const draftPlan=promissoriaParcelas(form,selector);
  let bundle,draftReceipt,draftCredit,ready=false,shown='',snapshot,recordAtual=null,plan=null,loadingOrders=false;
  const render=()=>{
    if(!ready||recordAtual||company!==empresaV456||!finOwnerV722())return;
    try{
      if(orderId){
        const order=orcamentosGuardados.find(row=>String(row.id)===orderId);
        if(!order||order.excluido||!['confirmado','entregue'].includes(order.status))throw Error('Abra um pedido confirmado ou entregue.');
        if(offlineOps().some(op=>op.nome===COL.orcamentosGuardados))throw Error('Aguarde a sincronização dos pedidos antes de continuar.');
        snapshot=promissoriaSnapshotPedido(order);
      }else{
        const commercial=fields.origem.value==='copia';
        const card=document.querySelector('[data-v399-grupo="'+CSS.escape(String(gid))+'"]');
        if(clientePendenteV407(gid)||financeiroPendenteV403(gid,fields.origem.value)||
          card?.querySelector('.v414-transporte-form[data-pendente="1"]')||
          (commercial&&card?.querySelector('.v400-copia-box[data-pendente="1"]')))throw Error('Salve as alterações do carregamento antes de continuar.');
        snapshot=promissoriaSnapshot(gid,commercial,bundle);
      }
      shown=JSON.stringify(snapshot);
      plan=draftPlan(snapshot.total);
      const received=orderId?(draftReceipt?.totalCents===snapshot.total?draftReceipt:null):draftCredit;
      const credit=orderId?(received?.amountCents||0):received?.totalCents===snapshot.totalPedidos?received.amountCents:0;
      const payment=credit===snapshot.total?{date:received.date}:null;
      preview.innerHTML=promissoriaSheet(numeroPedido,snapshot,fields.vencimento.value,fields.local.value.trim(),emissao,plan?.selected,payment,credit,orderId?promissoriaDraftCreditV1011(received,snapshot.total,plan):0);
      submit.disabled=false;
      status.textContent='';
    }catch(error){
      preview.replaceChildren();
      submit.disabled=true;
      status.textContent=error.message;
    }
  };
  const prepare=()=>{
    if(recordAtual)return null;
    if(!form.reportValidity())return null;
    const before=shown;
    render();
    if(submit.disabled||!ready||company!==empresaV456)return null;
    if(before!==shown){
      status.textContent='Os dados mudaram. Confira o documento atualizado antes de gerar o link.';
      return null;
    }
    return {numeroPedido,snapshot,vencimento:plan?.input[0].vencimento??fields.vencimento.value,local:fields.local.value.trim(),...(plan?{parcelas:plan.input,parcela:plan.selected.numero}:{})};
  };
  const refresh=promissoriaLinkPanel(dialog,source,prepare,async (record,result)=>{
    recordStatus.textContent='';
    if(orderPayment){
      const receipt=result?.orderReceipt;
      orderPayment.hidden=!!record?.payment||!!receipt&&(receipt.balanceCents===0||receipt.amountCents===receipt.totalCents);
      if(!record&&orderPayment.hidden)recordStatus.textContent=receipt?.returnedCents?'Pedido sem saldo a receber após a devolução.':'Pedido pago. Recebimento registrado no caixa.';
    }
    if(record){
      recordAtual=record;
      form.hidden=true;
      dialog.querySelector('h3').textContent=record.signedAt?'Promissória assinada':record.document.parcelas?'Promissórias parceladas':issuedOnly?'Promissória do carregamento':'Promissória';
      recordStatus.textContent=record.signedAt?'Assinatura recebida em '+new Date(record.signedAt).toLocaleString('pt-BR')+'.':record.document.parcelas?'Aguardando assinatura desta parcela.':'Aguardando assinatura.';
      signedPdf.textContent=record.signedAt?'Salvar PDF assinado':record.document.parcelas?'Salvar PDF da parcela':'Salvar PDF';
      if(record.document.parcelas){
        const parcelas=record.document.parcelas;
        selector.closest('label').hidden=false;
        selector.replaceChildren(...parcelas.map(row=>new Option(
          'Parcela '+row.numero+'/'+parcelas.length+' · '+row.percentual.toLocaleString('pt-BR')+'% · '+valorPromissoria(row.centavos),String(row.numero)
        )));
        selector.value=String(record.parcela.numero);
      }
      const {numeroPedido,snapshot,vencimento,local,emissao}=record.document;
      preview.innerHTML=promissoriaSheet(numeroPedido,snapshot,vencimento,local,emissao,record.parcela?{...record.parcela,quantidade:record.document.parcelas.length}:null,record.payment,record.orderCreditCents,record.issuedCreditCentsV1011||0);
      const image=preview.querySelector('.promissoria-sign img');
      if(record.signedAt){image.src=record.signature;image.hidden=false;}
      return;
    }
    if(issuedOnly){recordStatus.textContent='A promissória do carregamento não foi encontrada.';return;}
    draftReceipt=result?.orderReceipt;
    draftCredit=result?.orderCredit;
    if(ready){render();return;}
    if(loadingOrders)return;
    loadingOrders=true;
    status.textContent=orderId?'Conferindo o pedido…':'Conferindo os pedidos incluídos…';
    form.hidden=false;
    try{
      const result=orderId?null:await orderDocEnsureV767(gid);
      if(!dialog.open||recordAtual||company!==empresaV456||!finOwnerV722())return;
      bundle=result?.bundle;
      ready=true;
      render();
    }catch(error){status.textContent=error.message;}
    finally{loadingOrders=false;}
  },issuedOnly);
  signedPdf.onclick=async()=>{
    if(!recordAtual||company!==empresaV456||!finOwnerV722())return;
    if(recordAtual.payment&&!recordAtual.payment.voided&&!await refresh())return;
    if(!dialog.open||company!==empresaV456||!finOwnerV722())return;
    promissoriaPrint(dialog,preview.firstElementChild,recordAtual.document.numeroPedido,recordStatus);
  };
  selector.onchange=()=>recordAtual?refresh():render();
  form.addEventListener('input',render);
  form.onsubmit=async event=>{
    event.preventDefault();
    if(!ready||recordAtual||company!==empresaV456||!finOwnerV722())return;
    const payload=prepare();
    if(payload&&await refresh('create',payload)&&dialog.open&&company===empresaV456)await signedPdf.onclick();
  };
  if(orderPayment)orderPayment.onclick=()=>{
    if(selector.disabled)return;
    if(!recordAtual&&fields.parcelado.checked){
      status.textContent='Salve o PDF ou gere o link para salvar as parcelas antes de confirmar o pagamento.';
      return;
    }
    openOrderReceipt(orderId,recordAtual?.parcela?.numero,()=>{
      if(dialog.open&&company===empresaV456)return refresh();
    });
  };
  await refresh();
}

async function openOrderReceipt(orderId,parcela,onPaid){
  if(!finOwnerV722()||document.querySelector('.order-receipt-dialog'))return;
  const dialog=document.createElement('dialog');
  dialog.className='order-receipt-dialog';
  dialog.style.cssText='width:min(480px,92vw);padding:16px;background:#fff;color:#16231b;border:1px solid #355845;border-radius:8px';
  dialog.innerHTML=`<style>
    .order-receipt-dialog label{display:block;margin:0 0 12px;color:#16231b!important;text-shadow:none!important;font-size:16px;font-weight:650;line-height:1.4}
    .order-receipt-dialog .receipt-acknowledgment{display:flex;align-items:flex-start;gap:10px;padding:10px;background:#edf2ee;border-radius:6px}
    .order-receipt-dialog .receipt-acknowledgment input{flex:0 0 auto;width:20px;height:20px;margin:2px 0 0;accent-color:#154423}
  </style><h3>${parcela?'Recebimento da parcela '+parcela:'Recebimento do pedido'}</h3>
    <p role="status">Consultando o saldo…</p>
    <form hidden>
      <label>Data do recebimento <input name="date" type="date" required></label>
      <label class="receipt-acknowledgment"><input name="acknowledged" type="checkbox" required><span>O valor já foi recebido e ainda não foi lançado no caixa.</span></label>
      <button type="submit" class="btn btn-primary">Confirmar pago</button>
    </form>
    <button type="button" class="btn btn-secondary" data-close>Fechar</button>`;
  document.body.append(dialog);
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  dialog.querySelector('[data-close]').onclick=()=>dialog.close();
  dialog.showModal();
  const form=dialog.querySelector('form'),status=dialog.querySelector('[role="status"]'),submit=form.querySelector('button');
  form.elements.date.value=form.elements.date.max=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo'}).format(new Date());
  let remaining=0;
  const display=result=>{
    remaining=result.balanceCents??(result.amountCents-result.paidCents);
    status.textContent=result.returnedCents?'Devolução abatida: '+valorPromissoria(result.returnedCents)+' · Saldo a receber: '+valorPromissoria(remaining):remaining?'Saldo a receber '+valorPromissoria(remaining)+'.':(parcela?'Parcela paga.':'Pedido pago.')+' Recebimento registrado no caixa.';
    form.hidden=!remaining;
  };
  form.onsubmit=async event=>{
    event.preventDefault();
    if(submit.disabled||!remaining)return;
    submit.disabled=true;
    try{
      const result=await financeRequestV722({action:'order-paid',orderId,parcela,amountCents:remaining,date:form.elements.date.value,acknowledged:form.elements.acknowledged.checked},null,'assinatura-promissoria');
      if(dialog.open)display(result);
      if(result.balanceCents===0||result.paidCents===result.amountCents)await onPaid();
    }catch(error){status.textContent=error.message;}
    finally{submit.disabled=false;}
  };
  try{
    if(offlineOps().some(op=>op.nome===COL.orcamentosGuardados))throw Error('Aguarde a sincronização dos pedidos.');
    const result=await financeRequestV722({action:'order-payment-read',orderId,parcela},null,'assinatura-promissoria');
    if(dialog.open)display(result);
  }catch(error){status.textContent=error.message;}
}

function chooseIssuedLoadNote(notes){
  if(notes.length===1){promissoriaOpen(notes[0].loadId,undefined,true);return;}
  const dialog=document.createElement('dialog');
  dialog.className='promissoria-dialog';
  dialog.style.cssText='width:min(480px,92vw);padding:16px;background:#fff;color:#16231b;border:1px solid #355845;border-radius:8px';
  dialog.innerHTML=`<form><h3>Promissórias dos carregamentos</h3>
    <label style="color:#16231b!important">Promissória emitida <select required></select></label>
    <div class="row-actions"><button type="submit" class="btn btn-primary">Abrir promissória</button>
    <button type="button" class="btn btn-secondary">Fechar</button></div></form>`;
  const form=dialog.querySelector('form'),select=form.querySelector('select');
  select.append(...notes.map(note=>new Option('Pedido nº '+note.numeroPedido+' · '+note.emissao,note.loadId)));
  form.onsubmit=event=>{event.preventDefault();const loadId=select.value;dialog.close();dialog.remove();promissoriaOpen(loadId,undefined,true);};
  form.querySelector('[type="button"]').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  document.body.append(dialog);
  dialog.showModal();
}

async function openOrderPromissoria(button){
  if(button.disabled||!finOwnerV722()||document.querySelector('.promissoria-dialog'))return;
  const {promissoriaOrder:orderId}=button.dataset,company=empresaV456;
  button.disabled=true;
  try{
    const result=await financeRequestV722({action:'resolve-order-promissoria',orderId},null,'assinatura-promissoria');
    if(company!==empresaV456||!finOwnerV722()||document.querySelector('.promissoria-dialog'))return;
    if(result.notes.length)chooseIssuedLoadNote(result.notes);
    else await promissoriaOpen(undefined,orderId);
  }catch(error){if(company===empresaV456)alert(error.message);}
  finally{button.disabled=false;}
}

document.addEventListener('click',event=>{
  const button=event.target.closest('[data-promissoria-load],[data-promissoria-order]');
  if(button?.dataset.promissoriaOrder)openOrderPromissoria(button);
  else if(button)promissoriaOpen(button.dataset.promissoriaLoad);
});

