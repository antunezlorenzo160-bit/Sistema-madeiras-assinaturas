import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
import {fakeCrmDb,fixtureCrmSeed} from './fixtures/crm-db.mjs';
import {seedReturnPayment} from './fixtures/return-finance.mjs';
import {readReturnSourceV970,confirmReturnV970} from '../Netlify/Funtions/lib/material-returns.mjs';
import {customerCreditV978} from '../Netlify/Funtions/lib/customer-credit.mjs';
import {exchangePathV990} from '../Netlify/Funtions/lib/material-exchanges.mjs';
import {creditOrderSnapshotV978} from '../public/customer-credit.mjs';
import {saleReceiptPathV807} from '../Netlify/Funtions/lib/sale-receipts.mjs';
import {loadSaleKeys} from '../Netlify/Funtions/lib/load-sales.mjs';
import {saleBalanceV976} from '../public/sale-receipts.mjs';
import {returnProofV980} from '../Netlify/Funtions/lib/return-proof.mjs';
import {persistentLinkRefV979} from '../Netlify/Funtions/lib/persistent-document.mjs';
const now=Date.UTC(2026,11,12,12),owner={uid:'owner',emailVerified:true},base='empresas/tenant/dados/sm2_orcamentos_guardados/registros/';
const item={id:'i',madeiraId:'wood',madeira:'Garapeira',tipoMedida:'m3',quantidade:10,espessura:5,largura:10,comprimento:2,volume:.1,preco:1000,valorMaterial:100,valor:100};
async function setup(paid='full',quantity=10){
 const s=fakeCrmDb(fixtureCrmSeed());s.records.set('empresas/tenant/dados/sm2_madeiras/registros/wood',{nome:'Garapeira',tipoCadastro:'m3'});
 s.records.set(base+'original',{clienteIdV938:'client1',cliente:'Cliente de teste cadastrado',telefone:'49999991234',status:'entregue',entregueEm:now-86400000,itens:[item],desconto:0});
 seedReturnPayment(s,'order','original',now,paid);
 const source=await readReturnSourceV970(s.db,owner,{companyId:'tenant',kind:'order',sourceId:'original'},now),id=randomUUID();
 const result=await confirmReturnV970(s.db,owner,{companyId:'tenant',id,kind:'order',sourceId:'original',signature:source.source.signature,revision:source.state.revision,date:'2026-12-12',reason:'Troca',stock:'estoque1',refundServices:false,pickupCents:0,lines:[{key:'0',quantity,condition:'available'}],acknowledged:true},now);
 const call=(input,identity=owner)=>customerCreditV978(s.db,identity,{companyId:'tenant',...input},now);
 const draft=(total,credit,id='replacement')=>{const o={id,clienteIdV938:'client1',cliente:'Cliente de teste cadastrado',telefone:'49999991234',status:'pendente',itens:[{...item,madeira:'Cedrinho',valor:total/100,valorMaterial:total/100}],desconto:0,exchangeV990:{returnIds:[result.receipt.id]},...(credit?{creditIntentV978:{customerId:'client1',amountCents:credit}}:{})};s.records.set(base+id,o);return o;};
 const command=o=>({action:'confirm-order',exchange:true,id:randomUUID(),clientId:'client1',orderId:o.id,amountCents:o.creditIntentV978?.amountCents||0,orderSignature:createHash('sha256').update(creditOrderSnapshotV978(o)).digest('hex'),dataEntrega:'2026-12-15',urgencia:'baixa',ordemFila:1,acknowledged:true});
 return {...s,call,draft,command,receipt:result.receipt};
}
test('paid exchange applies original credit, keeps original sale, and charges only replacement remainder; retry is immutable',async()=>{
 const s=await setup(),original=structuredClone(s.records.get(base+'original')),o=s.draft(15000,10000),cmd=s.command(o),result=await s.call(cmd);
 assert.equal(result.exchange.differenceCents,5000);assert.equal(result.order.exchangeV990.confirmed,true);assert.deepEqual(s.records.get(base+'original'),original);
 const financial=s.records.get(saleReceiptPathV807('tenant')+'/'+loadSaleKeys('order-sale:'+o.id).entryId);assert.equal(saleBalanceV976(financial).balanceCents,5000);assert.equal(saleBalanceV976(financial).paidCents,0);
 assert.equal((await s.call({action:'balance',kind:'order',sourceId:'original'})).availableCents,0);assert(s.records.has(exchangePathV990('tenant')+'/'+s.receipt.id));
 assert(!s.writes.some(p=>p.includes('CaixaMovimentos')));const n=s.writes.length;assert.equal((await s.call(cmd)).repeated,true);assert.equal(s.writes.length,n);
 await assert.rejects(s.call({...cmd,amountCents:1}),/outros dados/);
});
test('cheaper substitute leaves credit; unpaid and partial returns never create fictitious paid credit',async()=>{
 const cheap=await setup();assert.equal((await cheap.call(cheap.command(cheap.draft(6000,6000)))).exchange.differenceCents,0);assert.equal((await cheap.call({action:'balance',kind:'order',sourceId:'original'})).availableCents,4000);
 const unpaid=await setup(0),result=await unpaid.call(unpaid.command(unpaid.draft(8000,0)));assert.equal(result.exchange.debtReductionCents,10000);assert.equal(result.exchange.appliedCents,0);assert.equal(result.exchange.differenceCents,8000);assert(!result.order.creditAppliedV978);
 const partial=await setup(3000),p=await partial.call(partial.command(partial.draft(8000,3000)));assert.equal(p.exchange.debtReductionCents,7000);assert.equal(p.exchange.differenceCents,5000);
});
test('same returned material cannot supply two exchanges even with zero credit and concurrent confirmations',async()=>{
 const s=await setup(0),a=s.command(s.draft(8000,0,'a')),b=s.command(s.draft(7000,0,'b'));const result=await Promise.allSettled([s.call(a),s.call(b)]);assert.equal(result.filter(r=>r.status==='fulfilled').length,1);assert.match(result.find(r=>r.status==='rejected').reason.message,/já pertence/);
});
test('changed metadata, excessive credit, wrong customer and staff confirmations reject without any write',async()=>{
 const s=await setup(),o=s.draft(15000,10000),cmd=s.command(o);o.exchangeV990.returnIds=[randomUUID()];s.records.set(base+o.id,o);let n=s.writes.length;await assert.rejects(s.call(cmd),/mudou/);assert.equal(s.writes.length,n);
 o.exchangeV990.returnIds=[s.receipt.id];o.clienteIdV938='other';s.records.set(base+o.id,o);await assert.rejects(s.call({...s.command(o),clientId:'other'}),/mesmo cliente|cadastro/);assert.equal(s.writes.length,n);
 await assert.rejects(s.call({...cmd,exchange:'yes'}),/inválida/);await assert.rejects(s.call(cmd,{uid:'seller',emailVerified:true}),/exclusivo/);
 const fresh=await setup(),d=fresh.draft(15000,11000);await assert.rejects(fresh.call(fresh.command(d)),/ultrapassa/);
});
test('failed transaction creates neither confirmed replacement nor credit debit nor exchange record',async()=>{
 const s=await setup(),cmd=s.command(s.draft(15000,10000)),n=s.writes.length;s.db.failWrite=true;await assert.rejects(s.call(cmd),/unavailable/);assert.equal(s.writes.length,n);assert.equal(s.records.get(base+'replacement').status,'pendente');assert(!s.records.has(exchangePathV990('tenant')+'/'+s.receipt.id));s.db.failWrite=false;assert.equal((await s.call({action:'balance',kind:'order',sourceId:'original'})).availableCents,10000);
});
test('exchange proof and persistent link include both sides, payment difference and no internal stock identifiers',async()=>{
 const s=await setup();await s.call(s.command(s.draft(15000,10000)));const input={companyId:'tenant',id:s.receipt.id,action:'settlement'},proof=await returnProofV980(s.db,owner,input,now);assert.equal(proof.exchange.items[0].madeira,'Cedrinho');assert.equal(proof.exchange.balanceCents,5000);
 const link=await returnProofV980(s.db,owner,{...input,action:'proof-link',companyName:'Madeireira Teste'},now),doc=s.records.get(persistentLinkRefV979(s.db,link.token).path).document;assert.equal(doc.tipo,'troca');assert(doc.itens.some(i=>i.produto.startsWith('Devolvido:')));assert(doc.itens.some(i=>i.produto.startsWith('Substituto:')));assert(!JSON.stringify(doc).includes('Estoque 1'));assert.equal(doc.nome,'Madeireira Teste');assert(doc.totais.some(t=>t.rotulo==='Diferença a pagar na confirmação'&&t.valor.includes('50,00')));
});
test('load exchange stays attached to the chosen load, preserving its shared trip neighbor',async()=>{
 const s=fakeCrmDb(fixtureCrmSeed()),path='empresas/tenant/dados/sm2_carregamentos/registros/';s.records.set('empresas/tenant/dados/sm2_madeiras/registros/wood',{nome:'Garapeira',tipoCadastro:'m3'});
 const row={...item,grupoCargaId:'load',cargaStatus:'concluido',cargaBaixadaEm:now-86400000,compradorDestino:'Cliente de teste cadastrado',dadosClienteCargaV407:{nome:'Cliente de teste cadastrado',telefone:'49999991234',clienteIdV938:'client1'},viagemCompartilhadaId:'trip'};s.records.set(path+'line',row);const neighbor={...row,grupoCargaId:'other',compradorDestino:'Outro cliente'};s.records.set(path+'neighbor',neighbor);seedReturnPayment(s,'load','load',now);
 const input={companyId:'tenant',kind:'load',sourceId:'load'},source=await readReturnSourceV970(s.db,owner,input,now),id=randomUUID();const result=await confirmReturnV970(s.db,owner,{...input,id,signature:source.source.signature,revision:source.state.revision,date:'2026-12-12',reason:'Troca da carga',stock:'estoque1',refundServices:false,pickupCents:0,lines:[{key:'0',quantity:10,condition:'available'}],acknowledged:true},now);
 const o={id:'new-load-replacement',clienteIdV938:'client1',cliente:'Cliente de teste cadastrado',telefone:'49999991234',status:'pendente',itens:[item],creditIntentV978:{customerId:'client1',amountCents:10000},exchangeV990:{returnIds:[result.receipt.id]}};s.records.set(base+o.id,o);
 const confirmed=await customerCreditV978(s.db,owner,{companyId:'tenant',action:'confirm-order',exchange:true,id:randomUUID(),clientId:'client1',orderId:o.id,amountCents:10000,orderSignature:createHash('sha256').update(creditOrderSnapshotV978(o)).digest('hex'),dataEntrega:'2026-12-15',ordemFila:1,acknowledged:true},now);assert.equal(confirmed.exchange.kind,'load');assert.equal(confirmed.exchange.sourceId,'load');assert.deepEqual(s.records.get(path+'neighbor'),neighbor);assert.deepEqual(s.records.get(path+'line'),row);
});
test('money already refunded cannot be reused for an exchange',async()=>{
 const s=await setup();await s.call({action:'refund',id:randomUUID(),kind:'order',sourceId:'original',amountCents:10000,date:'2026-12-12',method:'pix',reference:'Real payout',acknowledged:true});const n=s.writes.length;await assert.rejects(s.call(s.command(s.draft(15000,10000))),/saldo/);assert.equal(s.writes.length,n);
});
test('several launches form one exchange; each return receipt resolves the same consolidated proof',async()=>{
 const s=await setup('full',5),source=await readReturnSourceV970(s.db,owner,{companyId:'tenant',kind:'order',sourceId:'original'},now),id=randomUUID();
 await confirmReturnV970(s.db,owner,{companyId:'tenant',id,kind:'order',sourceId:'original',signature:source.source.signature,revision:source.state.revision,date:'2026-12-12',reason:'Segunda medida',stock:'estoque1',refundServices:false,pickupCents:0,lines:[{key:'0',quantity:5,condition:'available'}],acknowledged:true},now);
 const order=s.draft(15000,10000);order.exchangeV990.returnIds.push(id);s.records.set(base+order.id,order);const result=await s.call(s.command(order));assert.equal(result.exchange.materialCents,10000);assert.equal(result.exchange.returnIds.length,2);const proof=await returnProofV980(s.db,owner,{companyId:'tenant',id,action:'settlement'},now);assert.equal(proof.exchange.returned.length,2);assert.equal(proof.exchange.appliedCents,10000);assert.equal(s.records.get(exchangePathV990('tenant')+'/'+id).exchangeId,s.receipt.id);
});


test('exchange balance is scoped to the original document and verifies registered customer without moving credit',async()=>{
 const s=await setup(),n=s.writes.length;const result=await s.call({action:'balance',kind:'order',sourceId:'original',expectedClientId:'client1'});assert.equal(result.availableCents,10000);assert.equal(s.writes.length,n);
 await assert.rejects(s.call({action:'balance',kind:'order',sourceId:'original',expectedClientId:'other'}),/não está vinculado/);assert.equal(s.writes.length,n);
 await assert.rejects(s.call({action:'refund',expectedClientId:'client1'}),/cliente e a origem/);
});

test('delivered signed legacy order can link to registered client through history without rewriting sale or return; credit becomes discoverable',async()=>{
 const {linkCustomerHistoryV938,readCustomerHistoryV938}=await import('../Netlify/Funtions/lib/customer-history.mjs');const s=await setup();
 const original=s.records.get(base+'original');delete original.clienteIdV938;original.assinaturaStatus='assinado';original.assinaturaImagem='preserve-signature';original.assinadoPor='Cliente original';original.assinadoEm=now-1;s.records.set(base+'original',original);
 const receiptPath=exchangePathV990('tenant').replace('TrocasV990','DevolucoesV970')+'/'+s.receipt.id,receipt=s.records.get(receiptPath);receipt.customer.clientId=null;s.records.set(receiptPath,receipt);
 const before=structuredClone(original),returnBefore=structuredClone(receipt),input={companyId:'tenant',source:'orders',recordId:'original'};
 const target=await readCustomerHistoryV938(s.db,owner,{...input,action:'link-target'});assert.equal(target.clientId,null);assert.equal(target.status,'entregue');assert.equal(target.canLink,true);assert(!JSON.stringify(target).includes('preserve-signature'));
 assert.equal((await s.call({action:'balance',clientId:'client1'})).availableCents,0);const writes=s.writes.length;
 await linkCustomerHistoryV938(s.db,owner,{...input,action:'link',clientId:'client1',revision:target.revision,active:true});
 assert.deepEqual(s.records.get(base+'original'),before);assert.deepEqual(s.records.get(receiptPath),returnBefore);assert(s.writes.slice(writes).every(path=>path.includes('/consultaClientesPreviaV938/')));
 const linked=await readCustomerHistoryV938(s.db,owner,{...input,action:'link-target'});assert.equal(linked.clientId,'client1');assert.equal(linked.revision,1);assert.equal((await s.call({action:'balance',clientId:'client1'})).availableCents,10000);
 assert.equal((await s.call({action:'balance',kind:'order',sourceId:'original',expectedClientId:'client1'})).availableCents,10000);
 await assert.rejects(readCustomerHistoryV938(s.db,owner,{...input,companyId:'other',action:'link-target'}),/empresa/);
});
