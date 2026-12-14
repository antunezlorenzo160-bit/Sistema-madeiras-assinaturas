// A checked identity association never rewrites the delivered/signed order.
async function orderCustomerLinkRequestV1007(input){
 const company=empresaV456,user=authV456.currentUser,uid=user?.uid;if(!uid||!navigator.onLine)throw Error('Conecte-se e entre na conta para conferir o vínculo.');
 const response=await fetch('/.netlify/functions/company-customer-history',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+await user.getIdToken()},body:JSON.stringify({...input,companyId:company}),signal:AbortSignal.timeout(30000)}),result=await response.json();
 if(empresaV456!==company||authV456.currentUser?.uid!==uid)throw Error('A sessão mudou. Reabra o vínculo.');
 if(!response.ok)throw Error(result.error||'Não foi possível conferir o vínculo.');
 if(result.companyId&&result.companyId!==company)throw Error('Resposta de outra empresa descartada.');return result;
}
async function openOrderCustomerLinkV1007(orderId,onLinked){
 if(!finOwnerV722())return alert('O vínculo deve ser conferido pelo responsável.');
 if(document.getElementById('orderCustomerLinkV1007'))return;
 const dialog=document.createElement('dialog');dialog.id='orderCustomerLinkV1007';dialog.className='customer-history-dialog';
 const add=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;dialog.append(n);return n;};
 add('h3','Vincular cliente do pedido');add('p','Pedido: '+orderId);add('p','Escolha o cadastro ao qual este pedido pertence. Os itens, valores, datas e a assinatura da entrega serão preservados.');
 const status=add('p','Conferindo vínculo atual…');status.setAttribute('role','status');
 const label=add('label','Cliente cadastrado'),select=document.createElement('select');label.append(select);select.add(new Option('Selecione o cliente correto',''));for(const c of listaClientesV492())select.add(new Option([c.nome,c.telefone,c.documento].filter(Boolean).join(' · '),String(c.id)));
 const save=add('button','Confirmar vínculo do pedido');save.type='button';save.className='btn btn-primary';save.disabled=true;
 const close=add('button','Fechar');close.type='button';close.className='btn btn-secondary';close.onclick=()=>dialog.close();dialog.addEventListener('close',()=>dialog.remove());document.body.append(dialog);dialog.showModal();
 let target=null;
 save.onclick=async()=>{
  if(save.disabled||!target)return;save.disabled=true;
  try{const client=listaClientesV492().find(c=>String(c.id)===select.value);if(!client)throw Error('Selecione o cadastro correto.');
   if(!confirm('Confirmar que o pedido '+orderId+' pertence a '+client.nome+'?\nTelefone: '+(client.telefone||'não informado')+'\nO documento entregue e a assinatura serão preservados.'))return;
   status.textContent='Confirmando vínculo…';await orderCustomerLinkRequestV1007({action:'link',source:'orders',recordId:orderId,clientId:String(client.id),revision:target.revision,active:true});
   target=await orderCustomerLinkRequestV1007({action:'link-target',source:'orders',recordId:orderId});select.value=target.clientId||'';status.textContent='Cliente vinculado. O pedido entregue e a assinatura foram preservados.';
   if(typeof exchangeRefreshV990==='function')await exchangeRefreshV990();if(typeof creditRefreshV978==='function')await creditRefreshV978(true);if(onLinked){dialog.close();onLinked();}
  }catch(error){status.textContent=error.message+' Feche e reabra para conferir o vínculo antes de repetir.';}
  finally{save.disabled=!target?.canLink;}
 };
 try{target=await orderCustomerLinkRequestV1007({action:'link-target',source:'orders',recordId:orderId});if(!dialog.open)return;select.value=target.clientId||'';save.disabled=!target.canLink;status.textContent=target.clientId?'Este pedido já possui um cliente vinculado.':'Pedido '+(target.status==='entregue'?'entregue':'registrado')+' sem cliente vinculado. Selecione o cadastro correto.';}
 catch(error){status.textContent=error.message;}
}
