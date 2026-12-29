import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {parseExpressionAt} from 'acorn';
const require=createRequire(import.meta.url),{JSDOM}=require(process.env.SM_SELECT_JSDOM||'jsdom');
const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
const app=JSON.parse(html.match(/const TEMPLATE\s*=\s*("(?:\\.|[^"\\])*")/)[1]);
function fn(name){
 const match=new RegExp('(?:async\\s+)?function '+name+'\\s*\\(').exec(app);assert(match,'built function '+name);
 return app.slice(match.index,parseExpressionAt(app,match.index,{ecmaVersion:'latest'}).end);
}
function setup(orders=[]){
 const dom=new JSDOM('<body><section id="orcamento" class="active"><div id="listaOrcGuardados"></div></section><button id="origin">Origem</button></body>',{url:'https://test.invalid'});
 const document=dom.window.document,writes=[],alerts=[],reorders=[],consumed=[];
 let online=true,fail=false,credit=0;
 const c=vm.createContext({window:dom.window,document,console,Date,Set,Map,Number,String,JSON,Promise,
 orcamentosGuardados:orders,orcSubaba:'guardados',conexaoOnline:()=>online,
 alert:text=>alerts.push(text),prompt:()=>assert.fail('native prompt'),confirm:()=>assert.fail('native confirm'),
 validarControleVendaLargurasV353:()=>({ok:true}),validarControleVendaComprimentosV370:()=>({ok:true}),
 COL:{orcamentosGuardados:'orders'},STORAGE:{orcamentosGuardados:'orders'},
 gravarDoc:async(col,id,data)=>{if(fail)throw Error('write failed');writes.push({col,id,data});},
 creditConfirmOrderV978:async(o,next)=>{credit++;return {...next,creditConfirmed:true};},
 consumirExcecoesConfirmacaoV379:async(items,id)=>consumed.push(id),
 alterarOrdemPedido:async(id,n)=>reorders.push({id,n}),renderPlanilhasM3Especies(){},pcAtualizarPlanilhaDirecionada(){},
 renderOrcamentosGuardadosBaseV1039(){const host=document.getElementById('listaOrcGuardados');host.replaceChildren();const p=document.createElement('p');p.textContent=orders.length?'Registro local preservado':'Nenhum orçamento ou pedido nesta lista.';host.append(p);}
 });
 dom.window.__v456Local={setItem(){}};
 vm.runInContext(readFileSync(new URL('../ui/budget-price-guard.js',import.meta.url),'utf8'),c);
 vm.runInContext(fn('normalizarDataEntrega')+'\n'+fn('dataEntregaBR')+'\n'+fn('nomeClientePedido')+'\n'+readFileSync(new URL('../ui/orders-confirmation.js',import.meta.url),'utf8')+'\n'+fn('confirmarCompraOrcamento'),c);
 const form=()=>document.querySelector('dialog form');
 const submit=(date,position)=>{const f=form();assert(f);f.elements.dataEntrega.value=date;f.elements.dataEntrega.dispatchEvent(new dom.window.Event('input'));if(position!==undefined)f.elements.posicao.value=String(position);f.dispatchEvent(new dom.window.Event('submit',{cancelable:true}));};
 return {c,dom,document,writes,alerts,reorders,consumed,form,submit,credit:()=>credit,setOnline:v=>online=v,setFail:v=>fail=v};
}
const pending=(extra={})=>({id:'new',status:'pendente',cliente:'Cliente fictício',itens:[],...extra});
test('built confirmation uses one in-app dialog, literal customer text and no native prompt/confirm',async()=>{
 const s=setup([pending({cliente:'<img src=x onerror=alert(1)>'})]);s.document.getElementById('origin').focus();
 const task=s.c.confirmarCompraOrcamento('new');
 assert(s.form());assert.equal(s.writes.length,0);assert.equal(s.document.querySelector('dialog img'),null);
 assert.match(s.document.querySelector('dialog').textContent,/<img src=x/);
 assert.equal(s.document.querySelector('dialog').getAttribute('aria-modal'),'true');
 s.submit('2026-12-30');await task;assert.equal(s.writes.length,1);assert.equal(s.writes[0].data.dataEntrega,'2026-12-30');assert.equal(s.document.activeElement.id,'origin');assert.equal(s.document.querySelector('dialog'),null);s.dom.window.close();
});
test('cancel and Escape perform no write, credit call, consumption or reorder',async()=>{
 for(const escape of [false,true]){
  const s=setup([pending({creditIntentV978:{amountCents:100}})]),task=s.c.confirmarCompraOrcamento('new');
  if(escape)s.document.querySelector('dialog').dispatchEvent(new s.dom.window.Event('cancel',{cancelable:true}));
  else s.form().querySelector('button[type=button]').click();
  await task;assert.equal(s.writes.length,0);assert.equal(s.credit(),0);assert.equal(s.consumed.length,0);assert.equal(s.reorders.length,0);s.dom.window.close();
 }
});
test('invalid delivery date or fractional position stays in dialog and cannot write',async()=>{
 const s=setup([pending()]),task=s.c.confirmarCompraOrcamento('new');
 s.submit('',1);assert.match(s.document.querySelector('[role=alert]').textContent,/data/);assert.equal(s.writes.length,0);
 s.submit('2026-12-30',1.5);assert.match(s.document.querySelector('[role=alert]').textContent,/inteira/);assert.equal(s.writes.length,0);
 s.submit('2026-12-30',1);await task;assert.equal(s.writes.length,1);s.dom.window.close();
});
test('queue counts only confirmed orders on same date and preserves first-position priority and reorder',async()=>{
 const s=setup([pending(),{id:'a',status:'confirmado',dataEntrega:'2026-12-30'},{id:'b',status:'confirmado',dataEntrega:'2026-12-30'},{id:'c',status:'confirmado',dataEntrega:'2026-12-31'},{id:'d',status:'pendente',dataEntrega:'2026-12-30'}]);
 const task=s.c.confirmarCompraOrcamento('new');s.submit('2026-12-30',1);await task;
 assert.equal(s.writes[0].data.ordemFila,3);assert.equal(s.writes[0].data.urgencia,'alta');assert.equal(s.reorders[0].n,1);assert.equal(s.consumed[0],'new');s.dom.window.close();
});
test('date changes update queue default; submit recalculates it after concurrent arrivals',async()=>{
 const s=setup([pending({dataEntrega:'2026-12-30'}),{id:'a',status:'confirmado',dataEntrega:'2026-12-30'}]),task=s.c.confirmarCompraOrcamento('new');
 assert.equal(s.form().elements.posicao.value,'2');const d=s.form().elements.dataEntrega;d.value='2026-12-31';d.dispatchEvent(new s.dom.window.Event('input'));assert.equal(s.form().elements.posicao.value,'1');
 s.c.orcamentosGuardados.push({id:'newArrival',status:'confirmado',dataEntrega:'2026-12-31'});
 s.form().dispatchEvent(new s.dom.window.Event('submit',{cancelable:true}));await task;assert.equal(s.writes[0].data.ordemFila,2);assert.equal(s.reorders[0].n,1);s.dom.window.close();
});
test('double click opens only one confirmation, writes once; rejected write releases guard for retry',async()=>{
 const s=setup([pending()]),first=s.c.confirmarCompraOrcamento('new'),second=s.c.confirmarCompraOrcamento('new');await second;
 assert.equal(s.document.querySelectorAll('dialog').length,1);s.setFail(true);s.submit('2026-12-30');await first;assert.equal(s.consumed.length,0);assert.equal(s.c.orcamentosGuardados[0].status,'pendente');
 s.setFail(false);const retry=s.c.confirmarCompraOrcamento('new');s.submit('2026-12-30');await retry;assert.equal(s.writes.length,1);
 await s.c.confirmarCompraOrcamento('new');assert.equal(s.document.querySelector('dialog'),null);s.dom.window.close();
});
test('order confirmed elsewhere while dialog open is not written again',async()=>{
 const s=setup([pending()]),task=s.c.confirmarCompraOrcamento('new');s.c.orcamentosGuardados[0].status='confirmado';s.submit('2026-12-30');await task;assert.equal(s.writes.length,0);s.dom.window.close();
});
test('initial empty list shows loading, offline and failure honestly; cached rows remain visible',()=>{
 const s=setup();s.c.renderOrcamentosGuardados();assert.match(s.document.getElementById('listaOrcGuardados').textContent,/Carregando/);assert.doesNotMatch(s.document.body.textContent,/Nenhum orçamento/);
 s.setOnline(false);s.c.renderOrcamentosGuardados();assert.match(s.document.body.textContent,/Sem conexão/);
 s.c.atualizarEstadoPedidosV1039('erro');assert.match(s.document.body.textContent,/Não foi possível atualizar/);
 s.c.orcamentosGuardados.push(pending());s.c.renderOrcamentosGuardados();assert.match(s.document.body.textContent,/Registro local preservado/);
 s.setOnline(true);s.c.atualizarEstadoPedidosV1039('carregando');assert.match(s.document.body.textContent,/Atualizando/);
 s.c.atualizarEstadoPedidosV1039('pronto');assert.equal(s.document.querySelector('[role=status]'),null);s.dom.window.close();
});
test('first applied server response marks empty list ready even with no changed rows; reset and observer error update status',async()=>{
 const s=setup(),keys=['madeiras','est1','est2','cargas','orcamento','orcGuardados','servicos'],snap={exists:()=>false};
 Object.assign(s.c,{cadastroSyncRodando:false,orcMutationVersion:0,cargaMutationVersionV396:0,cargaMutationDepthV396:0,contadorAutoCadastro:0,db:{},sessaoSyncV428:0,cancelamentosV428:[],agendamentoV428:null,observadoresBloqueadosV429:false,reprocessarV428:false,
 offlineOps:()=>[],confirmacoesPendentesV700:new Set(),
 dadosEscutadosV428:new Map(keys.map(k=>[k,snap]).concat([['teste',snap]])),colecoesEscutadasV428:keys.map(k=>[k,k]),
 madeiras:[],estoque1Lancamentos:[],estoque2Lancamentos:[],carregamentos:[],movimentos:[],orcamento:[],servicosM3:{},ultimoTesteAutomaticoVisto:0,
 setBootStep(){},docsParaArray:()=>[],temOperacoesPendentesV428:()=>false,assinaturaMadeiras:JSON.stringify,assinaturaLancamentos:JSON.stringify,normalizarMadeiras:x=>x,aplicarCobrancaOrcamento:x=>x,
 renderOrcamento(){},renderHistoricoEntregas(){},marcarSyncOk(){},marcarSyncErro:e=>{throw e;},clearTimeout(){},agendarAplicacaoV428(){}});
 vm.runInContext(fn('sincronizarSomenteCadastros')+'\n'+fn('encerrarObservadoresV428')+'\n'+fn('falhaObservadorV428'),s.c);
 await s.c.sincronizarSomenteCadastros();assert.equal(s.document.querySelector('[role=status]'),null);assert.match(s.document.body.textContent,/Nenhum orçamento/);
 s.c.encerrarObservadoresV428();assert.match(s.document.body.textContent,/Carregando/);
 // Restore normal external error reporting; the observer must leave the explicit failure message.
 s.c.marcarSyncErro=()=>{};s.c.falhaObservadorV428({code:'permission-denied'},'orders');assert.match(s.document.body.textContent,/Não foi possível atualizar/);s.dom.window.close();
});
test('credit/exchange builds still use their server confirmation only after in-app acceptance',async()=>{
 const source=fn('confirmarCompraOrcamento');
 assert(!/\b(?:prompt|confirm)\s*\(/.test(source));
 if(process.env.CONTEXT==='deploy-preview'){
  for(const extra of [{creditIntentV978:{amountCents:100}},{exchangeV990:{customerId:'fictitious'}}]){
   const s=setup([pending(extra)]),task=s.c.confirmarCompraOrcamento('new');assert.equal(s.credit(),0);s.submit('2026-12-30');await task;assert.equal(s.credit(),1);assert.equal(s.writes.length,0);assert.equal(s.c.orcamentosGuardados[0].creditConfirmed,true);s.dom.window.close();
  }
 }else assert.doesNotMatch(source,/creditConfirmOrderV978/);
});

