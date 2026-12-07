import test from 'node:test';
import assert from 'node:assert/strict';
import {chProjectV938 as project,chProfilesV938 as profiles,chClientViewV938 as view,chSearchV938 as search} from '../public/customer-history.mjs';
import {readCustomerHistoryV938 as read,linkCustomerHistoryV938 as link} from '../Netlify/Funtions/lib/customer-history.mjs';
import {fakeCrmDb,fixtureCrmSeed} from './fixtures/crm-db.mjs';
const owner={uid:'owner',email:'owner@test',emailVerified:true},client={id:'a',nome:'João Silva',telefone:'49999991234',documento:'12345678901'},other={id:'b',nome:'João Silva',telefone:'11988887777',documento:'98765432100'},today='2026-12-07';
const clients=[client,other].map(c=>project('clients',c.id,c));
const order=(id,extra={})=>project('orders',id,{cliente:client.nome,telefone:client.telefone,clienteIdV938:'a',status:'confirmado',itens:[{tipoMedida:'unidade',quantidade:1,valorMaterial:100,valor:100}],...extra},{saleId:'account-'+id});
const payment=(amountCents,extra={})=>({id:'10000000-0000-4000-8000-000000000001',date:'2026-12-01',amountCents,...extra});
const receipt=(id,extra={})=>project('receipts','account-'+id,{amountCents:10000,settlement:{mode:'credit',dueDate:'2026-12-05',payments:[]},...extra});
function dbFixture(){
 const s=fakeCrmDb(fixtureCrmSeed()),collection=s.db.collection;
 s.db.collection=(...args)=>{const decorate=q=>{const wrap={...q,select:()=>wrap};for(const k of ['where','orderBy','limit','startAfter'])wrap[k]=(...a)=>decorate(q[k](...a));return wrap;};return decorate(collection(...args));};
 return s;
}
test('homonyms remain separated by customer ID; legacy name never joins confirmed financial totals',()=>{
 const rows=[...clients,order('one'),order('two',{clienteIdV938:'b',telefone:other.telefone}),order('old',{clienteIdV938:null})];
 const a=view(rows,client,{today,complete:true}),b=view(rows,other,{today,complete:true});
 assert.deepEqual(a.confirmed.map(r=>r.id),['one']);assert.deepEqual(b.confirmed.map(r=>r.id),['two']);assert.equal(a.possible[0].id,'old');assert.equal(a.summary.receivableCents,0);
 assert.equal(profiles(rows).length,2);assert.equal(search(profiles(rows),'joao').length,2);assert.equal(search(profiles(rows),'98765432100')[0].id,'b');assert.equal(search(profiles(rows),'49 99999')[0].id,'a');
});
test('CPF joins only after the full client catalog is scanned; repeated CPF stays uncertain',()=>{
 const r=order('old',{clienteIdV938:null,documento:client.documento});
 assert.equal(view([...clients,r],client,{complete:false}).confirmed.length,0);
 assert.equal(view([...clients,r],client,{complete:true}).confirmed.length,1);
 assert.equal(view([...clients,project('clients','c',{...other,documento:client.documento}),r],client,{complete:true}).confirmed.length,0);
});
test('account joins order, finance, receipt and note once; partial and voided payments keep real remaining installments',()=>{
 const note=project('notes','n',{orderId:'one',status:'signed',document:{snapshot:{total:10000},parcelas:[{numero:1,centavos:5000,vencimento:'2026-12-03'},{numero:2,centavos:5000,vencimento:'2026-12-10'}]}},{saleId:'account-one'});
 const finance=project('finance','account-one',{type:'sale',status:'active',source:{type:'order-sale',orderId:'one'},amountCents:10000});
 const r=receipt('one',{settlement:{mode:'partial',dueDate:'2026-12-10',payments:[payment(2000,{source:{parcela:1}}),payment(1000,{id:'20000000-0000-4000-8000-000000000002',voidedAt:1})]}});
 const v=view([...clients,order('one'),finance,r,note],client,{today,complete:true});
 assert.equal(v.accounts.length,1);assert.equal(v.summary.paidCents,2000);assert.equal(v.summary.receivableCents,8000);assert.equal(v.summary.overdueCents,3000);assert.equal(v.accounts[0].payments.length,2);
});
test('unknown terms, changed totals and combined notes are marked for review, never assumed paid or unpaid',()=>{
 for(const records of [[order('one')],[order('one'),receipt('one',{amountCents:11000})],[order('one'),project('notes','n',{orderId:'one',document:{snapshot:{total:10000,totalPedidos:1000}}},{saleId:'account-one'})]]){
  const v=view([...clients,...records],client,{complete:true,today});assert.equal(v.summary.unknownCount,1);assert.equal(v.summary.receivableCents,0);assert.equal(v.accounts[0].balanceCents,null);
 }
});
test('conflicting customer identities in the same account are flagged instead of merged',()=>{
 const rows=[...clients,order('one'),project('finance','account-one',{clienteIdV938:'b',partner:other.nome,amountCents:10000,type:'sale',status:'active'})];
 assert.equal(view(rows,client,{complete:true}).confirmed.length,0);assert.equal(view(rows,other,{complete:true}).confirmed.length,0);
});
test('manual metadata binding and removal preserve original orders and keep revision conflicts safe',async()=>{
 const s=dbFixture(),path='empresas/tenant/dados/sm2_orcamentos_guardados/registros/old-order',original=structuredClone(s.records.get(path));
 const input={companyId:'tenant',source:'orders',recordId:'old-order',clientId:'client1',revision:0,action:'link'};
 const r=await link(s.db,owner,input);assert.equal(r.row.active,true);assert.deepEqual(s.records.get(path),original);assert(s.writes.every(p=>p.includes('/consultaClientesPreviaV938/')));
 assert.equal((await link(s.db,owner,input)).duplicate,true);await assert.rejects(link(s.db,owner,{...input,active:false}),/mudou/);
 const undone=await link(s.db,owner,{...input,revision:1,active:false});assert.equal(undone.row.active,false);
 await assert.rejects(link(s.db,{uid:'seller'},input),/indisponível/);assert.deepEqual(s.records.get(path),original);
});
test('read API scopes sources by company and role and removes tokens, signature images and private costs',async()=>{
 const s=dbFixture();
 s.records.set('empresas/tenant/financeiroPreviaRegistros/sale',{clienteIdV938:'client1',partner:'Cliente',type:'sale',amountCents:12300,status:'active',costCents:9900,privateSecret:'hidden'});
 const ctx=await read(s.db,owner,{companyId:'tenant',action:'context'});assert(ctx.finance);assert(ctx.sources.includes('notes'));
 const seller=await read(s.db,{uid:'seller',emailVerified:true},{companyId:'tenant',action:'context'});assert(!seller.finance);assert(!seller.sources.includes('loads'));assert(seller.sources.includes('orders'));
 await assert.rejects(read(s.db,{uid:'seller'},{companyId:'tenant',action:'page',source:'finance'}));
 await assert.rejects(read(s.db,owner,{companyId:'other',action:'context'}));
 const page=await read(s.db,owner,{companyId:'tenant',action:'page',source:'finance'});assert(!JSON.stringify(page).includes('costCents'));assert(!JSON.stringify(page).includes('privateSecret'));assert.equal(s.writes.length,0);
});
test('pagination includes the last record after more than one page, rejects malformed cursors, queries notes of this company only',async()=>{
 const s=dbFixture();for(let i=0;i<215;i++)s.records.set('empresas/tenant/dados/sm2_clientes/registros/c'+String(i).padStart(3,'0'),{nome:'Teste '+i});
 let cursor=null,all=[];do{const p=await read(s.db,owner,{companyId:'tenant',action:'page',source:'clients',cursor});all.push(...p.rows);cursor=p.nextCursor;}while(cursor);
 assert.equal(all.length,216);assert.equal(new Set(all.map(r=>r.id)).size,216);
 await assert.rejects(read(s.db,owner,{companyId:'tenant',action:'page',source:'clients',cursor:'../other'}));
 s.records.set('promissoriasAssinaturaPrevia/own',{empresaId:'tenant',token:'secret',signatureDataUrl:'private',document:{snapshot:{cliente:{nome:'Cliente'},total:100}}});
 s.records.set('promissoriasAssinaturaPrevia/foreign',{empresaId:'other',document:{snapshot:{cliente:{nome:'Foreign'}}}});
 const p=await read(s.db,owner,{companyId:'tenant',action:'page',source:'notes'});assert.equal(p.rows.length,1);assert(!JSON.stringify(p).includes('secret'));assert(!JSON.stringify(p).includes('signatureDataUrl'));
});
test('role changes during paging reject stale financial responses',async()=>{
 const s=dbFixture(),base=s.db.collection;
 s.db.collection=(...a)=>{const q=base(...a),get=q.get;return {...q,select:()=>({...q,orderBy:()=>({...q,limit:()=>({...q,get:async()=>{const result=await get();s.records.set('membros/owner',{empresaId:'tenant',ativo:false});return result;}})})})};};
 await assert.rejects(read(s.db,owner,{companyId:'tenant',action:'page',source:'finance'}));
});
test('directed physical loads do not count a second sale; payments on both paths require review',()=>{
 const load=project('loads','line',{grupoCargaId:'load',clienteIdV938:'a',compradorDestino:client.nome,pedidoOrigemCargaV930:{pedidoId:'one'},valor:100,cargaBaixadaEm:Date.UTC(2026,11,1),cargaStatus:'baixado'},{saleId:'load-account'});
 let v=view([...clients,order('one'),receipt('one'),load],client,{complete:true,today});
 assert.equal(v.summary.receivableCents,10000);assert.equal(v.accounts.length,1);
 v=view([...clients,order('one'),receipt('one'),load,project('receipts','load-account',{loadId:'load',amountCents:10000,settlement:{mode:'credit',dueDate:'2026-12-05',payments:[]}})],client,{complete:true,today});
 assert.equal(v.summary.receivableCents,0);assert.equal(v.summary.unknownCount,2);
});
test('payables and cash movements remain separate from the customer receivable',()=>{
 const row=project('finance','purchase',{clienteIdV938:'a',partner:client.nome,type:'purchase',status:'active',amountCents:3000,date:'2026-12-01',settlement:{mode:'credit',dueDate:'2026-12-10',payments:[]}});
 const cash=project('cash','cash1',{clienteIdV938:'a',partner:client.nome,direction:'in',amountCents:10000,status:'active'});
 const v=view([...clients,order('one'),receipt('one'),row,cash],client,{complete:true,today});assert.equal(v.summary.payableCents,3000);assert.equal(v.summary.receivableCents,10000);assert.equal(v.summary.paidCents,0);assert(v.confirmed.some(r=>r.source==='cash'));
});
test('an explicit CRM customer identifies its existing legacy order and payments through the official document link',()=>{
 const old=order('legacy',{clienteIdV938:null}),crm=project('crm','crm1',{contact:{clientId:'a',name:client.nome,phone:client.telefone},document:{id:'legacy'},status:'aberta',stage:'confirmado'});
 const v=view([...clients,old,crm,receipt('legacy')],client,{complete:true,today});
 assert.equal(v.possible.length,0);assert.equal(v.confirmed.length,3);assert.equal(v.summary.receivableCents,10000);
 const conflict=project('crm','crm2',{contact:{clientId:'b',name:other.nome,phone:other.telefone},document:{id:'legacy'}});
 const disputed=view([...clients,old,crm,conflict,receipt('legacy')],other,{complete:true,today});assert.equal(disputed.confirmed.length,0);assert.equal(disputed.possible.length,4);assert.equal(disputed.summary.receivableCents,0);
});
test('ownership revoked between lookup and transaction cannot reuse a legacy admin role to bypass source permissions',async()=>{
 const s=dbFixture();
 s.db.before=()=>{
  s.records.set('empresas/tenant',{ownerUid:'new-owner'});
  s.records.set('membros/owner',{empresaId:'tenant',ativo:true,papel:'admin',permissionsVersion:2,permissoes:{clients:{read:true,write:true},orders:{read:true,write:false}}});
 };
 await assert.rejects(link(s.db,owner,{companyId:'tenant',source:'orders',recordId:'old-order',clientId:'client1',revision:0}),/Sem permissão/);assert.equal(s.writes.length,0);
});
