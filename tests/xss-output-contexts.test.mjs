import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {browser,load,payloads,app,assertNoInjection} from './helpers/a6-runtime.mjs';
import {applyXssOutputContextsV1027} from '../scripts/xss-output-contexts-build.mjs';
import {promissoriaSheet} from '../public/promissoria-document.mjs';
test('output transformation is present in the built artifact and refuses changed input',()=>{
 assert(app.includes('<!-- A6_OUTPUT_CONTEXTS_V1027 -->'));
 assert.equal(applyXssOutputContextsV1027(app),app);
 assert.throws(()=>applyXssOutputContextsV1027('<html></html>'),/anchor changed/);
});
for(const payload of payloads){
 test('saved customer, free delivery date and quantities remain literal: '+payload,()=>{
  const dom=browser(),w=dom.window;Object.assign(w,{
   aplicarCobrancaOrcamento:x=>x,ordenarGruposPorEspecie:x=>x,agruparItensMedida:x=>x,
   totaisOrcItens:()=>({subtotal:20,servicos:0,total:20}),urgenciaOrc:()=> 'baixa',rotuloUrgencia:()=> 'Baixa urgência',
   dataHoraCurta:()=> '01/01/2027',assinaturaImagemPedido:()=>'',htmlReservaOrcamentoV380:()=>'',
   statusProducaoPedido:()=> 'Aguardando',nomeClientePedido:o=>o.cliente,
   numCm:n=>String(Number(n)),num2:n=>String(Number(n)),num4:n=>String(Number(n)),numCompOrc:n=>String(Number(n)),
   linearPieceTextV744:x=>x.quantidade,compOrcamento:()=> '4 m',servicosM3:{},
   moeda:n=>String(Number(n)),finOwnerV722:()=>false,budgetContactHtmlV950:()=>'',creditSummaryHtmlV1002:()=>''
  });load(w,'dataEntregaBR','htmlPlanilhaOrcamentoGuardado');
  const order={id:payload,cliente:payload,telefone:payload,dataEntrega:payload,status:'confirmado',itens:[{madeira:payload,quantidade:payload,tipoMedida:'m3',volume:1,largura:12,espessura:5,comprimento:4,valor:20}]};
  const host=w.document.getElementById('host');host.innerHTML=w.htmlPlanilhaOrcamentoGuardado(order);
  assert(host.textContent.includes(payload));assert.equal(host.querySelector('.pedido-data-entrega strong').textContent,payload);
  assert.equal(host.querySelector('[data-html-safe-record-id]').dataset.htmlSafeRecordId,payload);assertNoInjection(assert,w,host);dom.window.close();
 });
 test('payment form prefixes keep IDs as data: '+payload,()=>{
  const dom=browser(),w=dom.window;load(w,'purchasePaymentFieldsV757','saleReceiptPaymentFieldsV807');
  for(const fn of ['purchasePaymentFieldsV757','saleReceiptPaymentFieldsV807']){
   const host=w.document.getElementById('host');host.innerHTML=w[fn](payload);
   assert.equal(host.querySelector('select').id,payload+'ModeV757');assert.equal(host.querySelectorAll('fieldset').length,1);assertNoInjection(assert,w,host);
  }dom.window.close();
 });
 test('log purchase history escapes labels, reference and unexpected textual numeric fields: '+payload,()=>{
  const dom=browser('<div id="lpHistoryV756"></div>'),w=dom.window;Object.assign(w,{
   logElV756:id=>w.document.getElementById(id),finMoneyV722:n=>String(Number(n)),num4:n=>String(Number(n)),
   logPurchaseRowsV756:[{id:payload,date:'2027-01-01',supplier:payload,reference:payload,totalCents:100,totalQuantity:payload,totalVolume:1,lines:[{especie:payload,quantidade:payload,diametro:payload,comprimento:payload,volume:1,unitCents:100}],goodsCents:100,addedCents:0,status:'active'}]
  });load(w,'logHistoryRenderV756');w.logHistoryRenderV756();const host=w.document.getElementById('lpHistoryV756');assert(host.textContent.includes(payload));assertNoInjection(assert,w,host);dom.window.close();
 });
 test('planed-stock entry click carries the exact ID without interpreting it: '+payload,()=>{
  const dom=browser(),w=dom.window;Object.assign(w,{estoquePlanilhaAtivo:'estoque1',estoque1Lancamentos:[{id:payload,madeira:payload,acabamentoV992:'aplainado',quantidade:1,volume:1,espessura:5,largura:12,comprimento:4}],estoque2Lancamentos:[],planedStockMatchesV992:()=>true});
  w.eval(readFileSync(new URL('../ui/planed-stock.js',import.meta.url),'utf8'));
  const host=w.document.getElementById('host');w.renderPlanedStockV992(host,host,w.estoque1Lancamentos,'Estoque 1');
  const button=host.querySelector('[data-planed-entry-id]');assert(button);let args;
  w.abrirPecasLinhaV224=(...values)=>{args=values;};new w.Function(button.getAttribute('onclick')).call(button);
  assert.deepEqual(args,['estoque','est1',payload]);assertNoInjection(assert,w,host);dom.window.close();
 });
 test('promissory note customer, observation-like details, address and parcel remain literal: '+payload,()=>{
  const dom=browser(),w=dom.window;
  const snapshot={cliente:{nome:payload,documento:payload,logradouro:payload,complemento:payload,telefone:payload},empresa:{nome:payload,site:payload,logoDataUrl:payload},produtos:[{titulo:payload,volume:payload,centavos:100,medidas:payload,servicos:[payload],madeiraCentavos:100}],calc:{subtotal:1,desconto:0,frete:0,outras:0},totalPedidos:0,total:100,transporte:payload,origem:'pedido'};
  const host=w.document.getElementById('host');host.innerHTML=promissoriaSheet(payload,snapshot,'2027-01-01',payload,payload,{numero:payload,quantidade:payload,centavos:100,vencimento:'2027-01-01'});
  assert(host.textContent.includes(payload));assert(host.querySelector('.promissoria-note h3').textContent.includes(payload));assertNoInjection(assert,w,host);dom.window.close();
 });
}
for(const payload of payloads){
 test('stock measure labels and load piece descriptions are text: '+payload,()=>{
  const totals=['est1','est2'].flatMap(prefix=>['Qtd','M3','M2','Valor'].map(s=>'<span id="'+prefix+s+'"></span>')).join('');
  const dom=browser('<table><tbody id="tbEstoque1Lanc"></tbody><tbody id="tbEstoque2Lanc"></tbody></table>'+totals),w=dom.window;
  Object.assign(w,{lotePacotesEmCurso:false,diferirRenderizacaoV595:()=>false,agruparItensMedida:rows=>rows.map(x=>({...x,_ids:[x.id]})),classeSeparacaoGrupo:()=>'',isLinearTotalV744:()=>false,num2:n=>String(Number(n)),num4:n=>String(Number(n)),numCm:n=>String(Number(n)),numM1:n=>String(Number(n)),moeda:n=>String(Number(n)),estoque1Lancamentos:[{id:'row',madeira:payload,produto:payload,tipoMedida:'linear',quantidade:1,volume:4,comprimento:4}],estoque2Lancamentos:[]});
  load(w,'formatoMedidaItem','renderEstoqueLancamentos','descricaoMedidaCargaV388','abrirPecasCargaV388');
  w.renderEstoqueLancamentos();assert(w.document.getElementById('tbEstoque1Lanc').textContent.includes(payload));
  w.lancamentos=[{id:'row',produto:payload,qualidade:payload,bitolaUnidadeV910:payload,tipoMedida:'unidade',cargaFluxoV388:true,cargaStatus:'montagem',quantidade:1}];w.unitQuantityTextV912=()=> '1 un.';
  w.abrirPecasCargaV388('row');assert(w.document.getElementById('v388MenuCarga').textContent.includes(payload));assertNoInjection(assert,w,w.document.body);dom.window.close();
 });
 test('production observation, customer and address renderers preserve free text: '+payload,()=>{
  const dom=browser(),w=dom.window;
  Object.assign(w,{podeEditarObservacaoProducao:()=>true,dadosClienteV407:()=>({nome:payload,documento:payload,logradouro:payload,numero:payload,complemento:payload,bairro:payload,cidade:payload,uf:payload,telefone:payload,email:payload}),documentoClienteFormatadoV417:x=>x,cepClienteFormatadoV417:x=>x,telefoneClienteFormatadoV417:x=>x,dadosTransporteV414:()=>({placa:payload,motorista:payload,transportadora:payload,observacoes:payload})});
  load(w,'estadoObservacaoProducao','observacaoProducaoHtml','linhaClienteV407','documentoClienteHtmlV407','documentoTransporteHtmlV414');
  const host=w.document.getElementById('host');host.innerHTML=w.observacaoProducaoHtml({id:payload,observacaoProducao:payload})+w.documentoClienteHtmlV407([])+w.documentoTransporteHtmlV414([]);
  assert.equal(host.querySelector('textarea').value,payload);assert(host.textContent.includes(payload));assertNoInjection(assert,w,host);dom.window.close();
 });
 test('missing stock preview renders selected species literally: '+payload,()=>{
  const dom=browser('<div id="pcDestinoConteudo"></div><div id="pcDestinoBadge"></div><div id="pcDestinoSub"></div><select id="calcMadeira"><option value="wood" selected>wood</option></select><input id="espessura" value="5"><input id="largura" value="12"><input id="comprimento" value="4">'),w=dom.window;
  Object.assign(w,{innerWidth:1400,lotePacotesEmCurso:false,destinoSelecionado:()=> 'orcamento',pedidoProducaoDirecionadoId:'',modoMedida:'m3',madeiras:[{id:'wood',nome:payload}],estoque1Lancamentos:[],estoque2Lancamentos:[],orcamento:[],pcPlanilhaOrcamentoHtml:()=>'',pcCentralizarEspecieOrcamentoM2:()=>{}});
  load(w,'pcAtualizarPlanilhaDirecionada');w.pcAtualizarPlanilhaDirecionada();const host=w.document.getElementById('pcDestinoConteudo');assert(host.textContent.includes(payload));assertNoInjection(assert,w,host);dom.window.close();
 });
 test('unit summary IDs are data and retain the original click arguments: '+payload,()=>{
  const ids=['tbLancamentos','statSumValor','labelSumQtd','sumQtd','sumVolume','sumVolumeTopo','sumValor','sumTipos'].map(id=>'<div id="'+id+'"></div>').join(''),dom=browser('<table><tbody id="tbLancamentos"></tbody></table>'+ids.replace('<div id="tbLancamentos"></div>','')),w=dom.window;
  Object.assign(w,{sessaoCargaAtual:'test-load',lotePacotesEmCurso:false,repriceLoadsV710:()=>{},priceDocumentNoticeV710:()=>{},fonteResumoAtual:()=>[{id:payload,madeira:payload,tipoMedida:'unidade',quantidade:1,volume:1}],organizarBlocosResumoV598:x=>x,agruparItensResumoCalculadora:rows=>rows.map(x=>({...x,_ids:[x.id]})),destinoSelecionado:()=> 'carga',chaveBlocoResumoV598:()=>'',totaisEspessuraResumo:()=>({}),stableCalculatorHtmlV831:(host,html)=>{host.innerHTML=html;},unitQuantityTextV912:()=> '1 un.',baseTotalTopo:{},chaveBaseTotalTopo:()=>'',lancamentos:[],itemPertenceModoCalculadoraV387:()=>true,modoMedida:'unidade',atualizarVolumeAntesLancamento:()=>{},atualizarIndicadorRegrasV376:()=>{},moeda:()=> '0'});
  load(w,'renderLancamentos');w.renderLancamentos();const button=w.document.querySelector('[data-html-unit-ids]');assert(button);let received;w.abrirPecasLinhaV224=(...args)=>{received=args;};new w.Function(button.getAttribute('onclick')).call(button);assert.deepEqual(received,['resumo','',payload]);assertNoInjection(assert,w,w.document.body);dom.window.close();
 });
 test('SVG date keys cannot create attributes: '+payload,()=>{
  const dom=browser(),w=dom.window;Object.assign(w,{stockChartsSelectionV720:'',stockChartFormatV720:n=>String(Number(n))});load(w,'stockChartLabelV720','movementChartMarkupV720');
  const host=w.document.getElementById('host');host.innerHTML=w.movementChartMarkupV720([{key:payload,in:1,out:1}],'m3',400);
  assert.equal(host.querySelector('[data-chart-period]').getAttribute('data-chart-period'),payload);assertNoInjection(assert,w,host);dom.window.close();
 });
}

for(const payload of payloads)test('log labour due date and payment dates stay text: '+payload,()=>{
 const dom=browser('<div id="llHistoryV804"></div><div id="llHistorySummaryV804"></div>'),w=dom.window;
 Object.assign(w,{logLabourPaidV804:()=>0,logLabourRenderV804:()=>{},finMoneyV722:n=>String(Number(n)),cashDayV759:()=> '2027-01-01'});
 load(w,'stockChartLabelV720','logLabourHistoryRenderV804');
 const state={el:id=>w.document.getElementById(id),records:[{id:'service',date:'2027-01-01',client:payload,description:payload,totalCents:100,status:'active',payment:{dueDate:payload},payments:[{date:payload,amountCents:1}]}]};
 w.logLabourHistoryRenderV804(state);const host=state.el('llHistoryV804');assert(host.textContent.includes(w.stockChartLabelV720(payload)));assertNoInjection(assert,w,host);dom.window.close();
});
