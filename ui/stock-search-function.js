function pcBuscarEspecie(q){
 const field=document.getElementById('pcBuscaEspecie'),clear=document.getElementById('pcLimparBuscaEspecie');
 const query=normalizarBuscaEstoqueV1036(q??field?.value??'');
 const history=document.getElementById('estoqueHistoricoPainel')?.classList.contains('ativo');
 const area=document.getElementById(history?'historicoPlanilhasEstoque':'planilhasM3Especies');
 if(clear)clear.disabled=!query;
 const names=new Set();let visible=0;
 for(const sheet of area?.querySelectorAll('.planilha-especie')||[]){
  const title=sheet.querySelector('h3')?.textContent||sheet.querySelector('h4')?.textContent||sheet.textContent;
  const show=!query||normalizarBuscaEstoqueV1036(title).includes(query);
  sheet.style.display=show?'':'none';sheet.classList.remove('pc-busca-foco');
  if(show)names.add(normalizarBuscaEstoqueV1036(title));
 }
 if(!history)for(const item of document.querySelectorAll('[data-stock-species-v1036]')){
  item.hidden=!!query&&!normalizarBuscaEstoqueV1036(item.dataset.stockSpeciesV1036).includes(query);
  if(!item.hidden)names.add(normalizarBuscaEstoqueV1036(item.dataset.stockSpeciesV1036));
 }
 visible=names.size;
 const summary=document.getElementById('pcEspecieResumo');
 if(query&&summary)summary.textContent=visible?visible+' encontrada'+(visible===1?'':'s'):'Nenhuma encontrada';
 if(!query)pcAtualizarResumoEstoque();
 if(query)pcAtualizarMetricasSelecaoAtual();
 return visible;
}
