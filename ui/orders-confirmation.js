// ORDERS_CONFIRMATION_V1039 — DOM only; no data write before explicit submit.
const confirmacoesPedidosV1039=new Set();
let estadoPedidosV1039='carregando',sequenciaPedidoDialogV1039=0;
function atualizarEstadoPedidosV1039(estado){
 estadoPedidosV1039=estado;
 if(document.getElementById('orcamento')?.classList.contains('active')&&orcSubaba==='guardados')renderOrcamentosGuardados();
}
function avisoPedidosV1039(){
 if(estadoPedidosV1039==='pronto')return null;
 const aviso=document.createElement('p');
 aviso.className='pedidos-status-v1039';
 aviso.setAttribute('role','status');aviso.setAttribute('aria-live','polite');
 const locais=orcamentosGuardados.length>0;
 aviso.textContent=estadoPedidosV1039==='erro'
  ?'Não foi possível atualizar os pedidos. Os dados salvos neste aparelho foram preservados.'
  :!conexaoOnline()
   ?(locais?'Sem conexão. Mostrando os pedidos salvos neste aparelho.':'Sem conexão. Nenhum pedido salvo neste aparelho; conecte-se para consultar a lista.')
   :(locais?'Atualizando pedidos… Mostrando os dados salvos neste aparelho.':'Carregando pedidos…');
 return aviso;
}
function renderOrcamentosGuardados(){
 const host=document.getElementById('listaOrcGuardados');if(!host)return;
 const aviso=avisoPedidosV1039();
 if(aviso&&!orcamentosGuardados.length){host.replaceChildren(aviso);return;}
 renderOrcamentosGuardadosBaseV1039();
 host.querySelector('.pedidos-status-v1039')?.remove();
 if(aviso)host.prepend(aviso);
}
function pedirConfirmacaoPedidoV1039(o){
 return new Promise(resolve=>{
  const anterior=document.activeElement,dialog=document.createElement('dialog'),form=document.createElement('form');
  dialog.className='pedido-confirmacao-v1039';dialog.setAttribute('aria-modal','true');
  const titulo=document.createElement('h2');titulo.id='pedido-confirmacao-titulo-v1039-'+(++sequenciaPedidoDialogV1039);
  titulo.textContent=o.exchangeV990?'Confirmar troca':'Confirmar compra';dialog.setAttribute('aria-labelledby',titulo.id);
  const cliente=document.createElement('p');cliente.textContent='Cliente: '+(nomeClientePedido(o)||'Não informado');
  const criarCampo=(texto,tipo,nome)=>{
   const label=document.createElement('label'),input=document.createElement('input');
   label.textContent=texto;input.type=tipo;input.name=nome;input.required=true;label.append(input);form.append(label);return input;
  };
  form.append(titulo,cliente);
  const data=criarCampo('Data prevista de entrega','date','dataEntrega');
  data.value=normalizarDataEntrega(o.dataEntrega)||'';
  const posicao=criarCampo('Posição nessa data','number','posicao');
  posicao.min='1';posicao.step='1';
  const ordem=document.createElement('p');ordem.textContent='A ordem geral respeita primeiro a data de entrega. A posição 1 recebe prioridade alta.';
  const erro=document.createElement('p');erro.setAttribute('role','alert');erro.className='pedido-confirmacao-erro-v1039';
  const acoes=document.createElement('div');acoes.className='pedido-confirmacao-acoes-v1039';
  const cancelar=document.createElement('button');cancelar.type='button';cancelar.textContent='Cancelar';
  const confirmar=document.createElement('button');confirmar.type='submit';confirmar.textContent=titulo.textContent;
  acoes.append(cancelar,confirmar);form.append(ordem,erro,acoes);dialog.append(form);
  let encerrado=false;
  const concluir=resultado=>{
   if(encerrado)return;encerrado=true;
   dialog.remove();
   if(anterior?.isConnected)anterior.focus();
   resolve(resultado);
  };
  const limite=()=>orcamentosGuardados.filter(x=>x.status==='confirmado'&&x.id!==o.id&&normalizarDataEntrega(x.dataEntrega)===normalizarDataEntrega(data.value)).length+1;
  const atualizarPosicao=()=>{const max=limite();posicao.max=String(max);posicao.value=String(max);erro.textContent='';};
  atualizarPosicao();data.addEventListener('input',atualizarPosicao);
  cancelar.addEventListener('click',()=>concluir(null));
  dialog.addEventListener('cancel',event=>{event.preventDefault();concluir(null);});
  form.noValidate=true;
  form.addEventListener('submit',event=>{
   event.preventDefault();if(encerrado)return;
   const dataEntrega=normalizarDataEntrega(data.value),n=Number(posicao.value);
   if(!dataEntrega){erro.textContent='Informe uma data de entrega válida.';data.focus();return;}
   if(!Number.isInteger(n)||n<1){erro.textContent='Informe uma posição inteira a partir de 1.';posicao.focus();return;}
   const posicaoPadrao=limite(),posicaoDesejada=Math.min(n,posicaoPadrao);
   concluir({dataEntrega,posicaoDesejada,posicaoPadrao});
  });
  document.body.append(dialog);
  if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','');
  data.focus();
 });
}
window.addEventListener('online',()=>atualizarEstadoPedidosV1039(estadoPedidosV1039));
window.addEventListener('offline',()=>atualizarEstadoPedidosV1039(estadoPedidosV1039));
