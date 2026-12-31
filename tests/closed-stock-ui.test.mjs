import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';import {JSDOM} from 'jsdom';
import {templateOf,functionsOf} from '../scripts/lib/html-security-audit.mjs';
import {isClosedM3StockV1046,closedStockOriginV1046,linearMatchV744,linearConferenceV744} from '../public/linear-total.mjs';
import {calculatorDestinationV1040} from '../public/calculator-destination.mjs';
const app=templateOf(readFileSync(new URL('../public/index.html',import.meta.url),'utf8')),functions=functionsOf(app);
function setup(){
 const dom=new JSDOM('<body><input name="destinoLancamento" value="carga" type="radio" checked><input name="destinoLancamento" value="estoque1" type="radio"><input id="chkVerdeFechado" type="checkbox"><input id="pcBuscaEspecie"><div id="blocoPlanilhasM3"></div>'+readFileSync(new URL('../ui/closed-stock.html',import.meta.url),'utf8')+'</body>');
 const c=vm.createContext({document:dom.window.document,window:dom.window,modoMedida:'m3',estoquePlanilhaAtivo:'estoque1',estoqueTipo:'m3',estoque1Lancamentos:[],estoque2Lancamentos:[],isClosedM3StockV1046,closedStockOriginV1046,num4:n=>Number(n).toFixed(4),setTimeout:()=>0});
 vm.runInContext(readFileSync(new URL('../ui/closed-stock.js',import.meta.url),'utf8'),c);
 return {c,dom,doc:dom.window.document,choice:dom.window.document.getElementById('closedStockUseV1046')};
}
const pool={id:'closed',madeiraId:'wood',madeira:'Ipê <img src=x>',tipoMedida:'m3',closedVolumeM3V1046:true,stockReconciliationProtectedV1025:true,espessura:2.5,largura:0,comprimento:3,quantidade:0,volume:2,estadoMadeira:'seca'};
const piece={madeiraId:'wood',tipoMedida:'m3',espessura:2.5,largura:10,comprimento:3,quantidade:10,volume:.075};
test('closed withdrawal is opt-in, maps all four origins, and clears on leaving eligible mode or destination',()=>{
 const s=setup();try{
  s.c.updateClosedStockV1046();assert.equal(s.choice.checked,false);assert.equal(s.doc.getElementById('closedStockChoiceV1046').hidden,false);assert.equal(s.c.closedStockSourceV1046('estoque1',piece),'estoque1');
  s.choice.checked=true;for(const [origin,expected] of [['estoque1','fechado1'],['estoque2','fechado2'],['verde1','fechadoVerde1'],['verde2','fechadoVerde2']])assert.equal(s.c.closedStockSourceV1046(origin,piece),expected);
  assert.throws(()=>s.c.closedStockSourceV1046('anything',piece));assert.throws(()=>s.c.closedStockSourceV1046('estoque1',{...piece,lastroM3V825:true}));
  s.c.modoMedida='m2';s.c.updateClosedStockV1046();assert.equal(s.choice.checked,false);assert.equal(s.doc.getElementById('closedStockChoiceV1046').hidden,true);
  s.c.modoMedida='m3';s.choice.checked=true;s.doc.querySelector('[value="estoque1"]').checked=true;s.c.updateClosedStockV1046();assert.equal(s.choice.checked,false);
 }finally{s.dom.window.close();}
});
test('closed entry allows only budget and warehouses and shows the explicit volume guidance',()=>{
 for(const destination of ['orcamento','estoque1','estoque2'])assert.equal(calculatorDestinationV1040('m3fechado',destination),destination);
 for(const destination of ['carga','plaina','transferencia'])assert.equal(calculatorDestinationV1040('m3fechado',destination),'orcamento');
 const s=setup();try{s.c.modoMedida='m3fechado';s.doc.querySelector('[value="estoque1"]').checked=true;s.c.updateClosedStockV1046();assert.equal(s.doc.getElementById('closedStockEntryV1046').hidden,false);assert.match(s.doc.getElementById('closedStockEntryV1046').textContent,/número de peças ficam não informados/);s.doc.getElementById('chkVerdeFechado').checked=true;s.c.updateClosedStockV1046();assert.equal(s.doc.getElementById('closedDryingLabelV1046').hidden,false);}finally{s.dom.window.close();}
});
test('closed stock display is read-only, searched literally and never invents a width, count or commercial price',()=>{
 const s=setup();try{
  s.c.estoque1Lancamentos=[pool,{...pool,id:'fake',stockReconciliationProtectedV1025:false}];s.c.renderClosedStockV1046();const panel=s.doc.getElementById('closedStockTableV1046');assert.equal(panel.hidden,false);assert.equal(panel.querySelectorAll('tbody tr').length,1);assert.equal(panel.querySelectorAll('img,button,input').length,0);assert.match(panel.textContent,/Ipê <img src=x>/);assert.match(panel.textContent,/2.0000/);assert.doesNotMatch(panel.textContent,/R\$/);
  s.doc.getElementById('pcBuscaEspecie').value='  IPE ';s.c.renderClosedStockV1046();assert.equal(panel.hidden,false);s.doc.getElementById('pcBuscaEspecie').value='outra';s.c.renderClosedStockV1046();assert.equal(panel.hidden,true);s.doc.getElementById('pcBuscaEspecie').value='';s.c.estoquePlanilhaAtivo='estoque2';s.c.renderClosedStockV1046();assert.equal(panel.hidden,true);
 }finally{s.dom.window.close();}
});
test('availability preview measures the explicitly selected closed source by volume and keeps normal pieces separate',()=>{
 const request={...piece,estoqueOrigem:'fechado1'},source={arr:[pool],verde:false,nome:'Estoque 1'};
 assert.equal(linearMatchV744(pool,piece),false);assert.equal(linearMatchV744(pool,request),true);
 assert.equal(linearConferenceV744([request],()=>source,linearMatchV744,row=>row.estadoMadeira==='verde').length,0);
 const missing=linearConferenceV744([{...request,volume:3}],()=>source,linearMatchV744,row=>row.estadoMadeira==='verde');assert.equal(missing.length,1);assert.equal(missing[0].disponivel,2);assert.equal(pool.volume,2);
});
test('built load preloader applies the explicit source and routes it to the matching warehouse and state',async()=>{
 const s=setup();try{
  s.choice.checked=true;s.c.estoque2Lancamentos=[pool];vm.runInContext(functions.get('fonteFisicaCargaV388'),s.c);const source=s.c.fonteFisicaCargaV388({...piece,estoqueOrigem:'fechadoVerde2'});assert.equal(source.arr,s.c.estoque2Lancamentos);assert.equal(source.verde,true);
  assert.match(functions.get('salvarPreCargaSemBaixaV388'),/__smClosedStockV1046\?\.origin/);
  for(const name of ['conferirEDarBaixaCargaV388','executarBaixaConferidaCargaV390']){const fn=functions.get(name);assert(fn);assert.match(fn,/fechado/);}
 }finally{s.dom.window.close();}
});

test('species headings keep different stock identities and individual balances without mutating the source',()=>{
 const s=setup();try{
  const rows=[pool,{...pool,id:'measure-2',espessura:4,volume:.125},{...pool,id:'other-wood',madeiraId:'other-wood',volume:.25}];s.c.estoque1Lancamentos=rows;const before=JSON.stringify(rows);s.c.renderClosedStockV1046();const panel=s.doc.getElementById('closedStockTableV1046');
  assert.equal(panel.querySelectorAll('h4').length,2,'different catalog identities must stay separate even with the same display name');assert.equal(panel.querySelectorAll('tbody tr').length,3,'do not sum or drop individual stock records');assert.deepEqual([...panel.querySelectorAll('tbody tr')].map(row=>[...row.cells].map(cell=>cell.textContent)),[['2,5','3','Seca','2.0000'],['4','3','Seca','0.1250'],['2,5','3','Seca','0.2500']]);assert.equal(panel.querySelector('img'),null);assert.equal(panel.querySelector('h4').textContent,pool.madeira);assert.equal(JSON.stringify(rows),before);
  s.c.estoquePlanilhaAtivo='estoque2';s.c.estoque2Lancamentos=[{...pool,madeira:'Só no Estoque 2',volume:.5,estadoMadeira:'verde'}];s.c.renderClosedStockV1046();assert.equal(panel.querySelector('h4').textContent,'Só no Estoque 2');assert.equal(panel.querySelectorAll('tbody tr').length,1);assert.deepEqual([...panel.querySelector('tbody tr').cells].map(cell=>cell.textContent),['2,5','3','Verde','0.5000']);
 }finally{s.dom.window.close();}
});
