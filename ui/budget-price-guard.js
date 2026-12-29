// BUDGET_PRICE_GUARD_V1043 — warn on saved snapshots; never reprice a document.
function pendenciasPrecoM2V1043(items){
 return (Array.isArray(items)?items:[]).flatMap((item,index)=>{
  if(item?.tipoMedida!=='m2'||Number.isFinite(Number(item.preco))&&Number(item.preco)>0)return [];
  return [{item,index}];
 });
}
function mensagemPrecoM2V1043(items){
 const pending=pendenciasPrecoM2V1043(items);if(!pending.length)return '';
 const {item,index}=pending[0],n=value=>Number(value||0).toLocaleString('pt-BR',{maximumFractionDigits:4});
 const name=String(item.madeira||item.especie||'Beneficiado').slice(0,160);
 return 'Item '+(index+1)+' — '+name+' — '+n(item.largura)+' cm × '+n(item.comprimento)+' m: sem preço por m².'+
  (pending.length>1?' Há mais '+(pending.length-1)+' item(ns) sem preço.':'')+
  ' Confira as larguras e os preços no cadastro. No orçamento em edição, substitua o item sem preço por um novo lançamento e confira o total. Alterar o cadastro não recalcula automaticamente itens já guardados.';
}
function textoAcaoOrcamentoV1043(id,host,texto){
 if(!host)return;
 let node=document.getElementById(id);
 if(!node){node=document.createElement('p');node.id=id;node.className='budget-action-status-v1043 no-print';node.setAttribute('role','status');node.setAttribute('aria-live','polite');}
 if(node.parentElement!==host)host.prepend(node);
 node.textContent=String(texto||'');
}
function avisoOrcamentoV1043(texto){
 textoAcaoOrcamentoV1043('budgetActionStatusV1043',document.getElementById('orcAtualPainel')||document.getElementById('orcamento'),texto);
}
function avisoPedidoV1043(texto,id){
 textoAcaoOrcamentoV1043('orderActionStatusV1043',(id&&document.getElementById('orcGuardado_'+id))||document.getElementById('listaOrcGuardados')||document.getElementById('orcamento'),texto);
}
function validarPrecosOrcamentoV1043(items,contexto='orcamento',id){
 const mensagem=mensagemPrecoM2V1043(items);if(!mensagem)return true;
 if(contexto==='calculadora'){
  const host=document.getElementById('calcOrcamentoStatusV1040');
  if(host){host.hidden=false;host.textContent=mensagem;}
 }else if(contexto==='pedido')avisoPedidoV1043(mensagem,id);
 else avisoOrcamentoV1043(mensagem);
 return false;
}
function validarPrecoM2CalculadoraV1043(madeira,largura,comprimento){
 return validarPrecosOrcamentoV1043([{tipoMedida:'m2',madeira:madeira?.nome,largura,comprimento,preco:Number(document.getElementById('precoM3')?.value||0)}],'calculadora');
}
function avisarPrecosDocumentosV1043(){
 const host=document.getElementById('listaOrcGuardados');if(!host)return;
 host.querySelectorAll('.budget-price-warning-v1043').forEach(node=>node.remove());
 for(const order of orcamentosGuardados){
  const message=mensagemPrecoM2V1043(order.itens);if(!message)continue;
  const card=document.getElementById('orcGuardado_'+order.id);if(!card||!host.contains(card))continue;
  const note=document.createElement('p');note.className='budget-price-warning-v1043 no-print';note.setAttribute('role','status');
  note.textContent=(['confirmado','entregue'].includes(order.status)?'Documento já confirmado: valores originais preservados. ':'Preço pendente antes de confirmar. ')+message;
  card.prepend(note);
 }
}
