import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {customerHistoryDb} from './fixtures/customer-history-db.mjs';
import {customerHistoryWatchFixture} from './fixtures/customer-history-watch.mjs';
import {readCustomerHistoryV938,customerHistoryContextV938} from '../Netlify/Funtions/lib/customer-history.mjs';
import {signHistoryCheckpointV941,readHistoryCheckpointV941,historyListenRequestV941,listenHistoryDeltaV941,decodeHistoryFirestoreValueV941} from '../Netlify/Funtions/lib/customer-history-sync.mjs';
import {chMergeDeltaV941,chCacheKeyV941,chCacheValidV941,createChCacheStorageV941} from '../public/customer-history-cache.mjs';
const owner={uid:'owner',emailVerified:true},secret='synthetic-sync-secret';
async function setup(source='clients'){
 const s=customerHistoryDb(),watch=customerHistoryWatchFixture(s),options={secret,streamFactory:watch.streamFactory};
 const ctx=await customerHistoryContextV938(s.db,owner,'tenant');
 const request=input=>readCustomerHistoryV938(s.db,owner,{companyId:'tenant',source,...input},options);
 const page=await request({action:'page'}),delta=await request({action:'delta',checkpoint:page.baselineCheckpoint,knownCount:page.seenIds.length});
 const baseline=chMergeDeltaV941(source,{rows:page.rows,seenIds:page.seenIds},delta);
 return {...s,watch,ctx,request,baseline,options,source};
}
test('unchanged cache resumes native watch without querying all documents again',async()=>{
 const s=await setup(),count=s.queryReads.length;
 const delta=await s.request({action:'delta',checkpoint:s.baseline.state.checkpoint,knownCount:s.baseline.state.seenIds.length});
 assert.equal(delta.rows.length,0);assert.equal(delta.removedIds.length,0);assert.equal(s.queryReads.length,count);assert(delta.checkpoint);
 assert(s.watch.requests.at(-1).addTarget.resumeToken);assert.equal(s.watch.requests.at(-1).addTarget.expectedCount.value,1);
 assert.equal(s.writes.length,0);
});
test('native additions, edits without date fields and physical deletions replace only changed cached records',async()=>{
 const s=await setup(),path='empresas/tenant/dados/sm2_clientes/registros/';
 s.watch.put(path+'new',{nome:'Cliente novo',telefone:'11988887777'});
 s.watch.put(path+'client1',{nome:'Cliente corrigido',telefone:'49999991234'});
 let delta=await s.request({action:'delta',checkpoint:s.baseline.state.checkpoint,knownCount:1});
 let cached=chMergeDeltaV941('clients',{rows:s.baseline.rows,seenIds:s.baseline.state.seenIds},delta);
 assert.deepEqual(cached.rows.map(r=>r.client.nome).sort(),['Cliente corrigido','Cliente novo']);assert.equal(cached.state.seenIds.length,2);
 s.watch.remove(path+'client1');
 delta=await s.request({action:'delta',checkpoint:cached.state.checkpoint,knownCount:2});
 cached=chMergeDeltaV941('clients',{rows:cached.rows,seenIds:cached.state.seenIds},delta);
 assert.equal(cached.rows.length,1);assert.equal(cached.rows[0].id,'new');assert.deepEqual(delta.removedIds,['client1']);
 assert.equal(s.queryReads.length,1);assert.equal(s.writes.length,0);
});
test('a change committed during the first paged scan is caught by the bootstrap read-time checkpoint',async()=>{
 const s=customerHistoryDb(),watch=customerHistoryWatchFixture(s),options={secret,streamFactory:watch.streamFactory},base='empresas/tenant/dados/sm2_clientes/registros/';
 for(let n=0;n<110;n++)s.records.set(base+'z'+String(n).padStart(3,'0'),{nome:'Cliente '+n});
 const request=input=>readCustomerHistoryV938(s.db,owner,{companyId:'tenant',source:'clients',...input},options);
 const first=await request({action:'page'});assert(first.nextCursor);
 watch.put(base+'aaa-new',{nome:'Novo antes do cursor'});
 watch.remove(base+first.rows[0].id);
 const rest=await request({action:'page',cursor:first.nextCursor});
 const before={rows:[...first.rows,...rest.rows],seenIds:[...first.seenIds,...rest.seenIds]};
 const delta=await request({action:'delta',checkpoint:first.baselineCheckpoint,knownCount:before.seenIds.length}),next=chMergeDeltaV941('clients',before,delta);
 assert(next.rows.some(r=>r.id==='aaa-new'));assert(!next.rows.some(r=>r.id===first.rows[0].id));assert.equal(next.rows.length,111);
});
test('promissory query remains scoped to this company and removal from that company removes the cached document',async()=>{
 const s=await setup('notes'),path='promissoriasAssinaturaPrevia/';
 s.watch.put(path+'ours',{empresaId:'tenant',orderId:'x',document:{snapshot:{cliente:{nome:'Cliente'},total:250000}}});
 s.watch.put(path+'foreign',{empresaId:'other',document:{snapshot:{cliente:{nome:'Privado'},total:990000}}});
 let delta=await s.request({action:'delta',checkpoint:s.baseline.state.checkpoint,knownCount:0});
 assert.equal(delta.rows.length,1);assert(!JSON.stringify(delta).includes('Privado'));assert.equal(s.watch.requests.at(-1).addTarget.query.structuredQuery.where.fieldFilter.value.stringValue,'tenant');
 const next=chMergeDeltaV941('notes',{rows:[],seenIds:[]},delta);
 s.watch.put(path+'ours',{empresaId:'other',document:{snapshot:{cliente:{nome:'Agora outra empresa'},total:250000}}});
 delta=await s.request({action:'delta',checkpoint:next.state.checkpoint,knownCount:1});
 assert.equal(chMergeDeltaV941('notes',{rows:next.rows,seenIds:next.state.seenIds},delta).rows.length,0);
});
test('native RESET and too many changes require rebuilding only that source; interrupted streams never issue a checkpoint',async()=>{
 const s=await setup(),input={action:'delta',checkpoint:s.baseline.state.checkpoint,knownCount:1};
 s.watch.resetOnce();assert.equal((await s.request(input)).resetRequired,true);
 s.watch.interruptOnce();await assert.rejects(s.request(input),/antes da confirmação/);
 s.watch.failOnce();await assert.rejects(s.request(input),/preservados/);
 s.watch.put('empresas/tenant/dados/sm2_clientes/registros/new',{nome:'Novo'});
 const result=await listenHistoryDeltaV941({path:'empresas/tenant/dados/sm2_clientes/registros',company:'tenant',checkpoint:readHistoryCheckpointV941(s.ctx,'clients',input.checkpoint,secret),knownCount:1,streamFactory:s.watch.streamFactory,maxChanges:0});
 assert.equal(result.resetRequired,true);assert.equal(result.reason,'many-changes');
});
test('signed checkpoints reject tampering, wrong source, another company/user/permission and expire safely',async()=>{
 const s=await setup(),token=s.baseline.state.checkpoint;
 assert.equal(readHistoryCheckpointV941(s.ctx,'clients',token,secret).kind,'resume');
 await assert.rejects(s.request({action:'delta',checkpoint:token+'tampered',knownCount:1}),/inválido/);
 assert.throws(()=>readHistoryCheckpointV941({...s.ctx,uid:'another'},'clients',token,secret),/outra sessão/);
 assert.throws(()=>readHistoryCheckpointV941({...s.ctx,companyId:'other'},'clients',token,secret),/outra sessão/);
 assert.throws(()=>readHistoryCheckpointV941({...s.ctx,fingerprint:'changed'},'clients',token,secret),/outra sessão/);
 assert.throws(()=>readHistoryCheckpointV941(s.ctx,'notes',token,secret),/outra sessão/);
 const old=signHistoryCheckpointV941(s.ctx,'clients',{kind:'resume',resumeToken:'YQ=='},secret,Date.now()-8*86400000);
 assert.equal((await s.request({action:'delta',checkpoint:old,knownCount:1})).resetRequired,true);
});
test('permissions are rechecked after the delta and financial payloads never include private cost or note signatures',async()=>{
 const s=await setup('finance'),path='empresas/tenant/financeiroPreviaRegistros/sale';
 s.watch.put(path,{type:'sale',status:'active',partner:'Cliente',amountCents:250000,costCents:100000,privateNote:'Não expor'});
 let delta=await s.request({action:'delta',checkpoint:s.baseline.state.checkpoint,knownCount:0});
 assert.equal(delta.rows.length,1);assert(!JSON.stringify(delta).includes('costCents'));assert(!JSON.stringify(delta).includes('Não expor'));
 const wrapped=async()=>{const stream=await s.watch.streamFactory();stream.prependListener('data',m=>{if(m.targetChange?.targetChangeType==='CURRENT')s.records.set('membros/owner',{ativo:false,empresaId:'tenant'});});return stream;};
 await assert.rejects(readCustomerHistoryV938(s.db,owner,{companyId:'tenant',source:'finance',action:'delta',checkpoint:delta.checkpoint,knownCount:1},{secret,streamFactory:wrapped}));
 assert.equal(s.writes.length,0);
});
test('cache merge is atomic, validates server counts and removes old raw load rows rather than whole loads',()=>{
 const old={rows:[{source:'loads',id:'line1',key:'loadRows:line1'},{source:'loads',id:'line2',key:'loadRows:line2'}],seenIds:['line1','line2']},snapshot=structuredClone(old);
 const delta={rows:[{source:'loads',id:'line2',key:'loadRows:line2',amountCents:500}],seenUpserts:['line2'],seenRemoved:['line1'],removedIds:['line1'],expectedCount:1,checkpoint:'new'};
 const result=chMergeDeltaV941('loads',old,delta);assert.equal(result.rows.length,1);assert.equal(result.rows[0].id,'line2');assert.deepEqual(old,snapshot);
 assert.throws(()=>chMergeDeltaV941('loads',old,{...delta,expectedCount:99}),e=>e.resetRequired);
 assert.throws(()=>chMergeDeltaV941('loads',old,{...delta,rows:[{source:'notes',id:'line2'}]}),e=>e.resetRequired);
 assert.deepEqual(old,snapshot);
});
test('cache is partitioned by company, user and permissions; incomplete or mixed snapshots are rejected',()=>{
 const session={companyId:'tenant',uid:'owner'},context={fingerprint:'owner-financial',sources:['clients']},snapshot={version:941,...session,fingerprint:context.fingerprint,syncedAt:1,rows:[{source:'clients',id:'one'}],states:{clients:{complete:true,checkpoint:'token',seenIds:['one']}}};
 assert(chCacheValidV941(snapshot,session,context));assert(!chCacheValidV941(snapshot,{...session,uid:'employee'},context));assert(!chCacheValidV941(snapshot,{...session,companyId:'other'},context));assert(!chCacheValidV941(snapshot,session,{...context,fingerprint:'reader'}));
 assert.notEqual(chCacheKeyV941(session,context),chCacheKeyV941({...session,uid:'employee'},context));
 assert(!chCacheValidV941({...snapshot,rows:[{source:'finance',id:'one'}]},session,context));
 assert(!chCacheValidV941({...snapshot,states:{clients:{complete:false,seenIds:['one'],checkpoint:'x'}}},session,context));
});
test('storage failure is explicit and Firestore decoding handles zero, false and nested values',async()=>{
 await assert.rejects(createChCacheStorageV941(undefined).get('key'),/não permite/);
 assert.equal(decodeHistoryFirestoreValueV941({booleanValue:false}),false);assert.equal(decodeHistoryFirestoreValueV941({integerValue:'0'}),0);
 assert.deepEqual(decodeHistoryFirestoreValueV941({mapValue:{fields:{a:{arrayValue:{values:[{stringValue:'x'},{nullValue:0}]}}}}}),{a:['x',null]});
});
test('foreign document paths, timeout and server filter mismatch cannot advance a cached snapshot',async()=>{
 const factory=async()=>{const stream=new EventEmitter();stream.cancel=()=>{};stream.destroy=()=>{};stream.write=()=>queueMicrotask(()=>stream.emit('data',{documentChange:{document:{name:'projects/other/databases/(default)/documents/private/secret',fields:{}},targetIds:[1]}}));return stream;};
 await assert.rejects(listenHistoryDeltaV941({path:'empresas/tenant/dados/sm2_clientes/registros',company:'tenant',checkpoint:{kind:'read',readTime:{seconds:'1',nanos:0}},knownCount:0,streamFactory:factory}),/fora da consulta/);
 const silent=async()=>{const stream=new EventEmitter();stream.write=()=>{};stream.cancel=stream.destroy=()=>{};return stream;};
 await assert.rejects(listenHistoryDeltaV941({path:'a/b/c',company:'tenant',checkpoint:{kind:'read',readTime:{seconds:'1',nanos:0}},knownCount:0,streamFactory:silent,timeoutMs:5}),/demorou/);
 const request=historyListenRequestV941('empresas/tenant/dados/sm2_clientes/registros','tenant',{kind:'read',readTime:{seconds:'1',nanos:0}},0);
 assert.equal(request.addTarget.query.parent,'projects/estoque-madeiras-cc4d7/databases/(default)/documents/empresas/tenant/dados/sm2_clientes');assert(!request.addTarget.query.structuredQuery.select);
});
test('IndexedDB adapter commits a complete snapshot atomically and reports quota errors without replacing it',async()=>{
 const records=new Map();let opens=0,fail=false,db;
 const factory={open(){
  opens++;const request={};queueMicrotask(()=>{
   db={objectStoreNames:{contains:()=>true},close(){},transaction(){
    const tx={},store={};tx.objectStore=()=>store;
    const operation=(mode,key,value)=>{const r={};queueMicrotask(()=>{
     if(fail&&mode==='put'){tx.error=Error('QuotaExceededError');tx.onerror?.();return;}
     if(mode==='put')records.set(key,structuredClone(value));if(mode==='delete')records.delete(key);
     r.result=mode==='get'?structuredClone(records.get(key)):key;r.onsuccess?.();tx.oncomplete?.();
    });return r;};
    store.get=k=>operation('get',k);store.put=(v,k)=>operation('put',k,v);store.delete=k=>operation('delete',k);return tx;
   }};request.result=db;request.onsuccess?.();
  });return request;
 }};
 const cache=createChCacheStorageV941(factory),first={rows:[{id:'one'}],states:{source:{checkpoint:'one'}}};
 await cache.set('account',first);first.rows[0].id='mutated';assert.deepEqual(await cache.get('account'),{rows:[{id:'one'}],states:{source:{checkpoint:'one'}}});assert.equal(opens,1);
 fail=true;await assert.rejects(cache.set('account',{rows:[],states:{}}),/Quota/);fail=false;assert.equal((await cache.get('account')).rows[0].id,'one');
 await cache.delete('account');assert.equal(await cache.get('account'),undefined);
 db.onversionchange();await cache.get('account');assert.equal(opens,2);
});
test('incremental CRM updates expose only the identity mask, matching initial reads exactly',async()=>{
 const s=await setup('crm');
 s.watch.put('empresas/tenant/crmPreviaV913/one',{companyId:'tenant',contact:{clientId:'client1',name:'Cliente'},document:{id:'order',status:'confirmado',totalCents:50000},interest:'Interesse privado',notes:'Observações do funil',estimatedCents:50000,nextAction:'Ligação privada',updatedAt:999});
 const delta=await s.request({action:'delta',checkpoint:s.baseline.state.checkpoint,knownCount:0});
 const page=await s.request({action:'page'});assert.deepEqual(delta.rows,page.rows);
 assert(!JSON.stringify(delta).includes('Interesse privado'));assert(!JSON.stringify(delta).includes('Observações do funil'));assert(!JSON.stringify(delta).includes('Ligação privada'));
 assert.equal(delta.rows[0].contact.clientId,'client1');assert.deepEqual(delta.rows[0].parents,['orders:order']);
});
test('native SDK constructor resolves the real non-enumerable CommonJS v1 getter under Node ESM',async()=>{
 const {mkdtemp,writeFile,rm}=await import('node:fs/promises'),{tmpdir}=await import('node:os'),{join}=await import('node:path'),{pathToFileURL}=await import('node:url');
 const {historyFirestoreClientV942}=await import('../Netlify/Funtions/lib/customer-history-sync.mjs');
 const directory=await mkdtemp(join(tmpdir(),'history-sdk-'));
 try{
  const file=join(directory,'firestore.cjs');
  await writeFile(join(directory,'v1.cjs'),"class FirestoreClient{constructor(options){this.options=options;}};module.exports=Object.assign(FirestoreClient,{FirestoreClient});");
  await writeFile(file,"class Firestore{};module.exports=Firestore;Object.defineProperty(module.exports,'v1',{get:()=>require('./v1.cjs')});");
  const sdk=await import(pathToFileURL(file).href);
  assert.equal(sdk.v1,undefined,'Node ESM does not expose the SDK lazy getter as a named export');
  const Client=historyFirestoreClientV942(sdk),client=new Client({projectId:'synthetic'});
  assert.equal(client.options.projectId,'synthetic');assert.equal(Client,sdk.default.v1.FirestoreClient);
  assert.equal(historyFirestoreClientV942({v1:{FirestoreClient:Client}}),Client,'bundled named namespace remains supported');
  assert.throws(()=>historyFirestoreClientV942({}),/iniciar a atualização/);
 }finally{await rm(directory,{recursive:true,force:true});}
});
