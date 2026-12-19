import test from 'node:test';
import assert from 'node:assert/strict';
import {customerHistoryDb} from './fixtures/customer-history-db.mjs';
import {customerHistoryWatchFixture} from './fixtures/customer-history-watch.mjs';
import {confirmLogPurchase,logPurchaseRecordsPath} from '../Netlify/Funtions/lib/log-purchase.mjs';
import {confirmLogLabourV804,receiveLogLabourV804,cancelLogLabourV804,logLabourRecordsV804} from '../Netlify/Funtions/lib/log-labour.mjs';
import {savePurchasePayment} from '../Netlify/Funtions/lib/purchase-payments.mjs';
import {financeCollectionPath} from '../Netlify/Funtions/lib/finance-access.mjs';
import {readCustomerHistoryV938 as read,linkCustomerHistoryV938 as link,customerHistoryContextV938} from '../Netlify/Funtions/lib/customer-history.mjs';
import {signHistoryCheckpointV941,readHistoryCheckpointV941} from '../Netlify/Funtions/lib/customer-history-sync.mjs';
import {chClientViewV938 as view,chProjectV938 as project} from '../public/customer-history.mjs';
const owner={uid:'owner',emailVerified:true},now=Date.UTC(2026,11,6,16),today='2026-12-07';
const id='8a58eaf9-6084-4bb0-b68e-062fcf477f4b',lineId='b28dedf2-646b-4981-b7ae-0de09b5ed6bd',paymentId='a2d00244-a75c-44a4-aa30-bd78176a744d';
const client={id:'client1',nome:'Parceiro de toras',telefone:'49999991234'};
const row={id:lineId,especie:'Pinus',diametro:30,comprimento:6,quantidade:1,formula:'diametro_quadrado'};
const purchase={companyId:'tenant',id,date:'2026-12-01',supplier:client.nome,reference:'Compra antiga',lines:[{...row,unitCents:100000}],freightCents:0,otherCents:0,freightIncluded:false,otherIncluded:false,payment:{mode:'partial',dueDate:'2026-12-05',paidDate:'2026-12-01',paidCents:10000}};
const labour={companyId:'tenant',id,date:'2026-12-01',client:client.nome,description:'Mão de obra de toras',reference:'Serviço antigo',lines:[{...row,precoMaoObra:100}],payment:{mode:'partial',dueDate:'2026-12-05',paidDate:'2026-12-01',paidCents:1000}};
function setup(){const s=customerHistoryDb();s.records.set('empresas/tenant/dados/sm2_clientes/registros/client1',client);s.records.set('empresas/tenant/dados/sm2_clientes/registros/homonym',{...client,id:'homonym',telefone:'11988887777'});s.records.set('empresas/tenant/dados/sm2_servicos/registros/cubagem_toras_linha_'+lineId,{...labour.lines[0],ativo:true});return s;}
async function rows(s){const c=await read(s.db,owner,{action:'context',companyId:'tenant'}),out=[];for(const source of c.sources){let cursor=null;do{const page=await read(s.db,owner,{action:'page',companyId:'tenant',source,cursor});out.push(...page.rows);cursor=page.nextCursor;}while(cursor);}return out;}
const report=input=>view(input,client,{complete:true,today});
async function bind(s,source){return link(s.db,owner,{companyId:'tenant',source,recordId:id,clientId:'client1',revision:0});}
test('old log purchase and labour receipts are visible but names never automatically merge homonyms',async()=>{
 const s=setup();await confirmLogPurchase(s.db,owner,purchase,now);await confirmLogLabourV804(s.db,owner,labour,now);
 const raw=await rows(s),v=report(raw);assert.equal(v.accounts.length,0);assert(v.possible.some(r=>r.source==='logPurchases'));assert(v.possible.some(r=>r.source==='logLabour'));
 const original=structuredClone([...s.records]);s.writes.length=0;await bind(s,'logPurchases');await bind(s,'logLabour');assert(s.writes.every(p=>p.includes('/consultaClientesPreviaV938/')));for(const [path,value]of original)assert.deepEqual(s.records.get(path),value);
 const linked=await rows(s),a=report(linked.map(r=>r.source==='cash'?{...r,receiptId:''}:r));assert.equal(a.accounts.length,2);assert.equal(a.summary.unknownCount,0);assert.equal(a.summary.paidCents,1000);assert.equal(a.summary.receivableCents,4400);assert.equal(a.summary.overdueCents,4400);assert.equal(a.summary.outgoingPaidCents,10000);assert.equal(a.summary.payableCents,44000);assert.equal(a.summary.payableOverdueCents,44000);
 assert(a.confirmed.some(r=>r.source==='cash'));const p=a.confirmed.find(r=>r.source==='logPurchases');assert.equal(p.lines[0].diametro,30);assert.equal(p.totalVolume,.54);assert.equal(p.lines[0].amountCents,54000);
 const b=view(linked,{...client,id:'homonym',telefone:'11988887777'},{complete:true,today});assert.equal(b.accounts.length,0);
});
test('later payments use current ledger for purchase and dedicated labour receipt, never stale initial terms or cash twice',async()=>{
 const s=setup(),p=(await confirmLogPurchase(s.db,owner,purchase,now)).receipt,l=(await confirmLogLabourV804(s.db,owner,labour,now)).receipt;await bind(s,'logPurchases');await bind(s,'logLabour');
 await savePurchasePayment(s.db,owner,{companyId:'tenant',entryId:p.entryId,revision:1,operationId:paymentId,action:'pay',date:'2026-12-06',amountCents:44000},now);
 await receiveLogLabourV804(s.db,owner,{companyId:'tenant',id,revision:l.revision,paymentId,date:'2026-12-06',amountCents:4400},now);
 const v=report(await rows(s));assert.equal(v.summary.unknownCount,0);assert.equal(v.summary.paidCents,5400);assert.equal(v.summary.outgoingPaidCents,54000);assert.equal(v.summary.receivableCents,0);assert.equal(v.summary.payableCents,0);assert.equal(v.accounts.length,2);assert.equal(v.accounts.find(a=>a.type==='sale').payments.length,2);
 assert.equal(s.records.get(logPurchaseRecordsPath('tenant')+'/'+id).payment.paidCents,10000);
 await cancelLogLabourV804(s.db,owner,{companyId:'tenant',id,revision:2},now);const cancelled=report(await rows(s));assert.equal(cancelled.accounts.length,1);assert(cancelled.confirmed.some(r=>r.source==='logLabour'&&r.status==='cancelled'));assert.equal(cancelled.summary.paidCents,0);
});
test('inconsistent/missing original logs and overpayments require review instead of inventing a balance',async()=>{
 const s=setup();const receipt=(await confirmLogLabourV804(s.db,owner,labour,now)).receipt;await bind(s,'logLabour');const original=await rows(s);
 for(const change of [r=>r.source==='logLabour'?{...r,entryMismatch:true}:r,r=>r.source==='logLabour'?{...r,amountCents:9999}:r,r=>r.source==='logLabour'?{...r,settlement:{...r.settlement,payments:[{id:paymentId,date:'2026-12-01',amountCents:99999}]}}:r,r=>r.source==='finance'?{...r,receivedCents:0}:r]){const v=report(original.map(change));assert.equal(v.summary.unknownCount,1);assert.equal(v.summary.paidCents,0);assert.equal(v.summary.receivableCents,0);}
 const missing=report(original.filter(r=>r.source!=='logLabour').concat(project('links','manual',{source:'finance',recordId:receipt.entryId,clientId:'client1',active:true})));assert.equal(missing.summary.unknownCount,1);
});
test('new log sources are owner-only and tenant scoped; detail projection masks unneeded secrets and invalid identities',async()=>{
 const s=setup();await confirmLogPurchase(s.db,owner,purchase,now);const path=logPurchaseRecordsPath('tenant')+'/'+id;s.records.set(path,{...s.records.get(path),privateSecret:'never expose',signature:'private signature',lines:[{...row,privateSecret:'line secret'}]});
 for(const source of ['logPurchases','logLabour']){await assert.rejects(read(s.db,{uid:'seller',emailVerified:true},{companyId:'tenant',action:'page',source}));await assert.rejects(read(s.db,{...owner,emailVerified:false},{companyId:'tenant',action:'page',source}));await assert.rejects(link(s.db,{...owner,emailVerified:false},{companyId:'tenant',source,recordId:id,clientId:'client1',revision:0}));}
 const page=await read(s.db,owner,{companyId:'tenant',action:'page',source:'logPurchases'});assert(!JSON.stringify(page).includes('secret'));assert(!JSON.stringify(page).includes('signature'));assert.equal(page.rows[0].contact.name,client.nome);
 s.records.set(path,{...s.records.get(path),companyId:'other'});assert.equal((await read(s.db,owner,{companyId:'tenant',action:'page',source:'logPurchases'})).rows.length,0);await assert.rejects(bind(s,'logPurchases'));
});
test('new receipt pages are bounded and all old receipts can be read without a recent-date cutoff',async()=>{
 const s=setup();for(let i=0;i<25;i++)s.records.set(logPurchaseRecordsPath('tenant')+'/old-'+String(i).padStart(2,'0'),{companyId:'tenant',supplier:client.nome,date:'2020-01-01',totalCents:100,lines:[]});
 const page=await read(s.db,owner,{companyId:'tenant',action:'page',source:'logPurchases'});assert.equal(page.rows.length,20);assert(page.nextCursor);const next=await read(s.db,owner,{companyId:'tenant',action:'page',source:'logPurchases',cursor:page.nextCursor});assert.equal(next.rows.length,5);assert.equal(next.nextCursor,null);
});
test('incremental log receipt updates/deletes and old checkpoints reuse authorized collections without a rescan',async()=>{
 const s=setup(),watch=customerHistoryWatchFixture(s),options={secret:'test',streamFactory:watch.streamFactory};await confirmLogLabourV804(s.db,owner,labour,now);
 const ctx=await customerHistoryContextV938(s.db,owner,'tenant'),alias=ctx.cacheAliases[0];assert(alias);assert(!alias.sources.includes('logLabour'));
 const old=signHistoryCheckpointV941({...ctx,fingerprint:alias.fingerprint},'finance',{kind:'read',readTime:s.readTime},'test');assert(readHistoryCheckpointV941(ctx,'finance',old,'test'));assert.throws(()=>readHistoryCheckpointV941({...ctx,uid:'foreign'},'finance',old,'test'));
 const count=s.queryReads.length;await read(s.db,owner,{companyId:'tenant',action:'delta',source:'finance',checkpoint:old,knownCount:1},options);assert.equal(s.queryReads.length,count);
 const page=await read(s.db,owner,{companyId:'tenant',action:'page',source:'logLabour'},options),path=logLabourRecordsV804('tenant')+'/'+id;
 watch.put(path,{...s.records.get(path),reference:'Alterado',privateSecret:'secret'});const delta=await read(s.db,owner,{companyId:'tenant',action:'delta',source:'logLabour',checkpoint:page.baselineCheckpoint,knownCount:1},options);assert.equal(delta.rows[0].reference,'Alterado');assert(!JSON.stringify(delta).includes('secret'));
 watch.remove(path);const removed=await read(s.db,owner,{companyId:'tenant',action:'delta',source:'logLabour',checkpoint:delta.checkpoint,knownCount:1},options);assert.deepEqual(removed.removedIds,[id]);
});
