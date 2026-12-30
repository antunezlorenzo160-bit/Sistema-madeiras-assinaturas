import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {parseExpressionAt} from 'acorn';
import {JSDOM} from 'jsdom';
import {sheetItemTotals} from '../public/sheet-item-totals.mjs';
import {orderSurchargeV950} from '../public/order-document.mjs';
const raw=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
const app=JSON.parse(raw.match(/const TEMPLATE\s*=\s*("(?:\\.|[^"\\])*")/)[1]);
function source(name){const m=new RegExp('function '+name+'\\s*\\(').exec(app);assert.ok(m,'Built function: '+name);return app.slice(m.index,parseExpressionAt(app,m.index,{ecmaVersion:'latest'}).end);}
const area={id:'area',madeira:'Teste Muse',madeiraId:'wood',tipoMedida:'m2',largura:10,comprimento:3,quantidade:10,volume:3,preco:20,compensarPerda:false};
const linear={id:'linear',madeira:'Teste Muse',madeiraId:'wood',produto:'Ripa',tipoMedida:'linear',comprimento:3,quantidade:10,volume:30,preco:5,compensarPerda:false};
function setup(items){
 const ids=['orcVolumeTotal','orcAreaTotal','orcLinearTotalV381','orcSubtotal','orcAcrescimoValor','orcDescontoValor','orcTotal','orcExtraErroV950','orcExtraValorV950','orcExtraResumoV950'];
 const dom=new JSDOM('<body><section id="orcamento"><input id="orcDesconto" value="0"><input id="orcExtraV950"><div class="table-wrap"><table><tbody id="tbOrcamento"></tbody></table></div><div id="pdfOrcamentoBlocos"></div>'+ids.map(id=>'<strong id="'+id+'">0</strong>').join('')+'</section></body>');
 const document=dom.window.document,format=d=>n=>Number(n||0).toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d});
 const c=vm.createContext({document,window:dom.window,parent:{__smAccessState:()=>({read:true,write:false})},console,
  $:id=>document.getElementById(id),orcamento:structuredClone(items),madeiras:[],servicosM3:{endireitamento:10,aplainamento:5},
  lotePacotesEmCurso:false,sheetItemTotals,orderSurchargeV950,estoque1Lancamentos:[],estoque2Lancamentos:[],
  exchangeRenderV990(){},creditRenderSummaryV1002(){},
  num4:format(4),num2:format(2),numCm:format(1),numCompOrc:format(2),moeda:n=>'R$ '+format(2)(n),
  esc:v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),
  MutationObserver:dom.window.MutationObserver,queueMicrotask,copiarBloco(){},setTimeout(){},save(){throw Error('Rendering must not persist data');}});
 for(const name of ['cobrarServicosLinear','servicosLinearTexto','nomeGranelV385','isLastroM3V825','isLinearTotalV744','isClosedM3StockV1046','linearPieceTextV744','areaM2','volume','proximaMedidaComercial','aplicarCobrancaOrcamento','chaveAgrupamentoItem','agruparItensMedida','ordenarGruposPorEspecie','classeSeparacaoGrupo','compOrcamento','renderPdfOrcamentoPorEspecie','botaoOpcaoOrc','budgetSurchargeInputV950','repriceBudgetV710','priceDocumentNoticeV710','setSheetFooterV718','compactBudgetSheetV718','renderOrcamento'])if(app.includes('function '+name+'('))vm.runInContext(source(name),c);
 return {c,document,body:document.getElementById('tbOrcamento'),render(){c.renderOrcamento();c.compactBudgetSheetV718();},close:()=>dom.window.close()};
}
const totals=ui=>[...ui.body.querySelectorAll('.v229-total-volume-valor')].map(n=>n.textContent);
test('reported 3m2 and 30 linear metres agree between real item rows, block subtotals and summary cards',()=>{
 const ui=setup([area,linear]);try{ui.render();assert.match(ui.body.querySelector('.orc-linha-m2').textContent,/3,00 m²/);assert.match(ui.body.querySelector('.orc-linha-linear').textContent,/30,00 m/);assert.deepEqual(totals(ui),['3,00 m²','30,00 m']);assert.equal(ui.document.getElementById('orcAreaTotal').textContent,'3,00 m²');assert.equal(ui.document.getElementById('orcLinearTotalV381').textContent,'30,00 m');assert.equal(ui.document.getElementById('orcVolumeTotal').textContent,'0,0000 m³');assert.equal(ui.document.getElementById('orcTotal').textContent,'R$ 210,00');}finally{ui.close();}
});
test('updating the live budget table preserves area and linear subtotals after labels were compacted',()=>{
 const ui=setup([area,linear]);try{ui.render();const first=ui.body.firstElementChild;const replacement=first.cloneNode(true);delete replacement.dataset.sheetV718;first.replaceWith(replacement);ui.c.compactBudgetSheetV718();assert.deepEqual(totals(ui),['3,00 m²','30,00 m']);}finally{ui.close();}
});
test('compacted labels stay correct after partial update when cubic and bulk items coexist',()=>{
 const cubic={...area,id:'cubic',tipoMedida:'m3',largura:100,espessura:100,comprimento:2,quantidade:1,volume:2,preco:100};
 const bulk={...area,id:'bulk',tipoMedida:'granel',volume:4,preco:10};
 const ui=setup([area,linear,cubic,bulk]);try{ui.render();ui.body.firstElementChild.removeAttribute('data-sheet-v718');ui.c.compactBudgetSheetV718();assert.deepEqual(totals(ui),['2,0000 m³','4,0000 m³','3,00 m²','30,00 m']);}finally{ui.close();}
});
test('new render, grouping, removal and empty budget reset physical totals and retain money calculation',()=>{
 const ui=setup([area,{...area,id:'area-2'},linear]);try{ui.render();assert.deepEqual(totals(ui),['6,00 m²','30,00 m']);ui.c.orcamento=ui.c.orcamento.filter(i=>i.tipoMedida==='linear');ui.render();assert.deepEqual(totals(ui),['30,00 m']);assert.equal(ui.document.getElementById('orcAreaTotal').textContent,'0,00 m²');ui.c.orcamento=[];ui.render();assert.equal(ui.document.getElementById('orcLinearTotalV381').textContent,'0,00 m');assert.equal(ui.document.getElementById('orcTotal').textContent,'R$ 0,00');}finally{ui.close();}
});
test('visual compaction never changes items, values or attaches new click handlers',()=>{
 const ui=setup([area,linear]);try{ui.c.renderOrcamento();const before=JSON.stringify(ui.c.orcamento),row=ui.body.querySelector('.orc-linha-m2'),action=row.getAttribute('onclick');ui.c.compactBudgetSheetV718();ui.body.firstElementChild.removeAttribute('data-sheet-v718');ui.c.compactBudgetSheetV718();assert.equal(JSON.stringify(ui.c.orcamento),before);assert.equal(ui.body.querySelector('.orc-linha-m2'),row);assert.equal(row.getAttribute('onclick'),action);}finally{ui.close();}
});

test('actual mutation observer keeps 3m2 and 30m after another live table row is inserted',async()=>{
 const ui=setup([area,linear]);
 try{
  ui.c.renderOrcamento();ui.c.setTimeout=fn=>fn();
  vm.runInContext(readFileSync(new URL('../ui/sheet-totals.js',import.meta.url),'utf8'),ui.c);
  assert.deepEqual(totals(ui),['3,00 m²','30,00 m']);
  const extra=ui.document.createElement('tr');const cell=ui.document.createElement('td');cell.textContent='Atualização da planilha';extra.append(cell);ui.body.prepend(extra);
  await new Promise(resolve=>setTimeout(resolve,0));
  assert.deepEqual(totals(ui),['3,00 m²','30,00 m']);
  assert.equal(ui.document.getElementById('orcAreaTotal').textContent,'3,00 m²');
  assert.equal(ui.document.getElementById('orcLinearTotalV381').textContent,'30,00 m');
 }finally{ui.close();}
});
