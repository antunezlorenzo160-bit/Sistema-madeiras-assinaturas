import test from 'node:test';import assert from 'node:assert/strict';import {createHash,randomUUID} from 'node:crypto';
import {fakeCrmDb,fixtureCrmSeed} from './fixtures/crm-db.mjs';import {seedReturnPayment} from './fixtures/return-finance.mjs';
import {readReturnSourceV970,confirmReturnV970} from '../Netlify/Funtions/lib/material-returns.mjs';
import {customerCreditV978} from '../Netlify/Funtions/lib/customer-credit.mjs';
import {returnProofV980} from '../Netlify/Funtions/lib/return-proof.mjs';
import {financeReturnsV982} from '../Netlify/Funtions/lib/finance-returns.mjs';
import {financeCollectionPath} from '../Netlify/Funtions/lib/finance-access.mjs';
import {planedStockMatchesV992} from '../public/planed-stock.mjs';
const now=Date.UTC(2026,11,12,12),owner={uid:'owner',emailVerified:true},base='empresas/tenant/dados/sm2_orcamentos_guardados/registros/';
const line={madeiraId:'wood',madeira:'Garapeira',tipoMedida:'m3',quantidade:10,espessura:5,largura:10,comprimento:2,volume:.1,valor:100,valorMaterial:100,aplainamento:true,precoAplainamento:20,endireitamento:true,precoEndireitamento:10,estoqueOrigem:'estoque2'};
function setup(paid='full'){
 const s=fakeCrmDb(fixtureCrmSeed());s.records.set('empresas/tenant/dados/sm2_madeiras/registros/wood',{nome:'Garapeira',tipoCadastro:'m3'});s.records.set(base+'origin',{cliente:'Cliente de teste aplainado',clienteIdV938:'client1',telefone:'49999991234',status:'entregue',entregueEm:now-86400000,itens:[line],desconto:10,acrescimoV950:{tipo:'valor',centavos:500,descricao:'Extra'}});seedReturnPayment(s,'order','origin',now,paid);
 const source=()=>readReturnSourceV970(s.db,owner,{companyId:'tenant',kind:'order',sourceId:'origin'},now);
 const command=async(q,services=false)=>{const view=await source();return {companyId:'tenant',id:randomUUID(),kind:'order',sourceId:'origin',signature:view.source.signature,revision:view.state.revision,financialSignature:view.source.financial.signature,...(services?{refundProcessingV992:true,processingSignature:view.source.processingSignature}:{}),date:'2026-12-12',reason:'Retorno aplainado',stock:'estoque2',refundServices:false,pickupCents:0,lines:[{key:'0',quantity:q,condition:'available'}],acknowledged:true};};
 return {...s,source,command,confirm:input=>confirmReturnV970(s.db,owner,input,now)};
}
test('aplainados return to a separate stock destination even without refunding services, never creating another service charge',async()=>{
 const s=setup(),result=await s.confirm(await s.command(2));assert.equal(result.receipt.materialCents,1800);assert.equal(result.receipt.creditCents,1800);assert(!result.receipt.servicesCents);const stock=[...s.records.entries()].find(([key])=>key.includes('/sm2_estoque2/'))[1];assert.equal(stock.acabamentoV992,'aplainado');assert.equal(stock.endireitadoV992,true);assert.equal(stock.aplainamento,false);assert.equal(stock.endireitamento,false);assert.equal(stock.valorServicos,0);assert(planedStockMatchesV992(stock,'aplainados'));assert(!planedStockMatchesV992(stock,'m3'));assert(!planedStockMatchesV992(stock,'m2'));assert.equal(stock.quantidade,2);
});
test('optional original planing and straightening refunds are proportional, discounted, cumulative and exclude surcharge',async()=>{
 const s=setup(),old=structuredClone(s.records.get(base+'origin')),first=await s.confirm(await s.command(2)),cmd=await s.command(2,true),second=await s.confirm(cmd);assert.equal(second.receipt.materialCents,1800);assert.equal(second.receipt.servicesCents,540);assert.equal(second.receipt.returnCents,2340);assert.equal(second.receipt.creditCents,2340);assert.equal(second.state.servicesReturnedV992['0'],540);
 const n=s.writes.length;assert.equal((await s.confirm(cmd)).repeated,true);assert.equal(s.writes.length,n);
 const last=await s.confirm(await s.command(6,true));assert.equal(last.receipt.servicesCents,1620);assert.equal(last.receipt.returnCents,7020);assert.equal(first.receipt.creditCents+second.receipt.creditCents+last.receipt.creditCents,11160);assert.equal((await s.source()).source.financial.returnedCents,11160);assert.deepEqual(s.records.get(base+'origin'),old);
 const balance=await customerCreditV978(s.db,owner,{companyId:'tenant',action:'balance',kind:'order',sourceId:'origin'},now);assert.equal(balance.availableCents,11160); // Non-returned services and surcharge remain covered by the original payment.
});
test('service return abates unpaid debt and does not generate fictitious paid credit',async()=>{
 const s=setup(0),r=await s.confirm(await s.command(2,true));assert.equal(r.receipt.returnCents,2340);assert.equal(r.receipt.debtReductionCents,2340);assert.equal(r.receipt.creditCents,0);assert.equal((await s.source()).source.financial.balanceCents,9860);
});
test('server protects processing metadata, approved stock and money together on stale input, permission failure and transaction failure',async()=>{
 const s=setup(),cmd=await s.command(2,true),n=s.writes.length;await assert.rejects(s.confirm({...cmd,processingSignature:'0'.repeat(64)}),/serviços originais mudaram/);assert.equal(s.writes.length,n);
 await assert.rejects(confirmReturnV970(s.db,{uid:'seller',emailVerified:true},cmd,now),/exclusivo/);s.db.failWrite=true;await assert.rejects(s.confirm(cmd),/unavailable/);assert.equal(s.writes.length,n);s.db.failWrite=false;assert.equal((await s.source()).state.revision,0);
 const view=await s.source(),{description,...signedLine}=view.source.lines[0],oldSignature=createHash('sha256').update(JSON.stringify({kind:view.source.kind,id:view.source.id,customer:view.source.customer,date:view.source.date,lines:[signedLine]})).digest('hex');assert.equal(view.source.signature,oldSignature,'processing metadata stays outside pre-existing source signatures');
});
test('financial report and proof include selected service refund and preserve material value separately',async()=>{
 const s=setup(),r=await s.confirm(await s.command(2,true)),report=await financeReturnsV982(s.db,'tenant',{from:'2026-12-12',to:'2026-12-12'});assert.equal(report.entries[0].amountCents,2340);assert.match(report.entries[0].description,/serviços/);const proof=await returnProofV980(s.db,owner,{companyId:'tenant',action:'proof-link',id:r.receipt.id},now);assert(proof.token);assert.equal(r.receipt.materialCents,1800);
});
test('load planing returns use saved reconciled service values and keep freight and other load costs out',async()=>{
 const s=fakeCrmDb(fixtureCrmSeed()),row={...line,id:'load-line',valor:130,valorMaterial:100,valorServicos:30,valorAplainamento:20,valorEndireitamento:10,grupoCargaId:'load',cargaStatus:'concluido',cargaBaixadaEm:now-86400000,compradorDestino:'Cliente de teste aplainado',dadosClienteCargaV407:{nome:'Cliente de teste aplainado',clienteIdV938:'client1'},financeiroOriginalV403:{tipoDesconto:'percentual',desconto:10,frete:20,outras:5}};
 s.records.set('empresas/tenant/dados/sm2_carregamentos/registros/load-line',row);s.records.set('empresas/tenant/dados/sm2_madeiras/registros/wood',{nome:'Garapeira',tipoCadastro:'m3'});seedReturnPayment(s,'load','load',now);
 const view=await readReturnSourceV970(s.db,owner,{companyId:'tenant',kind:'load',sourceId:'load'},now);assert.equal(view.source.processing['0'].servicesCents,2700);
 const r=await confirmReturnV970(s.db,owner,{companyId:'tenant',id:randomUUID(),kind:'load',sourceId:'load',signature:view.source.signature,revision:0,refundProcessingV992:true,processingSignature:view.source.processingSignature,financialSignature:view.source.financial.signature,date:'2026-12-12',reason:'Retorno',stock:'estoque2',refundServices:false,pickupCents:0,lines:[{key:'0',quantity:2,condition:'available'}],acknowledged:true},now);assert.equal(r.receipt.materialCents,1800);assert.equal(r.receipt.servicesCents,540);assert.equal(r.receipt.creditCents,2340);assert.deepEqual(s.records.get('empresas/tenant/dados/sm2_carregamentos/registros/load-line'),row);
});
test('raw goods cannot request a planing refund and uncertain/damaged goods never enter available planed stock',async()=>{
 const s=setup();const order=s.records.get(base+'origin');order.itens[0]={...line,aplainamento:false,endireitamento:false};s.records.set(base+'origin',order);
 // Use a fresh sale receipt matching the non-processed original.
 for(const key of [...s.records.keys()])if(key.startsWith(financeCollectionPath('tenant')+'/')||key.includes('VendasRecebimentos/'))s.records.delete(key);seedReturnPayment(s,'order','origin',now);
 const cmd=await s.command(2,true),n=s.writes.length;await assert.rejects(s.confirm(cmd),/somente para materiais aplainados/);assert.equal(s.writes.length,n);
 const damaged=setup(),input=await damaged.command(2,true);input.lines[0].condition='damaged';await damaged.confirm(input);assert(![...damaged.records.keys()].some(key=>key.includes('/sm2_estoque2/')));
});
