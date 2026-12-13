import test from 'node:test';import assert from 'node:assert/strict';import {randomUUID} from 'node:crypto';
import {returnProofV980,returnSettlementV980} from '../Netlify/Funtions/lib/return-proof.mjs';
import {customerCreditV978} from '../Netlify/Funtions/lib/customer-credit.mjs';
import {fakeCrmDb,fixtureCrmSeed} from './fixtures/crm-db.mjs';import {seedReturnPayment} from './fixtures/return-finance.mjs';
import {persistentLinkRefV979,sharedDocumentAvailableV979} from '../Netlify/Funtions/lib/persistent-document.mjs';
const now=Date.UTC(2026,11,12,12),owner={uid:'owner',emailVerified:true};
function setup(){
 const s=fakeCrmDb(fixtureCrmSeed()),id=randomUUID(),date='2026-12-12';
 s.records.set('empresas/tenant/dados/sm2_orcamentos_guardados/registros/origin',{status:'entregue',clienteIdV938:'client1',cliente:'Cliente',itens:[{tipoMedida:'unidade',quantidade:10,valorMaterial:100,valor:100}]});
 const seed=seedReturnPayment(s,'order','origin',now);const row=s.records.get(seed.path);row.settlement.returnAdjustments=[{id,date,amountCents:10000}];s.records.set(seed.path,row);
 const receipt={id,status:'confirmed',kind:'order',sourceId:'origin',date,customer:{name:'Cliente',clientId:'client1'},reason:'Sobra de material',creditCents:10000,lines:[{description:'Madeira',quantity:10,unit:'un.',creditCents:10000,stock:'estoque1',condition:'available'}]};s.records.set('empresas/tenant/financeiroPreviaRegistrosDevolucoesV970/'+id,receipt);
 const proof=(patch={})=>returnProofV980(s.db,owner,{companyId:'tenant',action:'settlement',id,...patch},now);
 const refund=cents=>customerCreditV978(s.db,owner,{companyId:'tenant',action:'refund',id:randomUUID(),kind:'order',sourceId:'origin',amountCents:cents,date,method:'pix',reference:'PIX',acknowledged:true},now);
 return {...s,seed,id,receipt,proof,refund};
}
test('confirmed refund is visible in original receipt scope; partial and final settlement reflect canonical available credit',async()=>{
 const s=setup();assert.equal((await s.proof()).summary.status,'Crédito disponível');await s.refund(2500);let summary=(await s.proof()).summary;assert.equal(summary.status,'Acerto parcial');assert.equal(summary.refundCents,2500);assert.equal(summary.availableCents,7500);assert.equal(summary.events[0].method,'pix');assert.equal(summary.events[0].date,'2026-12-12');
 await s.refund(7500);summary=(await s.proof()).summary;assert.equal(summary.status,'Acerto concluído');assert.equal(summary.availableCents,0);assert.equal(summary.refundCents,10000);assert.equal(summary.events.length,2);assert.equal(s.receipt.creditCents,10000);
});
test('shared proof comes from server, reuses token and preserves sent snapshot until explicit update; disable blocks public access',async()=>{
 const s=setup();await s.refund(2500);const first=await s.proof({action:'proof-link'}),ref=persistentLinkRefV979(s.db,first.token),old=structuredClone(s.records.get(ref.path));assert.equal(old.document.tipo,'devolucao');assert.equal(old.document.acertos[0].forma,'Pix');assert(!JSON.stringify(old.document).includes('createdBy'));assert.equal(old.expiresAt,null);
 await s.refund(7500);const reuse=await s.proof({action:'proof-link'});assert.equal(reuse.token,first.token);assert.deepEqual(s.records.get(ref.path),old);
 const update=await s.proof({action:'proof-link',mode:'update',revision:1});assert.equal(update.token,first.token);assert.equal(s.records.get(ref.path).document.totais[1].valor,'Acerto concluído');assert.equal(s.records.get(ref.path).document.acertos.length,2);
 await assert.rejects(s.proof({action:'proof-link',mode:'update',revision:1}),/mudou/);
 await s.proof({action:'proof-link',mode:'disable',revision:2});assert.equal(sharedDocumentAvailableV979(s.records.get(ref.path)),false);
});
test('repeated/concurrent link creation does not duplicate tokens; no cash mutation; missing or foreign receipt cannot share',async()=>{
 const s=setup(),n=s.writes.length,a=await Promise.all([s.proof({action:'proof-link'}),s.proof({action:'proof-link'})]);assert.equal(a[0].token,a[1].token);assert.equal(s.writes.length-n,3);assert(!s.writes.some(p=>p.includes('CaixaMovimentos')));
 await assert.rejects(s.proof({id:randomUUID()}),/não encontrada/);await assert.rejects(s.proof({companyId:'other'}),/empresa/);await assert.rejects(returnProofV980(s.db,{uid:'seller',emailVerified:true},{companyId:'tenant',id:s.id,action:'proof-link'},now),/exclusivo/);
});
test('unknown and unpaid documents are never called refunded; applied credit is separated from cash refund',()=>{
 assert.equal(returnSettlementV980(null).status,'Acerto a conferir');assert.equal(returnSettlementV980({amountCents:10000,settlement:{payments:[]}}).status,'Sem crédito disponível');
 const summary=returnSettlementV980({amountCents:10000,settlement:{payments:[{id:randomUUID(),date:'2026-12-12',amountCents:10000}],returnAdjustments:[{id:randomUUID(),date:'2026-12-12',amountCents:10000}],creditDispositions:[{id:randomUUID(),type:'apply',amountCents:10000,date:'2026-12-12'}]}});assert.equal(summary.status,'Acerto concluído');assert.equal(summary.refundCents,0);assert.equal(summary.appliedCents,10000);
});

test('public proof uses the configured sawmill name and omits internal stock routing without changing accounting',async()=>{
 const s=setup();s.receipt.lines[0].closed=true;const result=await s.proof({action:'proof-link',companyName:'Madeireira Exemplo'});const ref=persistentLinkRefV979(s.db,result.token),saved=s.records.get(ref.path);assert.equal(saved.document.nome,'Madeireira Exemplo');assert(!JSON.stringify(saved.document.itens).includes('Estoque 1'));assert(!JSON.stringify(saved.document.itens).includes('Estoque disponível'));assert.match(saved.document.itens[0].medidas,/Volume fechado/);assert.equal(saved.document.itens[0].volume,'Material aprovado');
 // Upgrade an already sent V980 snapshot: presentation only, same token and financial content.
 const old={...saved,presentationV981:undefined,document:{...saved.document,nome:'Comprovante de devolução',itens:[{...saved.document.itens[0],medidas:'Retorno: Estoque 1 · Volume fechado',volume:'Estoque disponível'}]}};s.records.set(ref.path,old);const totals=structuredClone(old.document.totais),again=await s.proof({action:'proof-link',companyName:'Madeireira Exemplo'});assert.equal(again.token,result.token);const updated=s.records.get(ref.path);assert.equal(updated.document.nome,'Madeireira Exemplo');assert.equal(updated.document.itens[0].medidas,'Volume fechado');assert.deepEqual(updated.document.totais,totals);assert.equal(updated.updatedAt,old.updatedAt);
});
