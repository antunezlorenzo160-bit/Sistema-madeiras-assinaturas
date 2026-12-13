import test from 'node:test';
import assert from 'node:assert/strict';
import {chProjectV938 as project,chProfilesV938 as profiles,chClientViewV938 as view,chSearchV938 as search} from '../public/customer-history.mjs';
import {readCustomerHistoryV938 as read,linkCustomerHistoryV938 as link} from '../Netlify/Funtions/lib/customer-history.mjs';
import {customerHistoryDb} from './fixtures/customer-history-db.mjs';
const owner={uid:'owner',email:'owner@test',emailVerified:true},client={id:'a',nome:'João Silva',telefone:'49999991234',documento:'12345678901'},other={id:'b',nome:'João Silva',telefone:'11988887777',documento:'98765432100'},today='2026-12-07';
const clients=[client,other].map(c=>project('clients',c.id,c));
const order=(id,extra={})=>project('orders',id,{cliente:client.nome,telefone:client.telefone,clienteIdV938:'a',status:'confirmado',itens:[{tipoMedida:'unidade',quantidade:1,valorMaterial:100,valor:100}],...extra},{saleId:'account-'+id});
const payment=(amountCents,extra={})=>({id:'10000000-0000-4000-8000-000000000001',date:'2026-12-01',amountCents,...extra});
const receipt=(id,extra={})=>project('receipts','account-'+id,{amountCents:10000,settlement:{mode:'credit',dueDate:'2026-12-05',payments:[]},...extra});
const dbFixture=customerHistoryDb;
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
 assert.equal(v.possible.length,0);assert.equal(v.confirmed.length,2);assert.equal(v.summary.receivableCents,10000);
 const conflict=project('crm','crm2',{contact:{clientId:'b',name:other.nome,phone:other.telefone},document:{id:'legacy'}});
 const disputed=view([...clients,old,crm,conflict,receipt('legacy')],other,{complete:true,today});assert.equal(disputed.confirmed.length,0);assert.equal(disputed.possible.length,2);assert.equal(disputed.summary.receivableCents,0);
});
test('ownership revoked between lookup and transaction cannot reuse a legacy admin role to bypass source permissions',async()=>{
 const s=dbFixture();
 s.db.before=()=>{
  s.records.set('empresas/tenant',{ownerUid:'new-owner'});
  s.records.set('membros/owner',{empresaId:'tenant',ativo:true,papel:'admin',permissionsVersion:2,permissoes:{clients:{read:true,write:true},orders:{read:true,write:false}}});
 };
 await assert.rejects(link(s.db,owner,{companyId:'tenant',source:'orders',recordId:'old-order',clientId:'client1',revision:0}),/Sem permissão/);assert.equal(s.writes.length,0);
});
test('a changed phone keeps old same-name documents available for review without merging homonyms or summing unconfirmed receipts',()=>{
 const changed={...client,telefone:'5499999000011'},old=order('old',{clienteIdV938:null,telefone:'5511999990001'});
 const v=view([project('clients','a',changed),old,receipt('old')],changed,{today,complete:true});
 assert.equal(v.confirmed.length,0);assert.equal(v.possible.length,1);assert.match(v.possible[0].match.reason,/telefone diferente/);assert.equal(v.unlinkedFinancialCount,1);assert.equal(v.summary.paidCents,0);
 const differentDoc=order('other',{clienteIdV938:null,documento:'98765432100'});
 assert.equal(view([project('clients','a',changed),differentDoc],changed,{complete:true}).possible.length,0);
});
test('old name variants with the same phone are proposed only for review, never automatically linked',()=>{
 const old=order('old',{clienteIdV938:null,cliente:'Outro nome no documento'});
 const v=view([...clients,old],client,{complete:true});assert.equal(v.confirmed.length,0);assert.equal(v.possible.length,1);assert.match(v.possible[0].match.reason,/nome diferente/);
});
test('registering payment then associating its old note brings the same sale and receipt to the customer without creating another payment',async()=>{
 const {orderReceiptAction}=await import('../Netlify/Funtions/lib/order-receipts.mjs');
 const s=dbFixture(),date=Date.UTC(2026,11,6,15),customer={nome:'Cliente da venda antiga',telefone:'5499999000011'};
 const orderPath='empresas/tenant/dados/sm2_orcamentos_guardados/registros/paid-old-order',notePath='promissoriasAssinaturaPrevia/paid-old-note';
 const source={cliente:customer.nome,telefone:'5511999990001',status:'confirmado',itens:[{tipoMedida:'m3',vendaFechadaM3:true,volumeFechado:1,volume:1,espessura:3,comprimento:6,valor:2500}]};
 const document={numeroPedido:'24680',snapshot:{cliente:{nome:customer.nome,telefone:source.telefone},total:250000},vencimento:'2026-12-30',parcelas:[{numero:1,centavos:250000,vencimento:'2026-12-30'}]};
 s.records.set('empresas/tenant/dados/sm2_clientes/registros/client1',customer);s.records.set(orderPath,source);s.records.set(notePath,{empresaId:'tenant',orderId:'paid-old-order',status:'signed',document});
 const paid=await orderReceiptAction(s.db,owner,{action:'order-paid',orderId:'paid-old-order',parcela:1,amountCents:250000,date:'2026-12-06',acknowledged:true},date,async()=>document);assert.equal(paid.paidCents,250000);
 const paidState=structuredClone([...s.records]),writes=s.writes.length;
 async function allRows(){const ctx=await read(s.db,owner,{action:'context',companyId:'tenant'});return (await Promise.all(ctx.sources.map(source=>read(s.db,owner,{action:'page',companyId:'tenant',source})))).flatMap(p=>p.rows);}
 const selected={id:'client1',...customer},rows=await allRows(),before=view(rows,selected,{today,complete:true});
 assert(before.possible.some(r=>r.source==='notes'));assert(before.possible.some(r=>r.source==='orders'&&r.id==='paid-old-order'));assert.equal(before.accounts.length,0);
 await link(s.db,owner,{companyId:'tenant',source:'notes',recordId:'paid-old-note',clientId:'client1',revision:0});
 const after=view(await allRows(),selected,{today,complete:true});
 assert.equal(after.summary.paidCents,250000);assert.equal(after.summary.receivableCents,0);assert.equal(after.summary.overdueCents,0);assert.equal(after.accounts.length,1);
 assert(after.confirmed.some(r=>r.source==='notes'));assert(after.confirmed.some(r=>r.source==='orders'&&r.id==='paid-old-order'));assert(after.confirmed.some(r=>r.source==='receipts'));
 assert(s.writes.slice(writes).every(path=>path.includes('/consultaClientesPreviaV938/')));
 for(const [path,value]of paidState)assert.deepEqual(s.records.get(path),value);
 await link(s.db,owner,{companyId:'tenant',source:'notes',recordId:'paid-old-note',clientId:'client1',revision:1,active:false});
 assert.equal(view(await allRows(),selected,{today,complete:true}).accounts.length,0);
});
test('old note associations reject another tenant, unverified owner and employees before any metadata write',async()=>{
 const s=dbFixture();s.records.set('promissoriasAssinaturaPrevia/foreign-note',{empresaId:'other',document:{snapshot:{cliente:{nome:'Cliente'},total:250000}}});
 const input={companyId:'tenant',source:'notes',recordId:'foreign-note',clientId:'client1',revision:0};
 await assert.rejects(link(s.db,owner,input));await assert.rejects(link(s.db,{...owner,emailVerified:false},input));await assert.rejects(link(s.db,{uid:'seller',emailVerified:true},input));assert.equal(s.writes.length,0);
});
test('CRM stays out of customer history, review counts, filters and contact search while keeping confirmed financial links',()=>{
 const bound=project('links','crm-link',{source:'crm',recordId:'crm-legacy',clientId:'a',active:true,revision:1});
 const crm=project('crm','crm-legacy',{contact:{name:client.nome,phone:client.telefone},document:{id:'paid-old'},interest:'Atendimento do funil',notes:'Observação exclusiva do funil'});
 const old=order('paid-old',{clienteIdV938:null});
 const paid=receipt('paid-old',{settlement:{mode:'cash',payments:[payment(10000)]}});
 const rows=[...clients,crm,bound,old,paid];
 const v=view(rows,client,{today,complete:true});assert.equal(v.confirmed.length,2);assert.equal(v.possible.length,0);assert.equal(v.summary.paidCents,10000);assert.equal(v.summary.receivableCents,0);assert.equal(v.accounts.length,1);
 const crmOnly=project('crm','crm-only',{contact:{name:'Contato exclusivo do funil',phone:'5511999991111'}});
 assert(!profiles([...clients,crmOnly]).some(c=>c.nome==='Contato exclusivo do funil'));
 const unbound=view([...clients,crmOnly,project('crm','same-name',{contact:{name:client.nome,phone:client.telefone}})],client,{complete:true});
 assert.equal(unbound.confirmed.length,0);assert.equal(unbound.possible.length,0);
});
test('CRM consultation projects only identity references and never returns funnel notes or actions',async()=>{
 const s=dbFixture(),source='empresas/tenant/crmPreviaV913/atendimento';
 const crm={companyId:'tenant',contact:{clientId:'client1',name:'Cliente'},document:{id:'old-order'},notes:'Notas privadas do atendimento',interest:'Produto procurado',nextAction:'Ligar amanhã',estimatedCents:50000};
 s.records.set(source,crm);
 const result=await read(s.db,owner,{companyId:'tenant',action:'page',source:'crm'});
 assert.equal(result.rows[0].contact.clientId,'client1');assert.deepEqual(result.rows[0].parents,['orders:old-order']);
 assert(!JSON.stringify(result).includes('Notas privadas'));assert(!JSON.stringify(result).includes('Produto procurado'));assert(!JSON.stringify(result).includes('Ligar amanhã'));
 assert.deepEqual(s.records.get(source),crm);assert.equal(s.writes.length,0);
});
test('customer consultation translates stored situation codes without changing their business meaning',async()=>{
 const {chStatusLabelV943:label,chDateLabelV943:date,chTimestampLabelV943:timestamp}=await import('../public/customer-history.mjs');
 assert.equal(label('deliveries','signed'),'Assinado');assert.equal(label('notes','signed'),'Assinada');
 assert.equal(label('finance','active'),'Ativo');assert.equal(label('finance','pending-review'),'Aguardando conferência');
 assert.equal(label('notes','pending'),'Aguardando assinatura');assert.equal(label('notes','revoked'),'Revogada');assert.equal(label('notes','cancelled'),'Cancelada');
 assert.equal(label('orders','pendente'),'Orçamento em preparação');assert.equal(label('orders','confirmado'),'Pedido confirmado');assert.equal(label('orders','entregue'),'Entregue');
 assert.equal(label('loads','aguardando_conferencia'),'Aguardando conferência');assert.equal(label('finance','future-internal-code'),'Situação a conferir');assert.equal(label('finance',''),'');
 assert.equal(date('2026-12-06'),'06/12/2026');assert.equal(date('2026-02-31'),'Data a conferir');assert.equal(date(''),'');assert.equal(timestamp(1e25),'Data a conferir');
});

test('confirmed legacy aliases collapse into existing customer only after every matching document is safely linked, and unlink restores review',()=>{
 const registered=project('clients','main',{nome:'Cadastro principal',telefone:'54999990000'}),one=order('one',{clienteIdV938:null,cliente:'Nome antigo',telefone:'55988880000'}),two=order('two',{clienteIdV938:null,cliente:'Nome antigo',telefone:'55988880000'}),base=[registered,one,two];
 const bind1=project('links','l1',{source:'orders',recordId:'one',clientId:'main',active:true,revision:1}),bind2=project('links','l2',{source:'orders',recordId:'two',clientId:'main',active:true,revision:1});assert.equal(profiles(base).filter(c=>c.virtual).length,1);assert.equal(profiles([...base,bind1]).filter(c=>c.virtual).length,1);
 const all=profiles([...base,bind1,bind2]);assert.equal(all.length,1);assert.equal(all[0].id,'main');assert.equal(search(all,'Nome antigo')[0].id,'main');assert.equal(search(all,'5598888')[0].id,'main');assert.equal(view([...base,bind1,bind2],all[0],{today,complete:true}).confirmed.filter(r=>r.source==='orders').length,2);
 assert.equal(profiles([...base,bind1,{...bind2,active:false}]).filter(c=>c.virtual).length,1);assert.equal(JSON.stringify(base).includes('historyAliasesV985'),false);
});
test('homonyms and competing confirmed links never collapse distinct legacy identities or confirm by name alone',()=>{
 const main=project('clients','main',{nome:'Principal'}),other=project('clients','other',{nome:'Outro'}),one=order('one',{clienteIdV938:null,cliente:'Nome antigo',telefone:''}),two=order('two',{clienteIdV938:null,cliente:'Nome antigo',telefone:''});const links=[project('links','l1',{source:'orders',recordId:'one',clientId:'main',active:true}),project('links','l2',{source:'orders',recordId:'two',clientId:'other',active:true})];assert(profiles([main,other,one,two,...links]).some(c=>c.virtual));
});
