import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {parseExpressionAt} from 'acorn';
import {JSDOM} from 'jsdom';
import {financeDbV804} from './fixtures/finance-db.mjs';
import {confirmInitialStockV811} from '../Netlify/Funtions/lib/stock-purchase.mjs';
const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
const start=html.indexOf('const TEMPLATE=')+15,app=JSON.parse(html.slice(start,parseExpressionAt(html,start,{ecmaVersion:'latest'}).end));
function source(name){const m=new RegExp('function '+name+'\\s*\\(').exec(app);assert.ok(m,'Built chart function '+name);return app.slice(m.index,parseExpressionAt(app,m.index,{ecmaVersion:'latest'}).end);}
const wood={id:'muse',nome:'Teste Muse',tipoCadastro:'m3',estoque:10};
const row=(extra={})=>({id:'entry',madeiraId:'muse',madeira:'Teste Muse',tipoMedida:'m3',volume:12,...extra});
function setup({catalog=[wood],stock1=[],stock2=[],history=[],allowed=true}={}){
 const dom=new JSDOM('<section id="relatorios" class="active">'+readFileSync(new URL('../ui/stock-charts.html',import.meta.url),'utf8')+'</section>');
 const d=dom.window.document;let subscriptions=0;
 const c=vm.createContext({document:d,window:dom.window,navigator:{onLine:true},parent:{__smEmployeeCan:()=>allowed},Date,console,queueMicrotask,setTimeout:()=>0,clearTimeout(){},
 madeiras:structuredClone(catalog),estoque1Lancamentos:structuredClone(stock1),estoque2Lancamentos:structuredClone(stock2),movimentos:structuredClone(history),estoquePlanilhaAtivo:'estoque1',estoqueTipo:'m3',historicoEstoqueAtivo:'estoque1',historicoTipo:'m3',
 abrirHistoricoMovimentosV701:()=>subscriptions++,save(){throw Error('Chart must not persist');},
 esc:v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))});
 const ui=readFileSync(new URL('../ui/stock-charts.js',import.meta.url),'utf8');
 vm.runInContext(readFileSync(new URL('../public/stock-charts.mjs',import.meta.url),'utf8').replaceAll('export ','')+'\n'+ui.slice(0,ui.indexOf('function stockChartsAllowedV720')),c);
 for(const name of ['stockChartsAllowedV720','stockChartFormatV720','stockChartLabelV720','stockChartCatalogLabelV1038','queueStockChartsV720','movementChartMarkupV720','renderStockChartsV720','mountStockChartsV720'])
  if(app.includes('function '+name+'('))vm.runInContext(source(name),c);
 c.mountStockChartsV720();d.getElementById('stockChartsV720').open=true;d.getElementById('scFromV720').value='2026-12-01';d.getElementById('scToV720').value='2026-12-31';
 return {c,d,node:id=>d.getElementById(id),render:()=>c.renderStockChartsV720(),close:()=>dom.window.close(),subscriptions:()=>subscriptions};
}
test('new Teste Muse catalog species is selectable and visible with no physical stock or movements',()=>{
 const ui=setup(),before=JSON.stringify(ui.c.madeiras);
 try{ui.render();assert.ok([...ui.node('scSpeciesV720').options].some(o=>o.value==='Teste Muse'));assert.match(ui.node('scInventoryV720').textContent,/Teste Muse/);assert.match(ui.node('scInventoryV720').textContent,/Sem lançamento físico/);assert.match(ui.node('scInventoryV720').textContent,/10,0000 m³/);assert.match(ui.node('scStatsV720').textContent,/0,0000 m³/);assert.equal(JSON.stringify(ui.c.madeiras),before);}finally{ui.close();}
});
test('physical 12m3 remains 12, not 22, when the general catalog balance is 10',()=>{
 const ui=setup({stock1:[row()]});
 try{ui.render();assert.match(ui.node('scStatsV720').textContent,/12,0000 m³/);assert.doesNotMatch(ui.node('scStatsV720').textContent,/22,0000/);assert.match(ui.node('scInventoryV720').textContent,/Saldo no cadastro.*10,0000/);ui.node('scSpeciesV720').value='Teste Muse';ui.render();assert.equal(ui.node('scSpeciesV720').value,'Teste Muse');assert.match(ui.node('scInventoryTableV720').textContent,/12,0000 m³/);}finally{ui.close();}
});
test('species with no catalog balance still appears with unknown reference, never an invented physical quantity',()=>{
 const ui=setup({catalog:[{...wood,estoque:undefined}]});
 try{ui.render();assert.ok([...ui.node('scSpeciesV720').options].some(o=>o.value==='Teste Muse'));assert.match(ui.node('scInventoryV720').textContent,/não informado/);assert.match(ui.node('scStatsV720').textContent,/0,0000 m³/);}finally{ui.close();}
});
test('catalog and physical filters stay isolated by unit and physical stock',()=>{
 const ui=setup({catalog:[wood,{id:'area',nome:'Muse área',tipoCadastro:'m2',estoque:3}],stock1:[row()],stock2:[row({volume:4})]});
 try{ui.render();assert.ok(![...ui.node('scSpeciesV720').options].some(o=>o.value==='Muse área'));ui.node('scStockV720').value='estoque2';ui.render();assert.match(ui.node('scStatsV720').textContent,/4,0000 m³/);assert.match(ui.node('scInventoryV720').textContent,/10,0000 m³/);ui.node('scKindV720').value='m2';ui.render();assert.ok([...ui.node('scSpeciesV720').options].some(o=>o.value==='Muse área'));assert.ok(![...ui.node('scSpeciesV720').options].some(o=>o.value==='Teste Muse'));assert.match(ui.node('scStatsV720').textContent,/0,00 m²/);}finally{ui.close();}
});
test('refresh preserves selection, reflects new catalog rows offline and does not request more history',async()=>{
 const ui=setup();
 try{ui.render();ui.node('scSpeciesV720').value='Teste Muse';ui.c.madeiras.push({id:'new',nome:'Nova espécie',tipoCadastro:'m3',estoque:2});ui.c.navigator.onLine=false;const calls=ui.subscriptions();ui.c.queueStockChartsV720();await Promise.resolve();assert.equal(ui.node('scSpeciesV720').value,'Teste Muse');assert.ok([...ui.node('scSpeciesV720').options].some(o=>o.value==='Nova espécie'));assert.match(ui.node('scSyncV720').textContent,/Sem internet/);assert.equal(ui.subscriptions(),calls);}finally{ui.close();}
});
test('historical-only names remain selectable and do not become current stock',()=>{
 const ui=setup({catalog:[],history:[{madeira:'Espécie antiga',origem:'Estoque 1',tipo:'entrada',tipoCadastro:'m3',data:'20/12/2026',volume:8}]});
 try{ui.render();assert.ok([...ui.node('scSpeciesV720').options].some(o=>o.value==='Espécie antiga'));ui.node('scSpeciesV720').value='Espécie antiga';ui.render();assert.match(ui.node('scMovementTableV720').textContent,/8,0000 m³/);assert.match(ui.node('scInventoryV720').textContent,/Nenhum saldo/);}finally{ui.close();}
});
test('catalog labels are escaped in the real compiled dropdown, chart and numeric table',()=>{
 const name='<img src=x onerror=alert(1)>',ui=setup({catalog:[{...wood,nome:name}]});
 try{ui.render();for(const id of ['scSpeciesV720','scInventoryV720','scInventoryTableV720']){assert.equal(ui.node(id).querySelector('img,script,svg[onload]'),null);assert.ok(ui.node(id).textContent.includes(name));}}finally{ui.close();}
});
test('employee without stock permission gets no chart or extra history request',()=>{
 const ui=setup({allowed:false});try{ui.render();assert.equal(ui.node('stockChartsV720').hidden,true);assert.equal(ui.node('scInventoryV720').textContent,'');assert.equal(ui.subscriptions(),0);}finally{ui.close();}
});
test('confirmed initial 10m3 reaches charts once in either stock and never includes the general catalog 10 twice',async()=>{
 const now=Date.UTC(2026,11,28,12);
 for(const stock of ['estoque1','estoque2']){
  const s=financeDbV804([['empresas/tenant/dados/sm2_madeiras/registros/muse',wood]]);
  const input={companyId:'tenant',id:randomUUID(),date:'2026-12-28',reference:'Teste Muse',stock,operation:'opening',acknowledged:true,lines:[{id:randomUUID(),madeiraId:'muse',tipoMedida:'m3',largura:100,espessura:100,comprimento:2,quantidade:5,volume:10,estadoMadeira:'seca',unitCents:null}]};
  await confirmInitialStockV811(s.db,s.identity,input,now);const writes=s.writes.length;await confirmInitialStockV811(s.db,s.identity,input,now+1);assert.equal(s.writes.length,writes);
  const rows=[...s.records].filter(([p])=>p.startsWith('empresas/tenant/dados/sm2_'+stock+'/registros/')).map(([,r])=>r);
  const history=[...s.records].filter(([p])=>p.startsWith('empresas/tenant/dados/sm2_movimentos/registros/')).map(([,r])=>r);
  const ui=setup(stock==='estoque1'?{stock1:rows,history}:{stock2:rows,history});
  try{ui.node('scStockV720').value=stock;ui.render();assert.match(ui.node('scStatsV720').textContent,/10,0000 m³/);assert.doesNotMatch(ui.node('scStatsV720').textContent,/20,0000/);assert.match(ui.node('scMovementTableV720').textContent,/10,0000 m³/);assert.equal(s.writes.length,writes);}finally{ui.close();}
 }
});

test('unit opening posted marker preserves existing one-time physical opening behavior',()=>{
 const catalog=[{id:'unit',nome:'Poste Muse',tipoCadastro:'unidade',estoque:3}],ui=setup({catalog});
 try{
  ui.node('scKindV720').value='unidade';ui.render();assert.match(ui.node('scStatsV720').textContent,/3 un\./);
  ui.c.madeiras[0].unitOpeningPostedV912=true;
  ui.c.estoque1Lancamentos.push({id:'posted',madeira:'Poste Muse',tipoMedida:'unidade',volume:3,quantidade:3});
  ui.render();assert.match(ui.node('scStatsV720').textContent,/3 un\./);assert.doesNotMatch(ui.node('scStatsV720').textContent,/6 un\./);
 }finally{ui.close();}
});
