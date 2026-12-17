// Read-only document from CRM history. The original order and the surrounding list stay untouched.
function openCrmDocumentV1019(record,onReturn){
 const content=document.createElement('div');content.className='crm-document-content-v1019';content.innerHTML=htmlPlanilhaOrcamentoGuardado(record);
 for(const node of content.querySelectorAll('.no-print,button,input,select,textarea,script,iframe'))node.remove();
 for(const node of content.querySelectorAll('*'))for(const attr of [...node.attributes])if(/^on/i.test(attr.name)||attr.name==='id')node.removeAttribute(attr.name);
 const dialog=document.createElement('dialog');dialog.className='crm-dialog crm-document-dialog-v1019';dialog.setAttribute('aria-label','Documento do atendimento');
 const heading=document.createElement('div');heading.className='crm-document-heading-v1019';const title=document.createElement('h3');title.textContent='Documento do atendimento';heading.append(title);
 const back=document.createElement('button');back.type='button';back.className='btn btn-secondary';back.dataset.crmRead='1';back.textContent='Voltar ao histórico';back.onclick=()=>dialog.close();heading.append(back);dialog.append(heading,content);
 let returned=false;dialog.addEventListener('close',()=>{dialog.remove();if(!returned){returned=true;onReturn();}});document.body.append(dialog);dialog.showModal();return dialog;
}
