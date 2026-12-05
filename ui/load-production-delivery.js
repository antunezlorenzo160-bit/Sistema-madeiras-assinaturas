function medidasEntregaProducao(item, quantidade){
  return {
    quantidade,
    espessura:numeroProd(item.espessura),
    largura:numeroProd(item.largura),
    comprimento:numeroProd(item.comprimento||item.comp)
  };
}

function pecasEntregaProducao(item, linhas, indice, equivalente){
  const solicitadas=numeroProd(item.quantidade||item.qtd||item.pecas);
  const anteriores=linhas.slice(0,indice).reduce((total,linha)=>total+numeroProd(linha.equiv??linha.quantidade),0);
  return Math.max(0,Math.min(numeroProd(equivalente),solicitadas-anteriores));
}

function linhaEntregaCarga(row){
  const meta=row.producaoPendenteV388;
  if(!meta?.pedidoId||meta.tipoLinha!=='m3')return row;
  const material=[meta.quantidadeMaterial,meta.espessuraMaterial,meta.larguraMaterial,meta.comprimentoMaterial];
  if(![row.quantidade,row.espessura,row.largura,row.comprimento].every((value,index)=>
    numeroProd(material[index])>0&&Math.abs(numeroProd(value)-numeroProd(material[index]))<1e-6))return row;

  let medida=meta.medidasEntrega;
  if(!medida){
    const pedido=orcamentosGuardados.find(order=>String(order.id)===String(meta.pedidoId));
    const item=pedido&&pedidoProducaoDados(pedido).itens[meta.itemIndex];
    if(!item)return row;
    const qtd=item.quantidade||item.qtd||item.pecas||'';
    const chave=String(item.id||item.uid||item.key||`${item.especie||item.madeira||''}|${item.espessura||''}|${item.largura||''}|${item.comprimento||item.comp||''}|${qtd}|${meta.itemIndex}`);
    const {linhas}=baixaCalculadaMaterial(item,pedido.materiaisUsadosProducao?.[chave]||'');
    const linha=linhas[meta.linhaIndex];
    if(!linha||numeroProd(linha.equiv??linha.quantidade)!==numeroProd(meta.equivBruta))return row;
    // Legacy rows are reconstructed only while the source still matches the production plan.
    if(![linha.quantidade,linha.espessura,linha.largura,linha.comprimento].every((value,index)=>
      Math.abs(numeroProd(value)-numeroProd(material[index]))<1e-6))return row;
    medida=medidasEntregaProducao(item,pecasEntregaProducao(item,linhas,meta.linhaIndex,meta.equivBruta));
  }
  const {quantidade,espessura,largura,comprimento}=medida;
  if(![quantidade,espessura,largura,comprimento].every(value=>Number.isFinite(value)&&value>0))return row;
  return {...row,quantidade,espessura,largura,comprimento,volume:quantidade*(espessura/100)*(largura/100)*comprimento};
}
