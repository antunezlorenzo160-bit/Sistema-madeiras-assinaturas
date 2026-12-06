// Preserve the physical load and its row IDs; only its identification and saved date change.
export function applyDirectedLoadListingV926(app){
 if(app.includes('// DIRECTED_LOAD_LISTING_V926'))return app;
 const replace=(before,after)=>{if(!app.includes(before)||app.indexOf(before)!==app.lastIndexOf(before))throw Error('Directed load listing anchor changed: '+before.slice(0,90));app=app.replace(before,()=>after);};
 const helpers=`// DIRECTED_LOAD_LISTING_V926
function clientePedidoCargaV926(row){
 const meta=row?.producaoPendenteV388;
 if(!meta?.pedidoId)return '';
 const pedido=orcamentosGuardados.find(order=>String(order.id)===String(meta.pedidoId));
 return String(meta.clientePedido||nomeClientePedido(pedido)||'').trim();
}
function prepararDestinoPedidoCargaV926(pedido){
 const field=document.getElementById('nomeOrigemDestino');
 const current=carregamentos.filter(row=>String(row.grupoCargaId||'')===String(sessaoCargaAtual)&&row.cargaFluxoV388===true);
 // Never rename an existing load when selecting another order or another piece.
 if(field&&!current.length)field.value=nomeClientePedido(pedido);
}
`;
 replace('function prepararMaterialProducaoNaCalculadora(',helpers+'function prepararMaterialProducaoNaCalculadora(');
 replace('  pedidoProducaoDirecionadoId=String(id);','  prepararDestinoPedidoCargaV926(o);\n  pedidoProducaoDirecionadoId=String(id);');
 replace('    pedidoId,itemIndex,linhaIndex,tipoLinha,','    pedidoId,itemIndex,linhaIndex,tipoLinha,clientePedido:nomeClientePedido(o),');
 replace('    const salvo={\n      ...adicionarReferenciaPesoV420(item,retirarVerde),',`    const clientePedido=metaProd?clientePedidoCargaV926({producaoPendenteV388:metaProd}):'';
    const salvo={
      ...adicionarReferenciaPesoV420(item,retirarVerde),
      ...(clientePedido&&!String(item.compradorDestino||'').trim()?{compradorDestino:clientePedido}:{}),`);
 replace("    const grupo=String(sessaoCargaAtual);\n    // Os itens continuam em montagem na coleção da empresa, inclusive offline.\n    itens.forEach(item=>enfileirarOffline(COL.cargas,item.id,{...item},'set'));",`    const grupo=String(sessaoCargaAtual),agora=Date.now();
    const saved=new Map(itens.map(item=>[String(item.id),{...item,atualizadoEm:agora}]));
    carregamentos=carregamentos.map(item=>saved.get(String(item.id))||item);
    // Update existing rows only. Saving neither creates physical rows nor deducts stock.
    saved.forEach(item=>enfileirarOffline(COL.cargas,item.id,item,'set'));`);
 replace("    if(avisar)alert('Carregamento guardado em montagem.","    try{window.renderCarregamentosV392?.()}catch(e){}\n    if(avisar)alert('Carregamento guardado em montagem.");
 replace("const fallback=String(primeiro.compradorDestino||primeiro.cliente||primeiro.nomeOrigemDestino||'').trim();","const fallback=String(primeiro.compradorDestino||primeiro.cliente||primeiro.nomeOrigemDestino||clientePedidoCargaV926(primeiro)||'').trim();");
 replace("const busca=[destino,cadastro,data,st.txt,totais].join(' ');","const busca=[destino,cadastro,...itens.map(clientePedidoCargaV926),data,st.txt,totais].join(' ');");
 return app;
}
