// Transfer copies are snapshots; only an explicit update replaces the saved copy.
function transferLinkScopeV979(){
 if(window.__v456Local.durable===false)throw Error('Permita o armazenamento para preservar a referência da cópia.');
 const rows=fonteResumoAtual(),ids=rows.map(r=>String(r.id||'')).filter(id=>/^[\w-]{1,120}$/.test(id));
 if(!ids.length)throw Error('Confira os lançamentos da transferência antes de compartilhar.');
 const storageKey='transfer_link_v979:'+empresaV456+':'+authV456.currentUser?.uid;
 let previous=null;try{previous=JSON.parse(window.__v456Local.getItem(storageKey)||'null');}catch{}
 const sourceKey=previous?.ids?.some(id=>ids.includes(id))&&/^transferencia:[\w-]{1,120}$/.test(previous.sourceKey||'')?previous.sourceKey:'transferencia:'+ids[0];
 const value=JSON.stringify({sourceKey,ids});window.__v456Local.setItem(storageKey,value);
 if(window.__v456Local.getItem(storageKey)!==value)throw Error('Libere o armazenamento para guardar a referência da cópia.');
 return {sourceKey,ids,storageKey};
}
async function abrirCopiaTransferenciaV979(button){
 if(document.querySelector('.share-document-dialog'))return;
 const dialog=document.createElement('dialog');dialog.className='share-document-dialog';dialog.style.cssText='width:min(480px,90vw);max-height:85vh;overflow:auto;padding:18px;background:#fff;color:#16231b;border:1px solid #355845;border-radius:12px';
 const add=(tag,text,host=dialog)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;host.append(n);return n;};
 const action=(text,fn,host=primary)=>{const n=add('button',text,host);n.type='button';n.className='btn btn-secondary';n.onclick=fn;return n;};
 add('h3','Cópia da transferência');add('p','Este link não vence automaticamente. A cópia enviada só muda quando você escolher Atualizar cópia. Quem tiver o link poderá abrir até você desativá-lo.');
 const status=add('p','Conferindo o link…');status.setAttribute('role','status');const updated=add('p');
 const field=add('input');field.type='url';field.readOnly=true;field.setAttribute('aria-label','Link da cópia');field.style.cssText='width:100%;box-sizing:border-box';
 const primary=add('div');primary.className='share-primary-v983';
 const options=add('details');options.className='share-options-v983';add('summary','Opções do link',options);const secondary=add('div',undefined,options);secondary.className='share-options-actions-v983';
 const open=add('a','Abrir cópia',primary);open.target='_blank';open.rel='noopener noreferrer';open.className='btn btn-secondary';open.hidden=true;
 const whatsapp=add('a','Enviar pelo WhatsApp',primary);whatsapp.target='_blank';whatsapp.rel='noopener noreferrer';whatsapp.className='btn btn-primary';whatsapp.hidden=true;
 let result=null,busy=false,scope,company,user,closed=false;
 const controls=[];
 const validSession=()=>company===empresaV456&&user?.uid===authV456.currentUser?.uid;
 const lock=()=>{for(const n of controls)n.disabled=busy||!result||!!result.disabled;newCopy.hidden=!result?.disabled;newCopy.disabled=busy;};
 const render=()=>{
  const url=new URL('/documento-compartilhado/',document.baseURI);url.hash=result.token;field.value=url.href;open.href=url.href;open.hidden=!!result.disabled;whatsapp.hidden=!!result.disabled;whatsapp.href='https://wa.me/?text='+encodeURIComponent('Cópia da transferência\n\n'+url.href);
  updated.textContent='Cópia '+(result.revision>1?'atualizada':'criada')+' em '+new Date(result.updatedAt||result.createdAt).toLocaleString('pt-BR');
  status.textContent=result.disabled?'Link desativado. A cópia deixou de estar disponível pelo endereço enviado.':'Link pronto. Você pode reenviar este mesmo endereço.';lock();
 };
 async function send(kind){
  if(busy)return;
  if(!navigator.onLine)throw Error('Conecte-se à internet para conferir o link.');
  if(!validSession())throw Error('A sessão mudou. Reabra a cópia.');
  if(lotePacotesEmCurso)throw Error('Aguarde a gravação dos lançamentos.');
  const current=fonteResumoAtual().map(r=>String(r.id||''));
  if(destinoSelecionado()!=='transferencia'||!scope.ids.some(id=>current.includes(id)))throw Error('A transferência mudou. Reabra o compartilhamento.');
  flushLaunchPaintV831();const snapshot=documentoCompartilhadoDados(button);
  if(kind==='update'||kind==='reuse'&&!result)snapshot.source=documentoCompartilhadoFonte(button,snapshot);
  busy=true;lock();status.textContent='Conferindo…';
  try{
   const response=await fetch('/.netlify/functions/compartilhar-documento',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+await user.getIdToken()},signal:AbortSignal.timeout(20000),body:JSON.stringify({action:kind,companyId:company,sourceKey:scope.sourceKey,document:snapshot,...(kind!=='reuse'?{revision:result.revision}:{})})});
   const next=await response.json();if(closed)return;
   if(!validSession()||next.empresaId&&next.empresaId!==company)throw Error('A sessão mudou. Reabra a cópia.');
   if(!response.ok)throw Error(next.error||'Não foi possível conferir a cópia.');result=next;render();
  }catch(error){if(!closed)status.textContent=error.message+' Use Conferir link em Opções do link para consultar o resultado antes de repetir.';}
  finally{busy=false;lock();}
 }
 controls.push(action('Copiar link',async()=>{try{await navigator.clipboard.writeText(field.value);status.textContent='Link copiado.';}catch{field.focus();field.select();status.textContent='Copie o endereço selecionado.';}}));
 controls.push(action('Atualizar cópia',async()=>{if(!confirm('Atualizar a cópia neste mesmo link com os lançamentos atuais? Quem recebeu o link verá a nova versão.'))return;try{await send('update');}catch(e){status.textContent=e.message;}},secondary));
 const disable=action('Desativar link',async()=>{if(!confirm('Desativar este link? Quem recebeu o endereço deixará de conseguir abrir a cópia.'))return;try{await send('disable');}catch(e){status.textContent=e.message;}},secondary);disable.className+=' share-danger-v983';controls.push(disable);
 action('Conferir link',async()=>{try{await send('reuse');}catch(e){status.textContent=e.message;}},secondary);
 const newCopy=action('Criar nova cópia',async()=>{
  if(busy||!result?.disabled)return;
  try{scope.sourceKey='transferencia:'+crypto.randomUUID();const value=JSON.stringify({sourceKey:scope.sourceKey,ids:scope.ids});window.__v456Local.setItem(scope.storageKey,value);if(window.__v456Local.getItem(scope.storageKey)!==value)throw Error('Não foi possível guardar a referência.');await send('reuse');}catch(e){status.textContent=e.message;}
 },secondary);
 action('Fechar',()=>dialog.close(),dialog);dialog.addEventListener('close',()=>{closed=true;dialog.remove();},{once:true});document.body.append(dialog);dialog.showModal();lock();
 try{user=authV456.currentUser;company=empresaV456;if(!user)throw Error('Entre novamente no sistema.');scope=transferLinkScopeV979();await send('reuse');}catch(e){status.textContent=e.message;}
}
