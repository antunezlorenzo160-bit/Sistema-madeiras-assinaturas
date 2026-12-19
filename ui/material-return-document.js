function openReturnDocumentV974(source){
 if(!source)throw Error('Selecione uma entrega.');
 if(parent.__smEmployeeMember?.()?.papel!=='admin')throw Error('Sem permissão para consultar este documento.');
 let content;
 if(source.kind==='order'){
  const record=orcamentosGuardados.find(row=>String(row.id)===String(source.id)&&!row.excluido&&(!row.empresaId||row.empresaId===empresaV456));
  if(!record)throw Error('Este documento não está disponível no aparelho. Sincronize os pedidos.');
  content=document.createElement('div');content.innerHTML=htmlPlanilhaOrcamentoGuardado(record);
 }else{
  if(typeof window.__smReturnLoadDocumentV974!=='function')throw Error('Sincronize os carregamentos neste aparelho.');
  content=window.__smReturnLoadDocumentV974(source.id);
  if(!content)throw Error('Este carregamento não está disponível no aparelho.');
 }
 // Render only this source as a read-only document. Never move into the complete list.
 for(const node of content.querySelectorAll('.no-print,button,input,select,textarea,script,iframe'))node.remove();
 for(const node of content.querySelectorAll('*'))for(const attr of [...node.attributes])if(/^on/i.test(attr.name)||attr.name==='id')node.removeAttribute(attr.name);
 document.getElementById('returnDocumentV974')?.close();
 const dialog=document.createElement('dialog');dialog.id='returnDocumentV974';dialog.className='return-document-v974';
 const heading=document.createElement('div');heading.className='return-document-header-v974';
 const title=document.createElement('strong');title.textContent=source.customer.name+' · '+(source.kind==='order'?'Pedido ':'Carregamento ')+source.id;heading.append(title);
 if(source.kind==='order'&&typeof openOrderCustomerLinkV1007==='function'){const link=document.createElement('button');link.type='button';link.className='btn btn-secondary';link.textContent='Vincular cliente';link.onclick=()=>openOrderCustomerLinkV1007(source.id);heading.append(link);}
 const close=document.createElement('button');close.type='button';close.className='btn btn-secondary';close.textContent='Fechar documento';close.onclick=()=>dialog.close();heading.append(close);
 dialog.append(heading);dialog.append(content);dialog.onclose=()=>dialog.remove();document.body.append(dialog);dialog.showModal();
 refreshReturnDocumentV991(source,content,dialog);
 return dialog;
}

async function refreshReturnDocumentV991(source,content,dialog){
 const box=document.createElement('section');box.className='return-line-v970';box.setAttribute('aria-live','polite');box.textContent='Conferindo devoluções deste documento…';content.prepend(box);
 const user=authV456.currentUser,company=empresaV456,uid=user?.uid;
 const current=()=>dialog.open&&empresaV456===company&&authV456.currentUser?.uid===uid&&parent.__smEmployeeMember?.()?.papel==='admin';
 try{
  if(!navigator.onLine)throw Error('Conecte-se para conferir as devoluções registradas.');
  if(!uid)throw Error('Entre novamente no sistema.');
  const response=await fetch('/.netlify/functions/company-material-returns',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+await user.getIdToken()},body:JSON.stringify({action:'document-returns',companyId:company,kind:source.kind,sourceId:source.id}),signal:AbortSignal.timeout(30000)}),result=await response.json();
  if(!current()){if(dialog.open)dialog.close();return;}
  if(!response.ok)throw Error(result?.error||'Não foi possível conferir as devoluções.');
  if(result?.companyId!==company||result.kind!==source.kind||result.sourceId!==source.id)throw Error('Resposta de outro documento descartada.');
  if(result.status==='none'){box.hidden=true;return;}
  box.replaceChildren();const add=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;box.append(n);return n;},number=n=>Number(n).toLocaleString('pt-BR',{maximumFractionDigits:6});
  add('h3',result.status==='total'?'Devolução total registrada':'Devolução parcial registrada');
  add('p','As quantidades abaixo mostram as devoluções confirmadas. Os itens, valores e a assinatura da entrega original permanecem preservados.');
  for(const line of result.lines.filter(l=>l.returned>0)){
   add('strong',line.description);if(line.measures)add('p',line.measures);
   add('p','Entregue: '+number(line.sold)+' '+line.unit+' · Devolvido: '+number(line.returned)+' '+line.unit+' · Permanece com o cliente: '+number(line.remaining)+' '+line.unit);
  }
 }catch(error){if(current())box.textContent='Devoluções a conferir: '+error.message;else if(dialog.open)dialog.close();}
}
