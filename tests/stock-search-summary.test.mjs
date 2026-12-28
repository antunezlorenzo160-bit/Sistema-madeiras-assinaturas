import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {parseExpressionAt} from 'acorn';
import {JSDOM} from 'jsdom';
import {planedStockMatchesV992} from '../public/planed-stock.mjs';
import {financeDbV804} from './fixtures/finance-db.mjs';
import {confirmInitialStockV811} from '../Netlify/Funtions/lib/stock-purchase.mjs';
const raw=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
const app=JSON.parse(raw.match(/const TEMPLATE\s*=\s*("(?:\\.|[^"\\])*")/)[1]);
function source(name){
 const found=new RegExp('function '+name+'\\s*\\(').exec(app);assert.ok(found,'Built function exists: '+name);
 return app.slice(found.index,parseExpressionAt(app,found.index,{ecmaVersion:'latest'}).end);
}
const wood={id:'muse',nome:'Teste Muse',tipoCadastro:'m3',estoque:10};
const row=(extra={})=>({id:'entry',madeiraId:'muse',madeira:'Teste Muse',tipoMedida:'m3',volume:10,quantidade:5,espessura:100,largura:100,comprimento:2,...extra});
function setup(rows=[],catalog=[wood],stock='estoque1'){
 const dom=new JSDOM('<body><section id="estoque" class="active"><input id="pcBuscaEspecie"><button id="pcLimparBuscaEspecie"></button><strong id="pcEspecieResumo"></strong><strong id="pcVolumeResumo"></strong><strong id="pcPecasResumo"></strong><div id="estoquePrincipalPainel" class="ativo"><div id="blocoPlanilhasM3"><div id="planilhasM3Especies"><div class="planilha-especie"><h3>Teste Muse</h3></div><div class="planilha-especie"><h3>Outra espécie</h3></div></div></div></div><div id="estoqueHistoricoPainel"><div id="historicoPlanilhasEstoque"></div></div></section></body>');
 const document=dom.window.document,fmt=(n,d)=>Number(n||0).toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d});
 const c=vm.createContext({document,window:dom.window,MutationObserver:dom.window.MutationObserver,console,setTimeout,
  madeiras:catalog,estoque1Lancamentos:stock==='estoque1'?rows:[],estoque2Lancamentos:stock==='estoque2'?rows:[],estoquePlanilhaAtivo:stock,estoqueTipo:'m3',historicoEstoqueAtivo:'estoque1',historicoEspessuraAtiva:{},bitolaAtivaPorEspecie:{},lotePacotesEmCurso:false,
  planedStockMatchesV992,ehMadeiraVerde:x=>x.estadoMadeira==='verde',
  pcAtualizarResumoEstoque(){},pcAtualizarMetricasSelecaoAtual(){},num4:n=>fmt(n,4),num2:n=>fmt(n,2)});
 for(const name of ['normalizarBuscaEstoqueV1036','itensResumoEstoqueV1036','renderResumoEstoqueV1036','pcBuscarEspecie','instalarBuscaEstoqueV1036']){
  if(app.includes('function '+name+'('))vm.runInContext(source(name),c);
 }
 return {c,document,close:()=>dom.window.close(),render(){assert.equal(typeof c.renderResumoEstoqueV1036,'function');c.renderResumoEstoqueV1036();}};
}
test('catalog initial 10m3 is visible separately and never fabricated as measured stock',()=>{
 const ui=setup(),before=JSON.stringify(wood);
 try{ui.render();const card=ui.document.getElementById('estoqueResumoV1036');assert.ok(card);assert.match(card.textContent,/Teste Muse/);assert.match(card.textContent,/10,0000 m³/);assert.match(card.textContent,/Saldo no cadastro/);assert.match(card.textContent,/0,0000 m³/);assert.match(card.textContent,/não.*somad/i);assert.equal(JSON.stringify(wood),before);}finally{ui.close();}
});
test('physical summary sums all thicknesses and entries once, without adding catalog balance',()=>{
 const rows=[row(),row({id:'second',espessura:50,volume:2,quantidade:2})],ui=setup(rows),before=JSON.stringify(rows);
 try{ui.c.bitolaAtivaPorEspecie['estoque1|Teste Muse']='100.0000';ui.render();const card=ui.document.getElementById('estoqueResumoV1036');assert.match(card.textContent,/12,0000 m³/);assert.doesNotMatch(card.textContent,/22,0000/);assert.match(card.textContent,/7 peças/);assert.equal(JSON.stringify(rows),before);}finally{ui.close();}
});
test('search normalizes accents, case and repeated spaces; filters summary and spreadsheets synchronously',()=>{
 const ui=setup([row()],[wood,{id:'other',nome:'Outra espécie',tipoCadastro:'m3',estoque:1}]);
 try{ui.render();ui.document.getElementById('pcBuscaEspecie').value='  TESTE   MÚSE ';assert.equal(ui.c.pcBuscarEspecie(),1);
 const sheets=ui.document.querySelectorAll('#planilhasM3Especies .planilha-especie');assert.equal(sheets[0].style.display,'');assert.equal(sheets[1].style.display,'none');
 const summaries=ui.document.querySelectorAll('[data-stock-species-v1036]');assert.equal([...summaries].find(n=>n.dataset.stockSpeciesV1036==='Teste Muse').hidden,false);assert.equal([...summaries].find(n=>n.dataset.stockSpeciesV1036==='Outra espécie').hidden,true);
 ui.render();assert.equal([...ui.document.querySelectorAll('[data-stock-species-v1036]')].find(n=>n.dataset.stockSpeciesV1036==='Outra espécie').hidden,true);
 ui.c.pcBuscarEspecie('');assert.equal(sheets[1].style.display,'');assert.equal(ui.document.querySelectorAll('[data-stock-species-v1036]')[1].hidden,false);
 }finally{ui.close();}
});
test('delegated input handles a replacement search field and clearing search without new subscriptions',()=>{
 const ui=setup();
 try{assert.equal(typeof ui.c.instalarBuscaEstoqueV1036,'function');ui.c.instalarBuscaEstoqueV1036();ui.c.instalarBuscaEstoqueV1036();
 const old=ui.document.getElementById('pcBuscaEspecie'),input=old.cloneNode();old.replaceWith(input);input.value='ausente';input.dispatchEvent(new ui.document.defaultView.Event('input',{bubbles:true}));assert.equal(ui.document.querySelector('.planilha-especie').style.display,'none');
 input.value='';input.dispatchEvent(new ui.document.defaultView.Event('search',{bubbles:true}));assert.equal(ui.document.querySelector('.planilha-especie').style.display,'');
 }finally{ui.close();}
});
test('stock summary isolates stock, unit, dry and planed rows; never invents dimensions or writes records',()=>{
 const rows=[row(),row({id:'area',tipoMedida:'m2',volume:9}),row({id:'green',estadoMadeira:'verde',volume:8}),row({id:'planed',acabamentoV992:'aplainado',volume:7})],ui=setup(rows),before=JSON.stringify(rows);
 try{ui.render();assert.match(ui.document.getElementById('estoqueResumoV1036').textContent,/10,0000 m³/);ui.c.estoquePlanilhaAtivo='estoque2';ui.render();assert.match(ui.document.querySelector('[data-stock-physical-v1036]').textContent,/0,0000 m³/);assert.equal(JSON.stringify(rows),before);}finally{ui.close();}
});
test('initial inventory committed by server appears as physical 10m3 in selected stock with no duplicate purchase',async()=>{
 const now=Date.UTC(2026,11,28,12);
 for(const stock of ['estoque1','estoque2']){
  const s=financeDbV804([['empresas/tenant/dados/sm2_madeiras/registros/muse',wood]]);
  const input={companyId:'tenant',id:randomUUID(),date:'2026-12-28',reference:'Teste Muse',stock,operation:'opening',acknowledged:true,lines:[{id:randomUUID(),madeiraId:'muse',tipoMedida:'m3',largura:100,espessura:100,comprimento:2,quantidade:5,volume:10,estadoMadeira:'seca',unitCents:null}]};
  await confirmInitialStockV811(s.db,s.identity,input,now);const writes=s.writes.length;await confirmInitialStockV811(s.db,s.identity,input,now+1);assert.equal(s.writes.length,writes);
  const rows=[...s.records].filter(([p])=>p.startsWith('empresas/tenant/dados/sm2_'+stock+'/registros/')).map(([,r])=>r),ui=setup(rows,[wood],stock);
  try{ui.render();assert.match(ui.document.querySelector('[data-stock-physical-v1036]').textContent,/10,0000 m³/);assert.equal(s.writes.length,writes);}finally{ui.close();}
 }
});
test('stock summary renders untrusted species literally using DOM text nodes',()=>{
 const name='<img src=x onerror=alert(1)>',ui=setup([row({madeira:name})],[{...wood,nome:name}]);
 try{ui.render();const card=ui.document.getElementById('estoqueResumoV1036');assert.equal(card.querySelector('img,script,svg'),null);assert.ok(card.textContent.includes(name));}finally{ui.close();}
});

test('real stock renderer retains catalog summary even when no physical entry exists',()=>{
 const ui=setup();
 try{
  ui.c.$=id=>ui.document.getElementById(id);ui.c.queueStockChartsV720=()=>{};ui.c.diferirRenderizacaoV595=()=>false;
  vm.runInContext(source('renderPlanilhasM3Especies'),ui.c);ui.c.renderPlanilhasM3Especies();
  assert.match(ui.document.getElementById('planilhasM3Especies').textContent,/Nenhum lançamento/);
  assert.match(ui.document.getElementById('estoqueResumoV1036').textContent,/10,0000 m³/);
 }finally{ui.close();}
});

test('species search alone tolerates phone keyboard spacing without depending on summary rendering',()=>{
 const ui=setup();
 try{assert.equal(ui.c.pcBuscarEspecie('  TESTE   MÚSE  '),1);assert.equal(ui.document.querySelectorAll('.planilha-especie')[1].style.display,'none');}
 finally{ui.close();}
});
