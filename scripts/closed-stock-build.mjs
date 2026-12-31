import {readFileSync} from 'node:fs';
export function applyClosedStockV1046(app){
 if(app.includes('// CLOSED_STOCK_V1046'))return app;
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
 const replace=(from,to)=>{if(app.split(from).length!==2)throw Error('Closed stock anchor changed: '+from.slice(0,100));app=app.replace(from,()=>to);};
 replace('async function lancar(){',read('ui/closed-stock.js')+'\nasync function lancar(){');
 replace('<div id="identificacaoMovimento"',read('ui/closed-stock.html')+'<div id="identificacaoMovimento"');
 replace("if(modoMedida==='m3fechado'&&destinoSelecionado()!=='orcamento')return alert('O m³ fechado é usado no Orçamento. O carregamento continua por peças.');","if(modoMedida==='m3fechado'&&!['orcamento','estoque1','estoque2'].includes(destinoSelecionado()))return alert('Use Orçamento, Estoque 1 ou Estoque 2 para o m³ fechado. A retirada da Carga continua por peças.');");
 replace("async function salvarPreCargaSemBaixaV388(item,estoqueOrigem){","async function salvarPreCargaSemBaixaV388(item,estoqueOrigem){\n    estoqueOrigem=window.__smClosedStockV1046?.origin(estoqueOrigem,item)||estoqueOrigem;");
 replace("    const retirarVerde=estoqueOrigem==='verde1'||estoqueOrigem==='verde2';","    const retirarVerde=estoqueOrigem==='verde1'||estoqueOrigem==='verde2'||/^fechadoVerde[12]$/.test(estoqueOrigem);");
 replace('  function fonteFisicaCargaV388(item){',"  function fonteFisicaCargaV388(item){\n    if(/^fechado/.test(String(item?.estoqueOrigem||''))){const source=closedStockOriginV1046(item.estoqueOrigem);if(source)return {arr:source.stock==='estoque2'?estoque2Lancamentos:estoque1Lancamentos,nome:(source.stock==='estoque2'?'Estoque 2':'Estoque 1')+' — m³ fechado',verde:source.green};}");
 replace('function atualizarEscolhaEstoqueCarga(){','function atualizarEscolhaEstoqueCarga(){\n  window.__smClosedStockV1046?.update();');
 const source="  const fonte=estoquePlanilhaAtivo==='estoque1'?estoque1Lancamentos:estoque2Lancamentos;";
 replace(source,source+'\n  window.__smClosedStockV1046?.renderStock(fonte);');
 const stockFilter=app.includes("const itens=fonte.filter(x=>planedStockMatchesV992(x,'m3')&&!ehMadeiraVerde(x));")?"const itens=fonte.filter(x=>planedStockMatchesV992(x,'m3')&&!ehMadeiraVerde(x));":"const itens=fonte.filter(x=>(x.tipoMedida||'m3')==='m3'&&!ehMadeiraVerde(x));";
 replace(stockFilter,stockFilter.replace('!ehMadeiraVerde(x)','!ehMadeiraVerde(x)&&!isClosedM3StockV1046(x)'));
 replace('const verdes=fonteVerde.filter(ehMadeiraVerde);','const verdes=fonteVerde.filter(row=>ehMadeiraVerde(row)&&!isClosedM3StockV1046(row));');
 replace('  const atual=fonte[i];if(!ehMadeiraVerde(atual))return;',"  const atual=fonte[i];if(!ehMadeiraVerde(atual))return;\n  if(isClosedM3StockV1046(atual))return alert('Este saldo fechado mantém o estado informado na entrada. A confirmação de secagem deste saldo ainda não está disponível.');");

 const guard="if(offlineItemsV1025.some(row=>/^fechado/.test(String(row.estoqueOrigem||'')))&&!supportsStockConferenceV1025(offlineItemsV1025))return window.__smStockUIV1050.show(grupoId,'Para retirar de m³ fechado, confira até 20 itens por carga no mesmo estoque. Preserve os itens e separe a carga; não use ajuste rápido para completar o saldo fechado.','error');";
 replace("    if(pendingStockGroupV1025(grupoId)||supportsStockConferenceV1025(offlineItemsV1025))return queuePhysicalStockConferenceV1025(grupoId,offlineItemsV1025);",'    '+guard+'\n    if(pendingStockGroupV1025(grupoId)||supportsStockConferenceV1025(offlineItemsV1025))return queuePhysicalStockConferenceV1025(grupoId,offlineItemsV1025);');
 replace("    if(pendingStockGroupV1025(grupoId)||supportsStockConferenceV1025(itens))return queuePhysicalStockConferenceV1025(grupoId,itens);", "    if(itens.some(row=>/^fechado/.test(String(row.estoqueOrigem||'')))&&!supportsStockConferenceV1025(itens))return window.__smStockUIV1050.show(grupoId,'Baixa de m³ fechado exige confirmação no servidor, até 20 itens do mesmo estoque.','error');\n    if(pendingStockGroupV1025(grupoId)||supportsStockConferenceV1025(itens))return queuePhysicalStockConferenceV1025(grupoId,itens);");
 return app+'\n<style id="closed-stock-v1046">'+read('ui/closed-stock.css')+'</style>\n<style id="stock-mobile-layout-v1052">'+read('ui/stock-mobile-layout.css')+'</style>\n';
}
