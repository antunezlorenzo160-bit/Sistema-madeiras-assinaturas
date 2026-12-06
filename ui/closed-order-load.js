// CLOSED_ORDER_LOAD_V930: source volume is commercial; only launched pieces become load rows.
function closedOrderLoadSourceV930(orderId,itemIndex){
 if(!parent.__smEmployeeCan('orders')||!parent.__smEmployeeCan('calculator',true)||!parent.__smEmployeeCan('loads',true))throw Error('Libere Pedidos, Calculadora e montagem de Carregamentos para preparar a carga.');
 const order=orcamentosGuardados.find(row=>String(row.id)===String(orderId)&&!row.excluido&&(!row.empresaId||row.empresaId===empresaV456));
 if(!order||order.status!=='confirmado')throw Error('Vincule um pedido confirmado desta empresa antes de preparar a carga.');
 const item=pedidoProducaoDados(order).itens[itemIndex];
 if(!item||item.vendaFechadaM3!==true||(item.tipoMedida||item.tipoCadastro||'m3')!=='m3'||!(Number(item.volumeFechado||item.volume)>0))throw Error('Escolha um item de volume fechado do pedido.');
 return {order,item};
}
function closedOrderLoadContextV930(){
 let context=null;try{context=JSON.parse(window.__v456Local.getItem('pedido_carga_contexto_v930')||'null');}catch{}
 if(context?.companyId===empresaV456&&context.groupId===String(sessaoCargaAtual))return context;
 const row=carregamentos.findLast(row=>String(row.grupoCargaId||'')===String(sessaoCargaAtual)&&row.cargaStatus==='montagem'&&row.pedidoOrigemCargaV930);
 return row?{companyId:empresaV456,groupId:String(sessaoCargaAtual),...row.pedidoOrigemCargaV930}:null;
}
function closedOrderLoadMetaV930(piece){
 const context=closedOrderLoadContextV930();if(!context)return null;
 const {order,item}=closedOrderLoadSourceV930(context.pedidoId,context.itemIndex);
 if((piece.tipoMedida||'m3')!=='m3'||piece.vendaFechadaM3||piece.lastroM3V825||String(piece.madeiraId)!==String(item.madeiraId||item.idMadeira))throw Error('Esta carga está vinculada ao volume fechado. Lance peças da madeira do pedido ou guarde a carga antes de iniciar outra.');
 return {pedidoId:String(order.id),itemIndex:context.itemIndex,clientePedido:nomeClientePedido(order),volumePedido:Number(item.volumeFechado||item.volume)};
}
function prepareClosedOrderLoadV930(orderId,itemIndex){
 const {order,item}=closedOrderLoadSourceV930(orderId,itemIndex);
 const current=carregamentos.filter(row=>row.cargaFluxoV388===true&&String(row.grupoCargaId||'')===String(sessaoCargaAtual));
 if(current.some(row=>row.cargaStatus!=='montagem'||!row.pedidoOrigemCargaV930||String(row.pedidoOrigemCargaV930.pedidoId)!==String(order.id)))throw Error('Guarde a carga em andamento antes de preparar a carga deste pedido. Nada foi substituído.');
 if(lotePacotesEmCurso||window.__smLoadDeductionJournal?.busy||window.__smLoadRecoveryNeedsReload)throw Error('Aguarde a gravação em andamento antes de preparar a carga.');
 const wood=madeiras.find(row=>String(row.id)===String(item.madeiraId||item.idMadeira)&&(row.tipoCadastro||'m3')==='m3');
 if(!wood)throw Error('A madeira deste pedido não está disponível no cadastro da empresa. Sincronize antes de preparar a carga.');
 if(!(Number(item.espessura)>0&&Number(item.comprimento||item.comp)>0))throw Error('Confira a espessura e o comprimento do volume fechado no pedido.');
 // No order, stock, production status or load row is written by preparation.
 modoMedida='m3';aplicarModoMedida();preencherSelects();
 const select=$('calcMadeira');if(![...select.options].some(option=>String(option.value)===String(wood.id)&&!option.disabled))throw Error('A madeira do pedido não está disponível na calculadora.');
 select.value=wood.id;
 const destination=document.querySelector('input[name="destinoLancamento"][value="carga"]');
 if(!destination)throw Error('Destino Carga indisponível.');
 destination.checked=true;destination.dispatchEvent(new Event('change',{bubbles:true}));
 producaoCalcPendente=null;
 $('nomeOrigemDestino').value=nomeClientePedido(order);
 $('espessura').value=Number(item.espessura);$('comprimento').value=Number(item.comprimento||item.comp);$('largura').value=Number(item.largura)>0?Number(item.largura):'';$('quantidade').value=1;
 const quantityUnit=document.getElementById('lastroChooseV826');if(quantityUnit)quantityUnit.value='pieces';
 atualizarPrecoBitolaCalculadora();
 for(const id of ['chkEndireitamento','chkAplainamento'])if($(id))$(id).checked=false;
 const context={companyId:empresaV456,groupId:String(sessaoCargaAtual),pedidoId:String(order.id),itemIndex,clientePedido:nomeClientePedido(order)};
 window.__v456Local.setItem('pedido_carga_contexto_v930',JSON.stringify(context));
 abrirInicioDestinoV492('calculadora');calcPreview();renderClosedOrderLoadV930();
 requestAnimationFrame(()=>{$('largura').focus({preventScroll:true});});
}
function renderClosedOrderLoadV930(){
 let note=document.getElementById('closedOrderLoadNoteV930');const context=closedOrderLoadContextV930();
 if(!context){if(note)note.hidden=true;return;}
 if(!note){const anchor=document.getElementById('identificacaoMovimento');if(!anchor)return;note=document.createElement('p');note.id='closedOrderLoadNoteV930';note.className='note';anchor.insertAdjacentElement('afterend',note);}
 const order=orcamentosGuardados.find(row=>String(row.id)===String(context.pedidoId)&&(!row.empresaId||row.empresaId===empresaV456)),item=order&&pedidoProducaoDados(order).itens[context.itemIndex];
 note.hidden=!item||destinoSelecionado()!=='carga';if(item)note.textContent='Preparando carga de '+nomeClientePedido(order)+' · Volume solicitado: '+Number(item.volumeFechado||item.volume).toLocaleString('pt-BR',{maximumFractionDigits:4})+' m³. Lance as larguras e quantidades reais das peças.';
}
