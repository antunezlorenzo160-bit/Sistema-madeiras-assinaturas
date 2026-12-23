import test from 'node:test';import assert from 'node:assert/strict';
import {persistentDocumentV979,persistentLinkRefV979,sharedDocumentAvailableV979} from '../Netlify/Funtions/lib/persistent-document.mjs';
import {fakeCrmDb,fixtureCrmSeed} from './fixtures/crm-db.mjs';
const owner={uid:'owner',emailVerified:true},now=Date.UTC(2026,11,12);
const document={tipo:'resumo',destino:'transferencia',source:{ids:['movement1']},nome:'Transferência',itens:[{produto:'Garapeira',quantidade:'2',medidas:'5 × 10 × 2 m',volume:'0,0200 m³'}],totais:[{rotulo:'Volume',valor:'0,0200 m³'}]};
function setup(){const s=fakeCrmDb([...fixtureCrmSeed(),['empresas/tenant/dados/sm2_movimentos/registros/movement1',{madeira:'Garapeira',quantidade:2,volume:.02,espessura:5,largura:10,comprimento:2,tipo:'entrada',transferencia:true}]]),input={action:'reuse',companyId:'tenant',sourceKey:'transferencia:batch1',document},call=(patch={},id=owner,at=now)=>persistentDocumentV979(s.db,id,{...input,...patch},at);return {...s,input,call};}
test('reopening returns the same permanent token and preserves snapshot despite changed calculator rows',async()=>{
 const s=setup(),first=await s.call(),writes=s.writes.length,next=await s.call({document:{...document,itens:[{...document.itens[0],quantidade:'99'}]}});
 assert.equal(next.token,first.token);assert.equal(next.revision,1);assert.equal(s.writes.length,writes);const saved=s.records.get(persistentLinkRefV979(s.db,first.token).path);assert.equal(saved.expiresAt,null);assert.equal(saved.persistent,true);assert.equal(saved.document.itens[0].quantidade,'2 pç');
 assert.equal((await s.call({},owner,now+400*86400000)).token,first.token);
});
test('explicit update preserves address, increments revision, shows update date and retains original in history',async()=>{
 const s=setup(),first=await s.call();s.records.get('empresas/tenant/dados/sm2_movimentos/registros/movement1').quantidade=3;const updated=await s.call({action:'update',revision:1,document:{...document,itens:[{...document.itens[0],quantidade:'3'}]}},owner,now+1000);
 assert.equal(updated.token,first.token);assert.equal(updated.revision,2);assert.equal(updated.updatedAt,now+1000);
 const ref=persistentLinkRefV979(s.db,first.token);assert.equal(s.records.get(ref.path).document.itens[0].quantidade,'3 pç');assert.equal(s.records.get(ref.path+'/versoes/2').previous.document.itens[0].quantidade,'2 pç');
 const writes=s.writes.length;await assert.rejects(s.call({action:'update',revision:1}),/mudou/);assert.equal(s.writes.length,writes);
});
test('disable is durable, reuse does not reactivate, and only a new copy gets a new address',async()=>{
 const s=setup(),first=await s.call();const disabled=await s.call({action:'disable',revision:1});assert.equal(disabled.disabled,true);assert.equal(disabled.token,first.token);
 assert.equal((await s.call()).disabled,true);await assert.rejects(s.call({action:'update',revision:2}),/desativado/);
 const next=await s.call({sourceKey:'transferencia:batch2'});assert.notEqual(next.token,first.token);assert.equal(next.disabled,false);
});
test('concurrent initial requests and updates do not create duplicate tokens or overwrite a newer copy',async()=>{
 const s=setup(),a=await Promise.all([s.call(),s.call()]);assert.equal(a[0].token,a[1].token);
 const writes=s.writes.length,updates=await Promise.allSettled([s.call({action:'update',revision:1}),s.call({action:'update',revision:1})]);assert.equal(updates.filter(r=>r.status==='fulfilled').length,1);assert.equal(s.writes.length-writes,2);
});
test('failed transaction leaves no link/index; retry finds exactly one; company and permission changes reject',async()=>{
 const s=setup();s.db.failWrite=true;await assert.rejects(s.call(),/unavailable/);assert.equal(s.writes.length,0);s.db.failWrite=false;const created=await s.call();assert(created.token);
 const writes=s.writes.length;await assert.rejects(s.call({companyId:'other'}),/empresa/);await assert.rejects(s.call({}, {uid:'reader',emailVerified:true}),/permissão/);assert.equal(s.writes.length,writes);
 s.records.set('membros/owner',{empresaId:'tenant',ativo:false,papel:'admin'});await assert.rejects(s.call({action:'update',revision:1}),/empresa ativa/);
});
test('other users cannot update the first sender copy through the index; snapshot schema strips prices for transfers',async()=>{
 const s=setup(),first=await s.call();s.records.set('membros/second',{empresaId:'tenant',ativo:true,papel:'admin'});s.records.get('empresas/tenant').ownerUid='second';
 const own=await s.call({document:{...document,itens:[{...document.itens[0],valor:'R$ 999,00'}]}},{uid:'second',emailVerified:true});assert.notEqual(own.token,first.token);assert.equal(s.records.get(persistentLinkRefV979(s.db,own.token).path).document.itens[0].valor,'');
});

test('public access keeps new transfer links indefinitely, disables revoked copies and preserves legacy expiry',()=>{
 const permanent={persistent:true,expiresAt:null,disabled:false};assert.equal(sharedDocumentAvailableV979(permanent,now+900*86400000),true);assert.equal(sharedDocumentAvailableV979({...permanent,disabled:true},now),false);assert.equal(sharedDocumentAvailableV979({expiresAt:now+1},now),true);assert.equal(sharedDocumentAvailableV979({expiresAt:now-1},now),false);assert.equal(sharedDocumentAvailableV979(null),false);
});
