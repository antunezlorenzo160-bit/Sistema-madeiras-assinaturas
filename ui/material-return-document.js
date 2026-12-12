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
 const close=document.createElement('button');close.type='button';close.className='btn btn-secondary';close.textContent='Fechar documento';close.onclick=()=>dialog.close();heading.append(close);
 dialog.append(heading);dialog.append(content);dialog.onclose=()=>dialog.remove();document.body.append(dialog);dialog.showModal();
 return dialog;
}
