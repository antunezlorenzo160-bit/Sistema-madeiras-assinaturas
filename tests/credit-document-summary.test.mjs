import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {creditDocumentSummaryV1002,creditMoneyV978} from '../public/customer-credit.mjs';
import {normalizeSharedDocument} from '../Netlify/Funtions/lib/document-share.mjs';
const money=n=>(n/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const order={id:'replacement',cliente:'Cliente',clienteIdV938:'client',creditIntentV978:{customerId:'client',amountCents:2700},exchangeV990:{returnIds:['return']},itens:[{madeira:'Garapeira',volume:.036,valorMaterial:90,valor:108,valorServicos:18,tipoMedida:'m3'}]};
test('108 total minus 27 credit yields 81, distinguishes planned from applied and never changes commercial data',()=>{
 const before=JSON.stringify(order),planned=creditDocumentSummaryV1002(order,10800);assert.equal(planned[0].cents,-2700);assert.equal(planned[1].cents,8100);assert.match(planned[0].label,/previsto/);assert.equal(JSON.stringify(order),before);
 const confirmed={...order,creditAppliedV978:{amountCents:2700}};assert.match(creditDocumentSummaryV1002(confirmed,10800)[0].label,/utilizado/);assert.deepEqual(creditDocumentSummaryV1002({},10800),[]);
 assert.equal(creditDocumentSummaryV1002({creditIntentV978:{amountCents:10800}},10800)[1].cents,0);assert.throws(()=>creditDocumentSummaryV1002({creditIntentV978:{amountCents:10801}},10800),/Confira/);
});
function screen(){
 const nodes=new Map();class Node{constructor(){this.children=[];this.style={};this.textContent='';}append(...children){for(const n of children){this.children.push(n);n.parentElement=this;if(n.id)nodes.set(n.id,n);}}replaceChildren(){this.children=[];this.textContent='';}setAttribute(){}get text(){return this.textContent+' '+this.children.map(n=>n.text).join(' ');}}
 const root=new Node(),stat=new Node(),total=new Node();root.append(stat);stat.append(total);nodes.set('orcTotal',total);
 const c={creditDocumentSummaryV1002,creditMoneyV978,window:{},document:{getElementById:id=>nodes.get(id)||null,createElement:()=>new Node()},setTimeout(){},empresaV456:'tenant',authV456:{currentUser:{uid:'owner'}},exchangeDraftV990:{creditLimitCents:2700},exchangeBalanceV990:2700,exchangeSessionV990:'tenant:owner'};vm.createContext(c);vm.runInContext(readFileSync(new URL('../ui/customer-credit.js',import.meta.url),'utf8'),c);vm.runInContext('creditBudgetTotalV978=()=>10800',c);return {c,nodes,root};
}
test('live budget screen shows the same credit and difference; stale balance becomes a conferir rather than a paid assertion',()=>{
 const s=screen();s.c.creditRenderSummaryV1002();const host=s.nodes.get('creditSummaryV1002');assert.equal(host.hidden,false);assert.match(host.text,/27,00/);assert.match(host.text,/81,00/);assert.match(host.text,/previsto/);
 s.c.exchangeBalanceV990=null;s.c.creditRenderSummaryV1002();assert.match(host.textContent,/Confira o saldo/);assert(!host.children.some(n=>n.text.includes('81,00')));
});
test('generated shared budget and saved order include net totals while preserving gross 108 and print summary markup',()=>{
 const raw=readFileSync(new URL('../public/index.html',import.meta.url),'utf8'),app=JSON.parse(raw.match(/const TEMPLATE\s*=\s*("(?:\\.|[^"\\])*")/)[1]);
 const start=app.indexOf('function documentoCompartilhadoDados(button){'),end=app.indexOf('// Use only the phone',start),ctx={creditDocumentSummaryV1002,lerEmpresaDocumentoV421:()=>({nome:'Madeireira'}),orcamento:order.itens,orcamentosGuardados:[order],aplicarCobrancaOrcamento:x=>x,budgetExtraSnapshotV950:()=>order,totaisOrcItens:()=>({subtotal:90,servicos:18,total:108}),budgetContactLinesV950:()=>[],documentoCompartilhadoMapaPacotesV905:()=>new Map(),chaveAgrupamentoItem:()=> 'line',documentoCompartilhadoTotaisProdutosV907:()=>[],nomeClientePedido:o=>o.cliente,dataEntregaBR:()=>'',documentoCompartilhadoTotalPacotesV905:()=>[],ordenarGruposPorEspecie:x=>x,agruparItensMedida:x=>x,documentoCompartilhadoItem:()=>({produto:'Garapeira',quantidade:'1 pç',medidas:'5 × 12 cm × 6 m',volume:'0,036 m³',valor:'R$ 90,00'}),num4:n=>String(n),num2:n=>String(n),moeda:n=>money(Math.round(n*100)),$:id=>({value:id==='orcCliente'?'Cliente':'0'}),window:{}};
 vm.createContext(ctx);vm.runInContext(app.slice(start,end),ctx);
 for(const mode of ['orcamento','pedido']){const doc=ctx.documentoCompartilhadoDados({dataset:{shareDocument:mode},closest:()=>({id:'orcGuardado_replacement'})});const totals=doc.totais;assert.equal(totals.find(r=>r.rotulo==='Total').valor,money(10800));assert.match(totals.at(-2).valor,/27,00/);assert.match(totals.at(-1).valor,/81,00/);assert.match(totals.at(-2).rotulo,/previsto/);normalizeSharedDocument(doc);}
 order.creditAppliedV978={amountCents:2700};try{const doc=ctx.documentoCompartilhadoDados({dataset:{shareDocument:'pedido'},closest:()=>({id:'orcGuardado_replacement'})});assert.match(doc.totais.at(-2).rotulo,/utilizado/);assert.match(doc.totais.at(-1).valor,/81,00/);}finally{delete order.creditAppliedV978;}
 const saved=app.slice(app.indexOf('function htmlPlanilhaOrcamentoGuardado('),app.indexOf('function pedidosConfirmadosOrdenados('));assert.match(saved,/creditSummaryHtmlV1002\(o,Math.round\(t.total\*100\)\)/);assert.match(app,/creditRenderSummaryV1002\(\);\n}/);
 const ui=readFileSync(new URL('../ui/customer-credit.js',import.meta.url),'utf8');assert(!ui.slice(ui.indexOf('function creditRenderSummaryV1002')).includes('no-print'));
});
