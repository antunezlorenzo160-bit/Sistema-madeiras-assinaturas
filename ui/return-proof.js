function returnReceiptPrintTextV981(text,settlementLines){return [String(lerEmpresaDocumentoV421().nome||'').trim(),text,...settlementLines].filter(Boolean).join('\n');}
function mountReturnProofV980(host,receipt,request){
 const money=n=>(n/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}),origin=receipt.kind==='order'?'pedido':'carregamento';
 const box=document.createElement('section');box.className='return-line-v970';box.setAttribute('aria-live','polite');host.append(box);
 const state={lines:['Acertos ainda não conferidos. Consulte o saldo atualizado.']},add=(parent,tag,text)=>{const n=document.createElement(tag);n.textContent=text;parent.append(n);return n;};let ticket=0,rendered=false,refreshError=null;
 async function refresh(){
  if(box.isConnected===false)return;const version=++ticket;if(!rendered){box.replaceChildren();add(box,'p','Conferindo acertos do '+origin+'…');}
  try{
   const {summary,exchange,presentation}=await request({action:'settlement',id:receipt.id});if(version!==ticket||box.isConnected===false)return;
   box.replaceChildren();rendered=true;refreshError=null;add(box,'h4','Acertos do '+origin+' de origem');add(box,'strong',summary.status);
   state.presentation=presentation;if(presentation?.unpaid){const note=add(box,'p',presentation.note);}
   const lines=['Acertos do '+origin+' de origem: '+summary.status];
   if(summary.availableCents!==null){lines.push('Dinheiro já devolvido: '+money(summary.refundCents),'Crédito usado em outros pedidos: '+money(summary.appliedCents),'Crédito ainda disponível: '+money(summary.availableCents));for(const text of lines.slice(1))add(box,'p',text);}
   for(const event of summary.events){const text=(event.type==='refund'?'Dinheiro devolvido':'Crédito usado')+' · '+money(event.amountCents)+' · '+event.date.split('-').reverse().join('/')+(event.method?' · '+({pix:'Pix',cash:'Dinheiro',transfer:'Transferência'})[event.method]:'');add(box,'p',text);lines.push(text);}
   if(exchange){
    const exchangeStart=host.querySelector?.('[data-exchange-start-v990]');if(exchangeStart)exchangeStart.hidden=true;
    const heading=host.querySelector?.('h3');if(heading)heading.textContent='Comprovante de troca';
    add(box,'h4','Troca de materiais confirmada');const exchangeLines=['Pedido substituto: '+exchange.orderId,'Material devolvido nesta troca: '+money(exchange.materialCents),...(exchange.servicesCents?['Serviços devolvidos nesta troca: '+money(exchange.servicesCents)]:[]),'Dívida original abatida: '+money(exchange.debtReductionCents),'Total dos substitutos: '+money(exchange.replacementCents),'Crédito usado nesta troca: '+money(exchange.appliedCents),'Diferença a pagar na confirmação: '+money(exchange.differenceCents),...(exchange.balanceCents!==null?['Saldo atual do pedido substituto: '+money(exchange.balanceCents)]:[])];
    for(const text of exchangeLines)add(box,'p',text);lines.push('TROCA DE MATERIAIS',...exchangeLines,'Materiais devolvidos:');
    for(const item of exchange.returned)lines.push(item.description+' · '+item.quantity+' '+item.unit);
    lines.push('Materiais substitutos:');
    for(const item of exchange.items){const text=String(item.madeira||item.especie||item.produto||'Material')+' · '+(item.vendaFechadaM3?Number(item.volume||item.volumeFechado).toLocaleString('pt-BR')+' m³ · Volume fechado':item.quantidade+(item.tipoMedida==='unidade'?' un.':' pç'))+' · '+[item.espessura?item.espessura+' cm esp.':'',item.largura?item.largura+' cm larg.':item.vendaFechadaM3?'largura mista':'',item.comprimento?item.comprimento+' m':''].filter(Boolean).join(' · ');add(box,'p',text);lines.push(text);}
    const open=add(box,'button','Abrir pedido da troca');open.type='button';open.className='btn btn-secondary';open.onclick=()=>window.__smCrmCoreV913.openDocument(exchange.orderId);
   }
   const note='Os acertos acima pertencem ao '+origin+' e podem incluir outras devoluções desse documento.';add(box,'small',note);state.lines=[...lines,note];
  }catch(error){if(version===ticket&&box.isConnected!==false){if(!rendered){box.replaceChildren();refreshError=null;}if(!refreshError)refreshError=add(box,'p','');refreshError.textContent='Acerto a conferir: '+error.message;state.lines=['Acerto a conferir. Consulte o saldo atualizado.'];}}
 }
 window.__smReturnProofRefreshV980=refresh;state.ready=refresh();
 state.share=async()=>{
  if(document.getElementById('returnProofDialogV980'))return;
  const dialog=document.createElement('dialog');dialog.id='returnProofDialogV980';dialog.style.cssText='width:min(480px,90vw);max-height:85vh;overflow:auto;padding:20px;background:var(--panel,#18392d);color:inherit;border-radius:14px';
  add(dialog,'h3','Compartilhar comprovante');add(dialog,'p','O mesmo link preserva a cópia enviada. Atualize a cópia para incluir novos acertos. O link funciona até ser desativado.');
  const status=add(dialog,'p','Preparando link…'),field=document.createElement('input');field.type='url';field.readOnly=true;field.setAttribute('aria-label','Link do comprovante');field.style.width='100%';dialog.append(field);
  const primary=add(dialog,'div','');primary.className='share-primary-v983';
  const options=add(dialog,'details','');options.className='share-options-v983';add(options,'summary','Opções do link');const secondary=add(options,'div','');secondary.className='share-options-actions-v983';
  let current=null,busy=false,closed=false,checkButton=null;const controls=[];
  const localStatus=add(secondary,'p','');localStatus.setAttribute('role','status');localStatus.setAttribute('aria-live','polite');status.setAttribute('role','status');
  const report=text=>{status.textContent=text;localStatus.textContent=text;};
  const button=(text,fn,parent=primary)=>{const n=add(parent,'button',text);n.type='button';n.className='btn btn-secondary';n.onclick=fn;return n;};
  const open=add(primary,'a','Abrir comprovante'),wa=add(primary,'a','Enviar pelo WhatsApp');for(const a of [open,wa]){a.target='_blank';a.rel='noopener noreferrer';a.className='btn btn-secondary';a.hidden=true;}
  function lock(){for(const b of controls)b.disabled=busy||!current||current.disabled;if(checkButton)checkButton.disabled=busy;}
  async function send(mode,checking=false){if(busy)return;busy=true;report(checking?'Conferindo link…':mode==='update'?'Atualizando cópia…':mode==='disable'?'Desativando link…':'Preparando link…');lock();try{const result=await request({action:'proof-link',id:receipt.id,mode,companyName:String(lerEmpresaDocumentoV421().nome||''),...(mode==='reuse'?{}:{revision:current.revision})});if(closed)return;current=result;const url=new URL('/documento-compartilhado/',document.baseURI);url.hash=result.token;field.value=url.href;open.href=url.href;wa.href='https://wa.me/?text='+encodeURIComponent('Comprovante de devolução\n\n'+url.href);open.hidden=wa.hidden=result.disabled;report(result.disabled?(checking?'Link conferido: está desativado.':'Link desativado.'):(checking?'Link conferido: ativo. Cópia disponível · ':'Cópia disponível · ')+new Date(result.updatedAt).toLocaleString('pt-BR'));}catch(error){if(!closed)report(error.message+' Use Conferir link em Opções do link antes de repetir.');}finally{busy=false;lock();}}
  controls.push(button('Copiar link',async()=>{try{await navigator.clipboard.writeText(field.value);report('Link copiado.');}catch{field.focus();field.select();report('Copie o endereço selecionado.');}}));
  controls.push(button('Atualizar cópia',()=>{if(confirm('Atualizar a cópia deste mesmo link com os acertos confirmados agora?'))send('update');},secondary));
  const disable=button('Desativar link',()=>{if(confirm('Desativar o acesso ao comprovante por este link?'))send('disable');},secondary);disable.className+=' share-danger-v983';controls.push(disable);
  checkButton=button('Conferir link',()=>send('reuse',true),secondary);secondary.append(localStatus);button('Fechar',()=>dialog.close(),dialog);dialog.addEventListener('close',()=>{closed=true;dialog.remove();},{once:true});document.body.append(dialog);dialog.showModal();lock();await send('reuse');
 };
 return state;
}
window.addEventListener('sm-credit-settled-v980',()=>window.__smReturnProofRefreshV980?.());
