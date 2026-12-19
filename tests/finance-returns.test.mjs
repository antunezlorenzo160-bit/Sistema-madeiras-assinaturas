import {saleReceiptSignatureV807} from '../Netlify/Funtions/lib/sale-receipts.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import {randomUUID} from 'node:crypto';
import {fakeCrmDb,fixtureCrmSeed} from './fixtures/crm-db.mjs';
import {orderReceiptAction} from '../Netlify/Funtions/lib/order-receipts.mjs';
import {readReturnSourceV970,confirmReturnV970} from '../Netlify/Funtions/lib/material-returns.mjs';
import {customerCreditV978} from '../Netlify/Funtions/lib/customer-credit.mjs';
import {listFinanceEntries} from '../Netlify/Funtions/lib/company-finance.mjs';
import {financeReturnsV982} from '../Netlify/Funtions/lib/finance-returns.mjs';
import {financeCollectionPath} from '../Netlify/Funtions/lib/finance-access.mjs';
import {cashCollectionV759} from '../Netlify/Funtions/lib/cash-book.mjs';
import {loadSaleKeys} from '../Netlify/Funtions/lib/load-sales.mjs';
import {aggregateFinance} from '../public/company-finance.mjs';
import {reconcileFinanceSales} from '../public/finance-reconciliation.mjs';
import {projectCashBookV759} from '../public/cash-book.mjs';
const now=Date.UTC(2026,11,13,12),owner={uid:'owner',emailVerified:true},base='empresas/tenant/dados/sm2_orcamentos_guardados/registros/',finance=financeCollectionPath('tenant');
async function setup({paid=true}={}){
 const s=fakeCrmDb(fixtureCrmSeed());s.records.set('empresas/tenant/dados/sm2_madeiras/registros/wood',{nome:'Garapeira',tipoCadastro:'unidade',bitolaUnidadeV910:'5x5x2',qualidade:'1ª'});
 const order={clienteIdV938:'client1',cliente:'Cliente já cadastrado',telefone:'49999991234',status:'entregue',confirmadoEm:Date.UTC(2026,10,10,12),entregueEm:Date.UTC(2026,10,20,12),itens:[{id:'line',madeiraId:'wood',madeira:'Garapeira',tipoMedida:'unidade',bitolaUnidadeV910:'5x5x2',qualidade:'1ª',quantidade:10,volume:10,valorMaterial:100,valor:100}]};s.records.set(base+'origin',order);
 if(paid)await orderReceiptAction(s.db,owner,{action:'order-paid',orderId:'origin',date:'2026-12-12',amountCents:10000,acknowledged:true},now);
 const source=await readReturnSourceV970(s.db,owner,{companyId:'tenant',kind:'order',sourceId:'origin'},now),command={companyId:'tenant',id:randomUUID(),kind:'order',sourceId:'origin',signature:source.source.signature,revision:source.state.revision,date:'2026-12-12',reason:'Sobrou na obra',stock:'estoque1',refundServices:false,pickupCents:0,lines:[{key:'0',quantity:2,condition:'available'}],acknowledged:true};
 const returned=await confirmReturnV970(s.db,owner,command,now);
 const refund=(amount=2000,scope={kind:'order',sourceId:'origin'})=>customerCreditV978(s.db,owner,{companyId:'tenant',action:'refund',id:randomUUID(),...scope,amountCents:amount,date:'2026-12-13',method:'pix',reference:'PIX',acknowledged:true},now);
 return {...s,order,returned,command,refund};
}
test('return appears on return date and refund on payout date even when original sale is outside report period, without extra cash or writes',async()=>{
 const s=await setup(),payment=await s.refund(),count=s.writes.length,range={from:'2026-12-12',to:'2026-12-13'},report=await listFinanceEntries(s.db,owner,range,now);
 const returns=report.entries.filter(e=>e.type==='sale-return');assert.equal(returns.length,1);assert.equal(returns[0].amountCents,2000);assert.equal(returns[0].date,'2026-12-12');assert.equal(returns[0].source.returnId,s.command.id);assert.equal(report.creditMovements.length,1);assert.equal(report.creditMovements[0].date,'2026-12-13');assert.equal(report.creditMovements[0].amountCents,2000);assert.equal(report.creditMovements[0].id,payment.id);assert.equal(report.entries.filter(e=>e.type==='expense').length,0);assert.equal(s.writes.length,count);
 const cash=s.records.get(cashCollectionV759('tenant')+'/'+payment.id),cashReport=projectCashBookV759({movements:[cash],from:range.from,to:range.to});assert.equal(cashReport.outCents,2000);
 const day12=await listFinanceEntries(s.db,owner,{from:'2026-12-12',to:'2026-12-12'},now);assert.equal(day12.creditMovements.length,0);assert.equal(day12.entries.length,1);
 const again=await listFinanceEntries(s.db,owner,range,now);assert.deepEqual(again.entries,report.entries);assert.equal(s.writes.length,count);
});
test('new order sale uses known commercial date while actual money keeps payment date; old records remain untouched',async()=>{
 const s=await setup(),id=loadSaleKeys('order-sale:origin').entryId,sale=s.records.get(finance+'/'+id),receipt=s.records.get(finance+'VendasRecebimentos/'+id);assert.equal(sale.date,'2026-11-10');assert.equal(sale.source.dateBasis,'order-document');assert.equal(receipt.settlement.payments[0].date,'2026-12-12');
 const old=structuredClone(sale);old.date='2026-12-12';s.records.set(finance+'/'+id,old);const n=s.writes.length;const projection=await listFinanceEntries(s.db,owner,{from:'2026-11-01',to:'2026-11-30'},now);assert.equal(projection.entries.find(e=>e.source?.type==='order-sale').date,'2026-11-10');assert.equal(projection.entries.find(e=>e.source?.type==='order-sale').source.financialRecordedDate,'2026-12-12');assert.equal(s.records.get(finance+'/'+id).date,'2026-12-12');assert.equal(s.writes.length,n);
});
test('return reduces revenue once, never counts payout as expense or assumes a profit before returned cost is checked',()=>{
 const sale={id:'sale',type:'sale',status:'active',date:'2026-12-12',amountCents:10000,costCents:6000},returned={id:'return',type:'sale-return',status:'active',date:'2026-12-12',amountCents:2000,costCents:null,source:{type:'material-return',saleId:'sale'}},range={from:'2026-12-01',to:'2026-12-31'};
 const report=aggregateFinance([sale,returned],range);assert.equal(report.total.sale,8000);assert.equal(report.total.expense,0);assert.equal(report.total.returnedCents,2000);assert.equal(report.total.result,null);assert.equal(reconcileFinanceSales([sale,returned],range).rows[0].netCents,null);
 const onlyReturn=aggregateFinance([returned],range);assert.equal(onlyReturn.total.sale,-2000);assert.equal(onlyReturn.total.result,null);
 const free=aggregateFinance([{...returned,amountCents:0}],range);assert.equal(free.total.result,null);assert.equal(free.total.returnCount,1);
});
test('one payout allocated over multiple source credits is shown as one operation, not duplicate money',async()=>{
 const s=await setup(),id=loadSaleKeys('order-sale:origin').entryId,receipt=s.records.get(finance+'VendasRecebimentos/'+id),sale=s.records.get(finance+'/'+id),otherId=loadSaleKeys('order-sale:other').entryId;
 s.records.set(base+'other',{...s.order});s.records.set(finance+'/'+otherId,{...sale,id:otherId,source:{type:'order-sale',orderId:'other'}});s.records.set(finance+'VendasRecebimentos/'+otherId,{...receipt,id:otherId,signature:saleReceiptSignatureV807(s.records.get(finance+'/'+otherId))});
 await s.refund(3000,{clientId:'client1'});const view=await financeReturnsV982(s.db,'tenant',{from:'2026-12-13',to:'2026-12-13'});assert.equal(view.movements.length,1);assert.equal(view.movements[0].amountCents,3000);assert.equal(view.movements[0].sources.length,2);
});
test('unpaid returns show debt abatement and no invented payout; authorization and bounds protect report',async()=>{
 const s=await setup({paid:false});const view=await financeReturnsV982(s.db,'tenant',{from:'2026-12-01',to:'2026-12-31'});assert.equal(view.movements.length,0);assert.equal(view.entries.length,1);assert.equal(view.entries[0].source.debtReductionCents,2000);assert.equal(view.entries[0].source.registeredCreditCents,0);
 await assert.rejects(listFinanceEntries(s.db,{uid:'seller',emailVerified:true},{from:'2026-12-01',to:'2026-12-31'},now),/exclusivo/);
 for(let i=0;i<1001;i++)s.records.set(finance+'VendasRecebimentos/large'+i,{date:'2026-12-12'});await assert.rejects(financeReturnsV982(s.db,'tenant',{from:'2026-12-01',to:'2026-12-31'}),/limite/);
});
