// STOCK_CONFERENCE_FEEDBACK_V1050 — DOM feedback; never drops or reorders queue entries.
const stockNoticesV1050=new Map();let stockNoticeScheduledV1050=false;
function stockFeedbackRenderV1050(){
 stockNoticeScheduledV1050=false;
 const controls=[...document.querySelectorAll('button[data-html-click-arg0]')].filter(button=>/conferirEDarBaixaCargaV388|darBaixaCargaPelaPlanilhaV392/.test(button.getAttribute('onclick')||''));
 for(const button of controls){
  const gid=button.dataset.htmlClickArg0,state=stockNoticesV1050.get(gid);if(!state)continue;
  let box=[...button.parentElement.children].find(node=>node.dataset?.stockNoticeV1050===gid);
  if(!box){box=document.createElement('p');box.className='note no-print';box.dataset.stockNoticeV1050=gid;box.setAttribute('role','status');box.setAttribute('aria-live','polite');button.parentElement.append(box);}
  if(box.textContent!==state.message)box.textContent=state.message;
 }
}
function stockFeedbackShowV1050(gid,message,phase='info',details=''){
 stockNoticesV1050.set(String(gid),{message:String(message),phase,details:String(details)});
 let box=document.getElementById('stockConferenceNoticeV1050');
 if(!box){box=document.createElement('section');box.id='stockConferenceNoticeV1050';box.className='card no-print';box.style.cssText='position:fixed;bottom:12px;left:12px;right:12px;z-index:1100;max-height:34dvh;overflow:auto;max-width:680px;margin:auto;padding:12px;background:var(--panel,#17211d);color:var(--text,#fff);border:1px solid var(--line,#6c967b)';box.setAttribute('role','status');box.setAttribute('aria-live','polite');document.body.append(box);}
 box.dataset.loadId=String(gid);box.dataset.phase=phase;box.hidden=false;box.replaceChildren();
 const title=document.createElement('strong');title.textContent='Conferência do carregamento';
 const text=document.createElement('p');text.textContent=String(message);text.style.margin='8px 0';box.append(title,text);
 if(details){const more=document.createElement('details'),summary=document.createElement('summary'),pre=document.createElement('pre');summary.textContent='Detalhes do envio';pre.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere';pre.textContent=String(details);more.append(summary,pre);box.append(more);}
 const actions=document.createElement('div');actions.className='row-actions';
 if(phase==='blocked'||phase==='refused'){
  const retry=document.createElement('button');retry.type='button';retry.className='btn btn-secondary';retry.textContent=phase==='refused'?'Reavaliar esta conferência':'Tentar enviar pendências';retry.onclick=async()=>{retry.disabled=true;try{await window.__smRetryStockConferenceV1050?.(String(gid));}finally{if(retry.isConnected)retry.disabled=false;}};actions.append(retry);
 }
 const close=document.createElement('button');close.type='button';close.className='btn btn-secondary';close.textContent='Fechar aviso';close.onclick=()=>{box.hidden=true;};actions.append(close);box.append(actions);stockFeedbackRenderV1050();
}
function stockFeedbackConfirmV1050(gid,items,closed){
 return new Promise(resolve=>{
  const before=document.activeElement,dialog=document.createElement('dialog'),form=document.createElement('form');dialog.className='pedido-confirmacao-v1039 stock-confirmacao-v1050';dialog.setAttribute('aria-modal','true');dialog.setAttribute('aria-label','Confirmar baixa do carregamento');
  const title=document.createElement('h2');title.textContent='Confirmar baixa';
  const volume=items.reduce((sum,row)=>sum+Number(row.volume||0),0),text=document.createElement('p');text.textContent=items.reduce((sum,row)=>sum+Number(row.quantidade||0),0)+' peça(s) • '+volume.toLocaleString('pt-BR',{minimumFractionDigits:4,maximumFractionDigits:9})+' m³.';
  const note=document.createElement('p');note.textContent=closed?'A parte escolhida como m³ fechado será descontada pelo volume das peças, sem ajuste automático de falta.':'Confirme que estas peças foram carregadas e conferidas. A diferença será ajustada ao sincronizar, sem gerar outra compra.';
  const actions=document.createElement('div');actions.className='pedido-confirmacao-acoes-v1039';
  const cancel=document.createElement('button');cancel.type='button';cancel.textContent='Cancelar';
  const accept=document.createElement('button');accept.type='submit';accept.textContent='Confirmar baixa';actions.append(cancel,accept);form.append(title,text,note,actions);dialog.append(form);
  let done=false;const finish=value=>{if(done)return;done=true;dialog.remove();if(before?.isConnected)before.focus();resolve(value);};
  cancel.onclick=()=>finish(false);dialog.addEventListener('cancel',event=>{event.preventDefault();finish(false);});form.addEventListener('submit',event=>{event.preventDefault();finish(true);});
  document.body.append(dialog);try{if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','');cancel.focus();}catch{finish(false);}
 });
}
window.__smStockUIV1050={show:stockFeedbackShowV1050,confirm:stockFeedbackConfirmV1050,refused(gid,message){const key=String(gid),text='Baixa recusada: '+String(message)+' Conferência preservada para revisão; nenhuma baixa registrada.';stockNoticesV1050.set(key,{message:text,phase:'refused',details:'HTTP: 409'});const box=document.getElementById('stockConferenceNoticeV1050');if(box?.dataset.loadId===key&&!box.hidden)stockFeedbackShowV1050(key,text,'refused','HTTP: 409');else this.schedule();},settled(gid){const key=String(gid),message='Carregamento confirmado no servidor.';stockNoticesV1050.set(key,{message,phase:'success',details:''});const box=document.getElementById('stockConferenceNoticeV1050');if(box?.dataset.loadId===key&&!box.hidden)stockFeedbackShowV1050(key,message,'success');else this.schedule();},schedule(){if(stockNoticeScheduledV1050||!stockNoticesV1050.size)return;stockNoticeScheduledV1050=true;queueMicrotask(stockFeedbackRenderV1050);}};
