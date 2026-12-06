function publicQuoteUrlV915(token,base=document.baseURI){
 if(typeof token!=='string'||!/^[a-f0-9]{32}$/.test(token))throw Error('Salve a configuração para gerar o link público.');
 const url=new URL('/orcamento-online/',base);if(!['https:','http:'].includes(url.protocol))throw Error('Não foi possível identificar o endereço do site. Reabra o sistema pelo link da prévia.');url.hash=token;return url.href;
}
window.__smPublicQuoteSettings=async function(){
 const session=window.__smCrmCoreV913.identity();if(!session.read)return;
 const dialog=document.createElement('dialog');dialog.className='crm-dialog';dialog.setAttribute('aria-label','Orçamento no site');
 const add=(tag,text,parent=dialog)=>{const node=document.createElement(tag);node.textContent=text;parent.append(node);return node;};
 const field=(label,type='text',value='')=>{const wrap=add('label',label),node=document.createElement(type==='select'?'select':'input');if(type!=='select')node.type=type;node.value=value;wrap.append(node);return node;};
 add('h3','Orçamento no site');const status=add('p','Carregando configuração…');status.setAttribute('role','status');
 const close=add('button','Fechar');close.type='button';close.className='btn btn-secondary';close.dataset.crmRead='1';close.onclick=()=>dialog.close();dialog.onclose=()=>dialog.remove();document.body.append(dialog);dialog.showModal();
 async function request(body){const now=window.__smCrmCoreV913.identity();if(now.companyId!==session.companyId||now.uid!==session.uid)throw Error('A empresa ou sessão mudou.');const response=await fetch('/.netlify/functions/company-public-quote',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+await authV456.currentUser.getIdToken()},body:JSON.stringify({...body,companyId:session.companyId})});const result=await response.json();const after=window.__smCrmCoreV913.identity();if(after.companyId!==session.companyId||after.uid!==session.uid||!dialog.open)throw Error('Configuração encerrada.');if(!response.ok)throw Error(result.error||'Não foi possível consultar.');return result;}
 function sharing(config){let area=dialog.querySelector('[data-public-sharing]');if(!area){area=add('div','');area.dataset.publicSharing='1';}area.replaceChildren();if(!config?.enabled){add('p','O orçamento público está desativado. Nenhum link aceita solicitações.',area);return;}
  const url=publicQuoteUrlV915(config.token);add('h4','Botão para a página da madeireira',area);add('p','Coloque este link no botão “Faça seu orçamento” da sua página. O cliente simula sem cadastro e só entra no CRM quando solicitar contato.',area);
  const link=add('input','',area);link.type='url';link.value=url;link.readOnly=true;link.setAttribute('aria-label','Link público de orçamento');const copy=add('button','Copiar link',area);copy.type='button';copy.dataset.crmRead='1';copy.onclick=async()=>{try{await navigator.clipboard.writeText(url);status.textContent='Link copiado.';}catch{link.select();status.textContent='Selecione e copie o link acima.';}};
  const code=add('textarea','',area);code.readOnly=true;code.rows=3;code.setAttribute('aria-label','Código do botão para o site');code.value='<a href="'+url+'" target="_blank" rel="noopener noreferrer">Faça seu orçamento</a>';
 }
 try{
  const data=await request({action:'read'});status.textContent=data.canManage?'Publique os produtos que deseja mostrar ao público. Os preços seguem os limites de varejo e atacado configurados pela empresa. Estoque e custos não serão exibidos.':'O administrador da empresa escolhe os produtos e o responsável. Você pode copiar o link ativo.';
  if(data.canManage){
   const name=field('Nome público da madeireira','text',data.config?.name||'');name.maxLength=160;
   const enabled=field('Ativar orçamento público','checkbox');enabled.checked=data.config?.enabled===true;enabled.style.width='auto';
   const owner=field('Responsável por receber os contatos','select');const assignees=window.__smCRM.getStore().snapshot().assignees;for(const person of assignees)owner.add(new Option(person.name===person.uid?(person.uid===session.uid?'Você — responsável atual':'Atendente'):person.name,person.uid));if(!assignees.some(person=>person.uid===session.uid))owner.add(new Option('Você — responsável atual',session.uid));owner.value=data.config?.assigneeUid||session.uid;
   const choices=add('fieldset','');add('legend','Produtos publicados — até 30',choices);const selected=new Set(data.config?.productIds||[]),checks=[];
   for(const product of data.products){const label=add('label','',choices);label.className='crm-check';const checkbox=document.createElement('input');checkbox.type='checkbox';checkbox.checked=selected.has(product.id);checkbox.value=product.id;label.append(checkbox,document.createTextNode(product.name));checks.push(checkbox);}
   const save=add('button','Salvar configuração');save.type='button';save.className='btn btn-primary';save.onclick=async()=>{save.disabled=true;try{const result=await request({action:'save',enabled:enabled.checked,name:name.value,assigneeUid:owner.value,productIds:checks.filter(node=>node.checked).map(node=>node.value)});sharing(result.config);status.textContent='Configuração salva. As solicitações recebidas aparecerão no CRM.';}catch(error){status.textContent=error.message;}finally{save.disabled=false;}};
  }
  sharing(data.config);
 }catch(error){if(dialog.open)status.textContent=error.message;}
};
