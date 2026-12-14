import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {readOrderReceipt} from '../Netlify/Funtions/lib/order-receipts.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID,createHash} from 'node:crypto';
import {customerCreditV978} from '../Netlify/Funtions/lib/customer-credit.mjs';
import {fakeCrmDb,fixtureCrmSeed} from './fixtures/crm-db.mjs';
import {seedReturnPayment} from './fixtures/return-finance.mjs';
import {confirmReturnV970,readReturnSourceV970} from '../Netlify/Funtions/lib/material-returns.mjs';
import {saleBalanceV976,saleInstallmentsV976} from '../public/sale-receipts.mjs';
import {creditOrderSnapshotV978} from '../public/customer-credit.mjs';
import {saleReceiptPathV807,saveSaleReceipt} from '../Netlify/Funtions/lib/sale-receipts.mjs';
import {loadSaleKeys} from '../Netlify/Funtions/lib/load-sales.mjs';
import {cashCollectionV759} from '../Netlify/Funtions/lib/cash-book.mjs';
import {projectCashBookV759} from '../public/cash-book.mjs';
const now=Date.UTC(2026,11,12,12),owner={uid:'owner',emailVerified:true},base='empresas/tenant/dados/sm2_orcamentos_guardados/registros/';
const line={id:'l',madeiraId:'wood',madeira:'Garapeira',tipoMedida:'m3',quantidade:10,espessura:5,largura:10,comprimento:2,volume:.1,preco:1000,valorMaterial:100,valor:100};
async function setup({paid='full',client='client1'}={}){
 const s=fakeCrmDb(fixtureCrmSeed());
 s.records.set('empresas/tenant/dados/sm2_madeiras/registros/wood',{nome:'Garapeira',tipoCadastro:'m3'});
 s.records.set(base+'origin',{clienteIdV938:client,cliente:'Cliente já cadastrado',telefone:'49999991234',status:'entregue',entregueEm:now-86400000,itens:[line],desconto:0});
 const seed=seedReturnPayment(s,'order','origin',now,paid);
 const source=await readReturnSourceV970(s.db,owner,{companyId:'tenant',kind:'order',sourceId:'origin'},now);
 await confirmReturnV970(s.db,owner,{companyId:'tenant',id:randomUUID(),kind:'order',sourceId:'origin',signature:source.source.signature,revision:source.state.revision,date:'2026-12-12',reason:'Sobra da obra',stock:'estoque1',refundServices:false,pickupCents:0,lines:[{key:'0',quantity:10,condition:'available'}],acknowledged:true},now);
 const call=input=>customerCreditV978(s.db,owner,{companyId:'tenant',...input},now);
 const refund=(cents=3000,scope={clientId:'client1'})=>({action:'refund',id:randomUUID(),...scope,amountCents:cents,date:'2026-12-12',method:'pix',reference:'PIX teste',acknowledged:true});
 const order=(amount=4000)=>{const o={id:'new-order',clienteIdV938:'client1',cliente:'Cliente já cadastrado',telefone:'49999991234',status:'pendente',itens:[line],desconto:0,creditIntentV978:{customerId:'client1',amountCents:amount}};s.records.set(base+o.id,o);return o;};
 const command=o=>({action:'confirm-order',id:randomUUID(),clientId:'client1',orderId:o.id,amountCents:o.creditIntentV978.amountCents,orderSignature:createHash('sha256').update(creditOrderSnapshotV978(o)).digest('hex'),dataEntrega:'2026-12-15',urgencia:'baixa',ordemFila:1,acknowledged:true});
 return {...s,call,refund,order,command,seed};
}
test('paid return: refund atomically reduces credit and creates one real cash out, with immutable retry and history',async()=>{
 const s=await setup();assert.equal((await s.call({action:'balance',clientId:'client1'})).availableCents,10000);
 const cmd=s.refund(),result=await s.call(cmd);assert.equal(result.availableCents,7000);const count=s.writes.length;
 assert.equal((await s.call(cmd)).repeated,true);assert.equal(s.writes.length,count);
 await assert.rejects(s.call({...cmd,amountCents:1}),/outros dados/);
 const cash=s.records.get(cashCollectionV759('tenant')+'/'+cmd.id);assert.equal(cash.amountCents,3000);assert.equal(cash.direction,'out');
 const report=projectCashBookV759({movements:[cash],from:'2026-12-12',to:'2026-12-12'});assert.equal(report.outCents,3000);assert.equal(report.rows[0].source.type,'customer-credit-refund');
 assert.equal((await s.call({action:'history',clientId:'client1'})).operations.length,1);
 assert.equal((await s.call({action:'operation',id:cmd.id})).operation.amountCents,3000);
});
test('unpaid creates no credit; partial generates only the paid portion; future and backdated payouts cannot use unavailable funds',async()=>{
 const unpaid=await setup({paid:0});assert.equal((await unpaid.call({action:'balance',clientId:'client1'})).availableCents,0);await assert.rejects(unpaid.call(unpaid.refund(1)),/saldo/);
 const partial=await setup({paid:3000});assert.equal((await partial.call({action:'balance',clientId:'client1'})).availableCents,3000);
 await assert.rejects(partial.call({...partial.refund(),date:'2026-12-11'}),/data informada/);
 await assert.rejects(partial.call({...partial.refund(),date:'2026-12-13'}),/data/);
});
test('draft has no debit; final order gets credit as payment, never as cash income or discount',async()=>{
 const s=await setup(),o=s.order(),before=s.writes.length;
 assert.equal((await s.call({action:'balance',clientId:'client1'})).availableCents,10000);assert.equal(s.writes.length,before);
 const cmd=s.command(o),result=await s.call(cmd);assert.equal(result.order.status,'confirmado');assert.equal(result.order.creditAppliedV978.amountCents,4000);
 const target=s.records.get(saleReceiptPathV807('tenant')+'/'+loadSaleKeys('order-sale:'+o.id).entryId),balance=saleBalanceV976(target);
 assert.equal(balance.paidCents,0);assert.equal(balance.appliedIncomingCents,4000);assert.equal(balance.balanceCents,6000);assert.equal(target.amountCents,10000);
 assert.equal(projectCashBookV759({sales:[target],from:'2026-12-12',to:'2026-12-12'}).inCents,0);
 const installments=saleInstallmentsV976(target,[{number:1,amountCents:5000,dueDate:'2026-12-15'},{number:2,amountCents:5000,dueDate:'2026-12-20'}]);assert.equal(installments[0].remaining,1000);assert.equal(installments[0].paidCents,0);
 assert.equal((await s.call({action:'balance',clientId:'client1'})).availableCents,6000);
 const count=s.writes.length;assert.equal((await s.call(cmd)).repeated,true);assert.equal(s.writes.length,count);
});
test('changed quote, insufficient balance and tenant/client mismatch reject without writes',async()=>{
 const s=await setup(),o=s.order(9000),cmd=s.command(o);await s.call(s.refund(3000));let n=s.writes.length;await assert.rejects(s.call(cmd),/saldo/);assert.equal(s.writes.length,n);
 o.itens=[{...line,valor:50}];s.records.set(base+o.id,o);await assert.rejects(s.call(cmd),/mudou/);assert.equal(s.writes.length,n);
 await assert.rejects(s.call({...s.refund(1),companyId:'other'}),/empresa/);
 await assert.rejects(s.call({action:'balance',clientId:'client-other'}),/Cliente não encontrado/);
});
test('concurrent refund/order and two refunds cannot double spend; failed commit leaves no debit, payout or confirmed order',async()=>{
 const s=await setup(),cmd=s.command(s.order(8000));const results=await Promise.allSettled([s.call(cmd),s.call(s.refund(8000))]);assert.equal(results.filter(r=>r.status==='fulfilled').length,1);assert.equal((await s.call({action:'balance',clientId:'client1'})).availableCents,2000);
 const f=await setup(),refund=f.refund(5000),n=f.writes.length;f.db.failWrite=true;await assert.rejects(f.call(refund),/unavailable/);assert.equal(f.writes.length,n);f.db.failWrite=false;assert.equal((await f.call({action:'balance',clientId:'client1'})).availableCents,10000);assert.equal((await f.call(refund)).availableCents,5000);
 const t=await setup();const both=await Promise.allSettled([t.call(t.refund(6000)),t.call(t.refund(6000))]);assert.equal(both.filter(r=>r.status==='fulfilled').length,1);
});
test('cash receipt backing spent credit cannot be voided; available balance does not resurrect after receipt edits',async()=>{
 const s=await setup();await s.call(s.refund());const receipt=s.records.get(s.seed.path),payment=receipt.settlement.payments[0],n=s.writes.length;
 await assert.rejects(saveSaleReceipt(s.db,owner,{companyId:'tenant',entryId:receipt.id,revision:receipt.revision,operationId:randomUUID(),action:'void',paymentId:payment.id,saleDate:receipt.date,signature:receipt.signature,acknowledged:true},now),/crédito já usado ou devolvido/);assert.equal(s.writes.length,n);
});
test('legacy unregistered original may refund by document, never by name; source binding cannot drift',async()=>{
 const s=await setup({client:null}),cmd=s.refund(2500,{kind:'order',sourceId:'origin'});assert.equal((await s.call(cmd)).availableCents,7500);assert.equal((await s.call({action:'balance',clientId:'client1'})).availableCents,0);
 const linked=await setup();await linked.call(linked.refund(100));const order=linked.records.get(base+'origin');order.clienteIdV938='other';linked.records.set(base+'origin',order);await assert.rejects(linked.call(linked.refund(100,{kind:'order',sourceId:'origin'})),/outro cadastro/);
});
test('seller may see only total and use credit with permissions; cannot refund or read private origin history',async()=>{
 const s=await setup(),seller={uid:'seller',emailVerified:true};const m=s.records.get('membros/seller');m.permissoes.orders.write=true;m.permissoes.budgets={read:true,write:true};s.records.set('membros/seller',m);
 const balance=await customerCreditV978(s.db,seller,{companyId:'tenant',action:'balance',clientId:'client1'},now);assert.equal(balance.availableCents,10000);assert.deepEqual(balance.origins,[]);
 await assert.rejects(customerCreditV978(s.db,seller,{companyId:'tenant',...s.refund()},now),/exclusivo/);
 await assert.rejects(customerCreditV978(s.db,seller,{companyId:'tenant',action:'history',clientId:'client1'},now),/exclusivo/);
 const result=await customerCreditV978(s.db,seller,{companyId:'tenant',...s.command(s.order())},now);assert.equal(result.order.creditAppliedV978.amountCents,4000);
});
test('return of a credit-paid order makes its own credit without creating new cash or allowing original balance twice',async()=>{
 const s=await setup();const o=s.order(10000);await s.call(s.command(o));
 const delivered=s.records.get(base+o.id);delivered.status='entregue';delivered.entregueEm=now;s.records.set(base+o.id,delivered);
 const source=await readReturnSourceV970(s.db,owner,{companyId:'tenant',kind:'order',sourceId:o.id},now);
 const result=await confirmReturnV970(s.db,owner,{companyId:'tenant',id:randomUUID(),kind:'order',sourceId:o.id,signature:source.source.signature,revision:source.state.revision,date:'2026-12-12',reason:'Retorno',stock:'estoque1',refundServices:false,pickupCents:0,lines:[{key:'0',quantity:10,condition:'available'}],acknowledged:true},now);
 assert.equal(result.receipt.creditCents,10000);assert.equal((await s.call({action:'balance',clientId:'client1'})).availableCents,10000);await s.call(s.refund(10000));assert.equal((await s.call({action:'balance',clientId:'client1'})).availableCents,0);
});

test('promissory charges of the order and linked load deduct store credit without inventing money received',async()=>{
 const s=await setup();await s.call(s.command(s.order(10000)));
 const source=readFileSync(new URL('../Netlify/Funtions/assinatura-promissoria.mjs',import.meta.url),'utf8'),start=source.indexOf('async function settledOrderCredit('),end=source.indexOf('function paymentLinkView(',start);
 const ctx={readOrderReceipt,readPromissoriaPaymentOptions:async(db,c,l,n,amount)=>({payment:null,matchingPayments:[],remainingCents:amount})};vm.createContext(ctx);vm.runInContext(source.slice(start,end),ctx);
 const document={snapshot:{total:10000,totalPedidos:10000},parcelas:[{numero:1,centavos:10000,vencimento:'2026-12-15'}]};
 const order=await ctx.notePaymentOptions(s.db,{empresaId:'tenant',orderId:'new-order',document},document.parcelas[0]);assert.equal(order.remainingCents,0);assert.equal(order.orderCreditCents,10000);assert.equal(order.payment,null);
 const load=await ctx.notePaymentOptions(s.db,{empresaId:'tenant',loadId:'load',orders:[{orderId:'new-order',totalCents:10000}],document},document.parcelas[0]);assert.equal(load.remainingCents,0);assert.equal(load.orderCreditCents,10000);assert.equal(load.payment,null);
});

test('promissory issue stores 27 credit once and emits 81 face value for the 108 replacement',async()=>{
 const s=await setup(),o=s.order(2700);o.itens=[{...line,quantidade:1,largura:12,comprimento:6,volume:.036,valorMaterial:90,valor:90,endireitamento:true,aplainamento:true,precoEndireitamento:10,precoAplainamento:10,valorEndireitamento:9,valorAplainamento:9}];s.records.set(base+o.id,o);await s.call(s.command(o));
 const source=readFileSync(new URL('../Netlify/Funtions/assinatura-promissoria.mjs',import.meta.url),'utf8'),start=source.indexOf('async function settledOrderCredit('),end=source.indexOf('function paymentLinkView(',start),c={readOrderReceipt,readPromissoriaPaymentOptions:async()=>({payment:null}),PlatformError:Error};vm.createContext(c);vm.runInContext(source.slice(start,end),c);
 const record={empresaId:'tenant',orderId:o.id,document:{snapshot:{total:10800,totalPedidos:0}}};const before=s.writes.length,credits=await c.noteIssuedCreditsV1011(s.db,record,r=>r.get());assert.equal(credits['0'],2700);assert.equal(s.writes.length,before);
 const options=await c.notePaymentOptions(s.db,record,null,r=>r.get());assert.equal(options.remainingCents,8100);assert.equal(options.orderCreditCents,2700);assert.equal(options.payment,null);
 record.document.parcelas=[{numero:1,centavos:5400,vencimento:'2026-12-15'},{numero:2,centavos:5400,vencimento:'2026-12-20'}];const split=await c.noteIssuedCreditsV1011(s.db,record,r=>r.get());assert.equal(split['1'],2700);assert.equal(split['2'],0);
});
