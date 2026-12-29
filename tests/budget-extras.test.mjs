import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';
import {orderCommercialV767,orderDocumentV767,orderSurchargeV950} from '../public/order-document.mjs';
import {crmDocumentValue} from '../public/crm.mjs';
import {projectOrderCopyV771,orderCopyLineKeyV771} from '../public/order-copy.mjs';
import {normalizeSharedDocument} from '../Netlify/Funtions/lib/document-share.mjs';
import {orderReceiptAction} from '../Netlify/Funtions/lib/order-receipts.mjs';
import {customerHistoryDb} from './fixtures/customer-history-db.mjs';
const item={id:'line',tipoMedida:'unidade',madeira:'Pinus',quantidade:1,valor:100},order={id:'quote',status:'confirmado',cliente:'Cliente de teste',telefone:'49999991234',desconto:10,itens:[item],acrescimoV950:{centavos:5000,descricao:'Entrega especial'}};
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('fixed surcharge follows discount once and agrees with CRM, frozen attachments, copy and receipt total',async()=>{
 const before=JSON.stringify(order),pricing=orderCommercialV767(order,true);assert.equal(pricing.totalCents,14000);assert.equal(pricing.discountCents,1000);assert.equal(pricing.surchargeCents,5000);assert.equal(crmDocumentValue(order),14000);
 const snapshot=orderDocumentV767(order);assert.equal(snapshot.lines[0].parts.reduce((a,b)=>a+b,0),9000);assert.equal(snapshot.totalCents,14000);assert.equal(snapshot.surchargeDescription,'Entrega especial');
 const copy=projectOrderCopyV771(snapshot,[],{[orderCopyLineKeyV771(snapshot.lines[0],[])]:50});assert.equal(copy.totalCents,9500);assert.equal(copy.surchargeCents,5000);assert.equal(JSON.stringify(order),before);
 const s=customerHistoryDb();s.records.set('empresas/tenant/dados/sm2_orcamentos_guardados/registros/quote',order);
 const result=await orderReceiptAction(s.db,{uid:'owner',emailVerified:true},{action:'order-paid',orderId:'quote',amountCents:14000,date:'2026-12-07',acknowledged:true},Date.UTC(2026,11,7,16));assert.equal(result.paidCents,14000);
});
test('service percentages and cent rounding keep surcharge separate; invalid adjustments reject',()=>{
 const service={...order,itens:[{...item,tipoMedida:'m3',volume:1,espessura:5,largura:20,comprimento:3,endireitamento:true,precoEndireitamento:10}]};assert.equal(orderCommercialV767(service,true).totalCents,14900);assert.equal(crmDocumentValue(service),14900);
 const old={...order};delete old.acrescimoV950;assert.equal(orderCommercialV767(old,true).totalCents,9000);assert(!Object.hasOwn(orderDocumentV767(old),'surchargeCents'));
 for(const centavos of [-1,1.5,NaN,Infinity,'100',100000000000001])assert.throws(()=>orderSurchargeV950({acrescimoV950:{centavos,descricao:''}}));
 assert.throws(()=>orderSurchargeV950({acrescimoV950:{centavos:0,descricao:'x'.repeat(301)}}));assert.deepEqual(orderSurchargeV950({}),{centavos:0,descricao:''});
});
function ui(){
 const nodes=new Map(),storage=new Map(),queued=[],alerts=[],node=id=>{if(!nodes.has(id))nodes.set(id,{value:'',dataset:{},textContent:'',addEventListener(){}});return nodes.get(id);};
 const store={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
 const ctx={creditPrepareSharedDocumentV1003:async()=>{},console,Date,Number,String,JSON,Map,Set,Math,crypto:{randomUUID:()=> 'new-quote'},setTimeout(){},orderSurchargeV950,document:{getElementById:node},$:node,window:{__v456Local:store,__v456Session:store},STORAGE:{cliente:'client',orcamentosGuardados:'orders'},parent:{__smEmployeeCan:()=>true},orcamentoGuardadoEmEdicao:null,orcamento:[item],orcamentosGuardados:[],resumoOrcOculto:false,empresaV456:'tenant',COL:{orcamento:'lines',orcamentosGuardados:'orders'},db:{},aplicarCobrancaOrcamento:x=>x,agruparItensMedida:x=>x,validarControleVendaLargurasV353:()=>({ok:true}),validarControleVendaComprimentosV370:()=>({ok:true}),normalizarDataReservaV380:x=>x,hojeIsoLocalV380:()=> '2026-12-08',customerIdForBudgetV938:()=>null,limparAvisosRegraV375(){},definirOrcamentoGuardadoEmEdicao:id=>ctx.orcamentoGuardadoEmEdicao=id,renderOrcamentosGuardados(){},save(){},renderOrcamento(){},renderLancamentos(){},renderAll(){},abrirSubabaOrcamento(){},enfileirarOffline:(...args)=>queued.push(args),sincronizarOfflineOps:async()=>{},alert:t=>alerts.push(t),confirm:()=>true,doc:(...args)=>args,writeBatch:()=>({set(){},async commit(){}}),waitForPendingWrites:async()=>{}};
 vm.createContext(ctx);vm.runInContext(read('ui/budget-price-guard.js'),ctx);ctx.avisoOrcamentoV1043=text=>alerts.push(text);vm.runInContext(read('ui/budget-extras.js'),ctx);
 const app=JSON.parse(read('public/index.html').match(/const TEMPLATE\s*=\s*("(?:\\.|[^"\\])*")/)[1]),start=app.indexOf('async function guardarOrcamentoAtual(){'),end=app.indexOf('\nfunction pedirDataEntrega(',start);
 assert(start>0&&end>start);vm.runInContext(app.slice(start,end),ctx);return {ctx,node,queued,alerts,storage};
}
test('real save/edit/open operations preserve customer fields and surcharge, clear the next draft and block invalid money',async()=>{
 const s=ui(),{ctx,node}=s;node('orcCliente').value='Cliente';node('orcTelefone').value='49999991234';node('orcDesconto').value='10';node('orcContato_documentoV950').value='123.456.789-01';node('orcContato_logradouroV950').value='Rua A';node('orcContato_numeroV950').value='123';node('orcExtraV950').value='50,00';node('orcExtraDescricaoV950').value='Entrega especial';
 await ctx.guardarOrcamentoAtual();assert.equal(ctx.orcamentosGuardados.length,1);const saved=ctx.orcamentosGuardados[0];assert.equal(saved.dadosCliente.documento,'123.456.789-01');assert.equal(saved.dadosCliente.logradouro,'Rua A');assert.equal(saved.acrescimoV950.centavos,5000);assert.equal(s.queued[0][2].acrescimoV950.centavos,5000);assert.equal(node('orcExtraV950').value,'');assert.equal(node('orcContato_documentoV950').value,'');
 await ctx.abrirOrcamentoGuardado('new-quote');assert.equal(node('orcExtraV950').value,'50');assert.equal(node('orcContato_numeroV950').value,'123');node('orcExtraV950').value='75';await ctx.guardarOrcamentoAtual();assert.equal(ctx.orcamentosGuardados.length,1);assert.equal(ctx.orcamentosGuardados[0].acrescimoV950.centavos,7500);
 ctx.orcamento=[item];node('orcExtraV950').value='-1';const count=s.queued.length;await ctx.guardarOrcamentoAtual();assert.equal(s.queued.length,count);assert(s.alerts.at(-1).includes('acréscimo'));
});
test('new shared fields are bounded text and original totals stay intact',()=>{
 const input={tipo:'pedido',cliente:'Cliente',clienteDetalhes:'CPF: 123 · Rua A, 123',acrescimoDescricao:'Entrega especial',itens:[{produto:'Pinus',volume:'1 un.',valor:'R$ 100,00'}],totais:[{rotulo:'Acréscimo',valor:'R$ 50,00'},{rotulo:'Total',valor:'R$ 140,00'}]};const result=normalizeSharedDocument(input);assert.equal(result.clienteDetalhes,input.clienteDetalhes);assert.equal(result.acrescimoDescricao,'Entrega especial');assert.deepEqual(result.totais,input.totais);assert.equal(normalizeSharedDocument({...input,clienteDetalhes:'x'.repeat(1300)}).clienteDetalhes.length,1200);
});
test('promissory snapshot and server validation include the surcharge as a distinct adjustment',async()=>{
 const helpers=await import('../public/order-document.mjs'),uiSource=read('ui/promissoria.js'),start=uiSource.indexOf('function promissoriaSnapshotPedido('),end=uiSource.indexOf('\n}',start)+2;
 const ctx={...helpers,lerEmpresaDocumentoV421:()=>({nome:'Empresa teste'})};vm.createContext(ctx);vm.runInContext(uiSource.slice(start,end),ctx);const snapshot=ctx.promissoriaSnapshotPedido(order);assert.equal(snapshot.total,14000);assert.equal(snapshot.calc.outras,50);assert.equal(snapshot.calc.subtotal,100);assert.equal(snapshot.calc.desconto,10);
 const server=read('Netlify/Funtions/assinatura-promissoria.mjs'),a=server.indexOf('async function readOrderPricing('),b=server.indexOf('\nfunction matchesOriginalOrderGroups',a);const {PlatformError}=await import('../Netlify/Funtions/lib/platform.mjs');const s=customerHistoryDb();s.records.set('empresas/tenant/dados/sm2_orcamentos_guardados/registros/quote',order);
 const backend={...helpers,PlatformError};vm.createContext(backend);vm.runInContext(server.slice(a,b),backend);const checked=await backend.readOrderPricing(s.db,{get:ref=>ref.get()},'tenant','quote',{snapshot});assert.equal(checked.pricing.totalCents,snapshot.total);snapshot.calc.outras=0;await assert.rejects(backend.readOrderPricing(s.db,{get:ref=>ref.get()},'tenant','quote',{snapshot}),/dados do pedido mudaram/);
});
test('half-cent discounts reconcile between live totals, saved pricing and CRM with surcharge',()=>{
 const app=JSON.parse(read('public/index.html').match(/const TEMPLATE\s*=\s*("(?:\\.|[^"\\])*")/)[1]),start=app.indexOf('function totaisOrcItens('),end=app.indexOf('function dataHoraCurta(',start),ctx={orderSurchargeV950,aplicarCobrancaOrcamento:x=>x};vm.createContext(ctx);vm.runInContext(app.slice(start,end),ctx);
 const tiny={...order,desconto:50,itens:[{...item,valor:0.01}],acrescimoV950:{centavos:1,descricao:''}};
 assert.equal(orderCommercialV767(tiny,true).totalCents,1);assert.equal(crmDocumentValue(tiny),1);assert.equal(Math.round(ctx.totaisOrcItens(tiny.itens,tiny.desconto,tiny.acrescimoV950).total*100),1);
});
test('percentage surcharge recalculates after discount and services instead of trusting stored cents',async()=>{
 const pct={...order,acrescimoV950:{tipo:'percentual',percentual:10,centavos:999999,descricao:'Peças especiais'}};
 assert.equal(orderCommercialV767(pct,true).surchargeCents,900);assert.equal(orderCommercialV767(pct,true).totalCents,9900);assert.equal(crmDocumentValue(pct),9900);
 const service={...pct,itens:[{...item,tipoMedida:'m3',volume:1,espessura:5,largura:20,comprimento:3,endireitamento:true,precoEndireitamento:10}]};assert.equal(orderCommercialV767(service,true).totalCents,10890);assert.equal(crmDocumentValue(service),10890);
 assert.equal(orderCommercialV767({...pct,itens:[{...item,valor:200}]},true).totalCents,19800);
 const snapshot=orderDocumentV767(pct);assert.equal(snapshot.surchargeCents,900);assert.equal(snapshot.lines[0].parts[0],9000);
 const s=customerHistoryDb();s.records.set('empresas/tenant/dados/sm2_orcamentos_guardados/registros/percent-quote',pct);const paid=await orderReceiptAction(s.db,{uid:'owner',emailVerified:true},{action:'order-paid',orderId:'percent-quote',amountCents:9900,date:'2026-12-07',acknowledged:true},Date.UTC(2026,11,7,16));assert.equal(paid.paidCents,9900);
 for(const percentual of [-1,100.01,NaN,Infinity,1.234,'10'])assert.throws(()=>orderSurchargeV950({acrescimoV950:{tipo:'percentual',percentual,descricao:''}},9000));
 assert.equal(orderSurchargeV950({acrescimoV950:{tipo:'percentual',percentual:12.5,descricao:''}},1).centavos,0);assert.equal(orderSurchargeV950({acrescimoV950:{tipo:'percentual',percentual:50,descricao:''}},1).centavos,1);
});
test('percentage mode survives actual save and reopen, can be edited and changes the current shared total',async()=>{
 const {ctx,node}=ui();node('orcCliente').value='Cliente de teste';node('orcDesconto').value='10';node('orcExtraTipoV951').value='percentual';node('orcExtraV950').value='12,50';node('orcExtraDescricaoV950').value='Por peças retas';
 await ctx.guardarOrcamentoAtual();let saved=ctx.orcamentosGuardados[0];assert.equal(saved.acrescimoV950.tipo,'percentual');assert.equal(saved.acrescimoV950.percentual,12.5);assert.equal(orderCommercialV767({...saved,status:'confirmado'},true).totalCents,10125);
 await ctx.abrirOrcamentoGuardado('new-quote');assert.equal(node('orcExtraTipoV951').value,'percentual');assert.equal(node('orcExtraV950').value,'12.5');assert.equal(node('orcExtraLabelV951').textContent,'Acréscimo (%)');
 ctx.orcamento[0].valor=200;await ctx.guardarOrcamentoAtual();saved=ctx.orcamentosGuardados[0];assert.equal(ctx.orcamentosGuardados.length,1);assert.equal(orderCommercialV767({...saved,status:'confirmado'},true).totalCents,20250);
 const app=JSON.parse(read('public/index.html').match(/const TEMPLATE\s*=\s*("(?:\\.|[^"\\])*")/)[1]),a=app.indexOf('function totaisOrcItens('),b=app.indexOf('function dataHoraCurta(',a);vm.runInContext(app.slice(a,b),ctx);const totals=ctx.totaisOrcItens(saved.itens,saved.desconto,saved.acrescimoV950);assert.equal(totals.acrescimo,22.5);assert.equal(totals.total,202.5);
});

