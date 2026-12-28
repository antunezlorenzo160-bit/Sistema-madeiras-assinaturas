import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {parseExpressionAt} from 'acorn';
import {applyMovementHistoryV1035} from '../scripts/movement-history-build.mjs';
import {JSDOM} from 'jsdom';
import {planedStockMatchesV992} from '../public/planed-stock.mjs';
import {closedReturnQuantityV997} from '../public/closed-return-display.mjs';
import {financeDbV804} from './fixtures/finance-db.mjs';
import {confirmInitialStockV811,confirmStockPurchase} from '../Netlify/Funtions/lib/stock-purchase.mjs';

const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const start = html.indexOf('const TEMPLATE=') + 'const TEMPLATE='.length;
let end = start + 1;
for (; end < html.length; end++) {
  if (html[end] === '\\') { end++; continue; }
  if (html[end] === '"') { end++; break; }
}
const app = JSON.parse(html.slice(start, end));
function source(name) {
  const found = new RegExp('(?:async\\s+)?function '+name+'\\s*\\(').exec(app);
  assert.ok(found, 'Built function exists: '+name);
  return app.slice(found.index, parseExpressionAt(app, found.index, {ecmaVersion:'latest'}).end);
}
function setup(rows, kind='m3', stock='estoque1') {
  const dom = new JSDOM('<body><section id="estoque" class="tab active"><div id="estoquePrincipalPainel"></div><div id="estoqueHistoricoPainel" class="ativo"><h2 id="tituloHistoricoEstoque"></h2><p id="notaHistoricoEstoque"></p><div id="historicoPlanilhasEstoque"></div></div></section></body>');
  const document = dom.window.document;
  const number = digits => value => Number(value || 0).toLocaleString('pt-BR', {minimumFractionDigits:digits,maximumFractionDigits:digits});
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let subscriptions=0;
  const context = vm.createContext({
    document, window:{}, $:id=>document.getElementById(id), movimentos:rows,
    planedStockMatchesV992,closedReturnQuantityV997,madeiras:[],estoque1Lancamentos:[],estoque2Lancamentos:[],
    historicoEstoqueAtivo:stock,historicoTipo:kind,historicoEspessuraAtiva:{},historicoLarguraAtiva:{},
    lotePacotesEmCurso:false,diferirRenderizacaoV595:()=>false,
    abrirHistoricoMovimentosV701:()=>subscriptions++,
    num4:number(4),num2:number(2),numM1:number(1),numCm:number(1),numCompOrc:number(2),
    esc,encodeURIComponent,decodeURIComponent,setTimeout:()=>0,
    pcAtualizarMetricasSelecaoAtual(){},pcBuscarEspecie(){},
    separarDataHoraBR:(value,ts)=>({data:'28/12/2026',hora:new Date(ts||0).toISOString().slice(11,19)}),
    ordenarHistoricoMaisRecente:(a,b)=>Number(b.atualizadoEm||0)-Number(a.atualizadoEm||0)
  });
  for(const name of [
    'isLastroM3V825','isLinearTotalV744','lastroLabelV826',
    'historicoCadastroM2','historicoChaveProdutoM2','historicoInfoProdutoM2','historicoOrigemDestino',
    'medidaHistoricoV1035',
    'renderHistoricoPlanilhasM3','renderHistoricoPlanilhasM2','renderHistoricoPlanilhasGranel',
    'renderHistoricoPlanilhasLinearV1035','renderHistoricoPlanilhasEstoque'
  ]) {
    if (app.includes('function '+name+'(')) vm.runInContext(source(name),context);
  }
  return {
    context,document,host:document.getElementById('historicoPlanilhasEstoque'),
    render(){vm.runInContext('renderHistoricoPlanilhasEstoque()',context);},
    subscriptions:()=>subscriptions,close:()=>dom.window.close()
  };
}
const now=Date.UTC(2026,11,28,12);
async function opening(kind='m3',stock='estoque1') {
  const wood={nome:'Teste Muse',tipoCadastro:kind,...(kind==='linear'?{regrasLinear:[{tipo:'Ripa',codigo:'R1'}]}:{})};
  const s=financeDbV804([['empresas/tenant/dados/sm2_madeiras/registros/teste-muse',wood]]);
  const line={
    id:randomUUID(),madeiraId:'teste-muse',tipoMedida:kind,estadoMadeira:'seca',unitCents:null,
    ...(kind==='linear'?{largura:0,espessura:0,comprimento:2,quantidade:5,volume:10,produto:'Ripa',codigoProduto:'R1'}:
       kind==='m2'?{largura:100,espessura:0,comprimento:2,quantidade:5,volume:10}:
       kind==='granel'?{largura:0,espessura:0,comprimento:0,quantidade:10,volume:10}:
       {largura:100,espessura:100,comprimento:2,quantidade:5,volume:10})
  };
  const input={companyId:'tenant',id:randomUUID(),date:'2026-12-28',reference:'Teste Muse',stock,operation:'opening',acknowledged:true,lines:[line]};
  const result=await confirmInitialStockV811(s.db,s.identity,input,now);
  const rows=[...s.records].filter(([p])=>p.startsWith('empresas/tenant/dados/sm2_movimentos/registros/')).map(([,v])=>structuredClone(v));
  assert.equal(rows.length,1,'opening commits exactly one movement');
  const stockRow=s.records.get('empresas/tenant/dados/sm2_'+stock+'/registros/'+result.receipt.lines[0].stockId);
  assert.equal(stockRow.volume,10);
  assert.equal(rows[0].tipo,'entrada');
  assert.equal(rows[0].volume,10);
  assert.equal(rows[0].origem,stock==='estoque2'?'Estoque 2':'Estoque 1');
  const writes=s.writes.length;
  await confirmInitialStockV811(s.db,s.identity,input,now+1);
  assert.equal(s.writes.length,writes,'retry cannot duplicate stock or movement');
  return {rows,s,input};
}
for (const kind of ['m3','m2','linear','granel']) {
  test('confirmed '+kind+' entry reaches actual movement table with 10 units in each stock',async()=>{
    for(const stock of ['estoque1','estoque2']) {
      const {rows,s}=await opening(kind,stock),before=JSON.stringify(rows),writes=s.writes.length;
      const ui=setup(rows,kind,stock);
      try {
        ui.render();
        assert.match(ui.host.textContent,/Teste Muse/);
        assert.equal(ui.host.querySelectorAll('tbody tr').length,1);
        assert.match(ui.host.textContent,kind==='linear'?/10,00 m(?![³²])/:kind==='m2'?/10,00 m²/:/10,0000 m³/);
        assert.match(ui.host.textContent,/Entrada/);
        assert.equal(JSON.stringify(rows),before,'rendering does not rewrite movements');
        assert.equal(s.writes.length,writes,'rendering never writes to the database');
      } finally {ui.close();}
    }
  });
}
test('existing volume-only m3 movement is not silently dropped for missing dimensions',()=>{
  const rows=[{id:'legacy-volume',madeira:'Teste Muse',tipoCadastro:'m3',tipo:'entrada',origem:'Estoque 1',volume:10,atualizadoEm:now}];
  const ui=setup(rows),before=JSON.stringify(rows);
  try {
    ui.render();
    assert.equal(ui.host.querySelectorAll('tbody tr').length,1);
    assert.match(ui.host.textContent,/10,0000 m³/);
    assert.match(ui.host.textContent,/não informad/);
    assert.equal(JSON.stringify(rows),before);
  } finally {ui.close();}
});
test('history labels and source data remain isolated by stock and unit',async()=>{
  const {rows}=await opening('linear');
  const ui=setup(rows,'linear','estoque2');
  try {ui.render();assert.equal(ui.host.querySelectorAll('tbody tr').length,0);}
  finally {ui.close();}
});
test('linear selector is present and stored history mode supports linear',()=>{
  assert.ok(/data-histtipo="linear"/.test(app), "History has a linear selector");
  assert.ok(/let historicoTipo=\[[^\]]*'linear'[^\]]*\]/.test(app), 'Stored history mode supports linear');
});
test('movement rendering requests the existing lazy loader only while the history panel is active',()=>{
  const ui=setup([]);
  try {
    ui.render();assert.equal(ui.subscriptions(),1);
    ui.document.getElementById('estoqueHistoricoPainel').classList.remove('ativo');
    ui.render();assert.equal(ui.subscriptions(),1);
  } finally {ui.close();}
});
test('stock header is explicitly hidden in history even during overlapping navigation classes',()=>{
  const dom=new JSDOM('<body class="estoque-fixo-v477 historico-topo-v507"><div id="estoqueFerramentasV492">Estoque</div><span id="estoqueTituloFixoV633">Planilha</span></body>');
  try {
    const styles=[...app.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].find(m=>m[0].includes('movement-history-v1035'));
    assert.ok(styles,'scoped history CSS is included in the built app');
    const style=dom.window.document.createElement('style');style.textContent=styles[1];dom.window.document.head.append(style);
    for(const id of ['estoqueFerramentasV492','estoqueTituloFixoV633'])
      assert.equal(dom.window.getComputedStyle(dom.window.document.getElementById(id)).display,'none');
  } finally {dom.window.close();}
});

test('movement finishing is idempotent on the built app',()=>{
  assert.equal(applyMovementHistoryV1035(app),app);
});
test('linear history escapes catalog and partner text without mutating the records',()=>{
  const rows=[{id:'text',madeira:'<img src=x onerror=alert(1)>',produto:'<svg onload=alert(1)>',tipoCadastro:'linear',tipo:'entrada',origem:'Estoque 1',fornecedorOrigem:'<script>bad()</script>',volume:10,quantidade:0,comprimento:0,atualizadoEm:now}];
  const ui=setup(rows,'linear'),before=JSON.stringify(rows);
  try {
    ui.render();
    assert.equal(ui.host.querySelectorAll('img,svg,script').length,0);
    assert.ok(ui.host.textContent.includes('<img src=x onerror=alert(1)>'));
    assert.match(ui.host.textContent,/10,00 m/);
    assert.equal(JSON.stringify(rows),before);
  } finally {ui.close();}
});

test('a new purchase entry is committed once and displayed after initial stock in the same history',async()=>{
  for(const stock of ['estoque1','estoque2']){
    const {s,input}=await opening('m3',stock);
    const purchase={companyId:'tenant',id:randomUUID(),date:input.date,supplier:'Fornecedor Teste Muse',reference:'Entrada nova',stock,freightCents:0,otherCents:0,freightIncluded:true,otherIncluded:true,lines:input.lines.map(line=>({...line,id:randomUUID(),unitCents:1000}))};
    await confirmStockPurchase(s.db,s.identity,purchase,now+1000);
    const writes=s.writes.length;
    await confirmStockPurchase(s.db,s.identity,purchase,now+2000);
    assert.equal(s.writes.length,writes);
    const rows=[...s.records].filter(([p])=>p.startsWith('empresas/tenant/dados/sm2_movimentos/registros/')).map(([,row])=>structuredClone(row));
    assert.equal(rows.length,2);
    const ui=setup(rows,'m3',stock),before=JSON.stringify(rows);
    try {
      ui.render();
      assert.equal(ui.host.querySelectorAll('tbody tr').length,2);
      assert.match(ui.host.textContent,/Fornecedor Teste Muse/);
      assert.match(ui.host.textContent,/20,0000 m³/);
      assert.equal(JSON.stringify(rows),before);
    } finally {ui.close();}
  }
});
