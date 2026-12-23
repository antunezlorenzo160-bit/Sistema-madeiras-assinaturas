import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createRequire} from 'node:module';
import {reconcileOfflinePiecesV1024} from '../Netlify/Funtions/lib/offline-stock-reconciliation.mjs';
import {fixture,owner,now,stockRoot,loadRoot,moveRoot} from './helpers/offline-stock-reconciliation-fixture.mjs';
import {setup as setupQueue} from './helpers/offline-stock-queue-fixture.mjs';
const enabled=Boolean(process.env.SM_FIRESTORE_TEST_DEPS);
test('reconciled stock and load are protected from stale client writes in the real rules emulator',{skip:!enabled},async t=>{
 assert.equal(process.env.FIRESTORE_EMULATOR_HOST,'127.0.0.1:8180','only the local emulator is allowed');
 const require=createRequire(process.env.SM_FIRESTORE_TEST_DEPS+'/package.json');
 const {initializeTestEnvironment,assertFails,assertSucceeds}=require('@firebase/rules-unit-testing'),{doc,setDoc,updateDoc,deleteDoc,getDoc,collection,onSnapshot,getDocFromServer}=require('firebase/firestore');
 const env=await initializeTestEnvironment({projectId:'demo-stock-audit',firestore:{host:'127.0.0.1',port:8180,rules:readFileSync(new URL('../firestore.rules',import.meta.url),'utf8')}});t.after(()=>env.cleanup());await env.clearFirestore();
 const protectedStock={id:'protected',madeiraId:'wood',quantidade:4,volume:.072,stockReconciliationProtectedV1025:true};
 const protectedLoad={id:'protected',grupoCargaId:'load',cargaStatus:'concluido',cargaBaixadaEm:123,stockReconciliationProtectedV1025:true,offlineReconciliationIdV1024:'op',madeiraId:'wood',quantidade:6,volume:.108};
 await env.withSecurityRulesDisabled(async context=>{const db=context.firestore();for(const [path,row]of [['membros/owner',{ativo:true,empresaId:'tenant',papel:'admin'}],['empresas/tenant',{ownerUid:'owner'}],[stockRoot+'/protected',protectedStock],[stockRoot+'/normal',{id:'normal',quantidade:10,volume:.18}],[loadRoot+'/protected',protectedLoad]])await setDoc(doc(db,path),row);});
 const client=env.authenticatedContext('owner',{email_verified:true}).firestore();
 await t.test('protected stock rejects full overwrite, partial update, deletion and forged protected create',async()=>{
  await assertSucceeds(getDoc(doc(client,stockRoot+'/protected')));
  await assertFails(setDoc(doc(client,stockRoot+'/protected'),{id:'protected',quantidade:10,volume:.18}));
  await assertFails(updateDoc(doc(client,stockRoot+'/protected'),{quantidade:10}));
  await assertFails(deleteDoc(doc(client,stockRoot+'/protected')));
  await assertFails(setDoc(doc(client,stockRoot+'/forged'),protectedStock));
 });
 await t.test('normal stock retains existing owner create/update/delete permissions',async()=>{
  await assertSucceeds(updateDoc(doc(client,stockRoot+'/normal'),{quantidade:9}));await assertSucceeds(setDoc(doc(client,stockRoot+'/new'),{quantidade:1}));await assertSucceeds(deleteDoc(doc(client,stockRoot+'/new')));
 });
 await t.test('protected load preserves completion and physical data while permitting transport updates',async()=>{
  await assertFails(setDoc(doc(client,loadRoot+'/protected'),{id:'protected',cargaStatus:'aguardando_conferencia'}));
  await assertFails(updateDoc(doc(client,loadRoot+'/protected'),{cargaStatus:'montagem'}));
  await assertFails(updateDoc(doc(client,loadRoot+'/protected'),{quantidade:12}));
  await assertFails(deleteDoc(doc(client,loadRoot+'/protected')));
  await assertSucceeds(updateDoc(doc(client,loadRoot+'/protected'),{dadosTransporteCargaV414:{placa:'TESTE'}}));
 });
 await t.test('cross-company reads/writes and client operation-ledger tampering are denied',async()=>{
  const other=env.authenticatedContext('other').firestore();await assertFails(getDoc(doc(other,stockRoot+'/protected')));await assertFails(updateDoc(doc(other,stockRoot+'/normal'),{quantidade:0}));
  await assertFails(setDoc(doc(client,'empresas/tenant/reconciliacoesEstoque/forged'),{digest:'fake'}));await assertFails(getDoc(doc(client,'empresas/tenant/controleEstoque/offline-reconciliation')));
 });
 const {Firestore}=require('@google-cloud/firestore'),db=new Firestore({projectId:'demo-stock-audit'});t.after(()=>db.terminate());
 async function seed(s){await env.clearFirestore();for(const [path,row]of s.records)await db.doc(path).set(row);}
 await t.test('10/12 commits the real stock, adjustment, withdrawal and load together; stale resend is denied',async()=>{
  const s=fixture();await seed(s);const result=await reconcileOfflinePiecesV1024(db,owner,s.commands[0],now);assert.equal(result.adjustedPieces,2);
  const row=(await db.doc(stockRoot+'/entry').get()).data();assert.equal(row.quantidade,0);assert.equal(row.stockReconciliationProtectedV1025,true);
  const movements=await db.collection(moveRoot).get();assert.equal(movements.size,2);assert.equal((await db.doc(loadRoot+'/line-0').get()).data().cargaStatus,'concluido');
  assert.equal((await reconcileOfflinePiecesV1024(db,owner,s.commands[0],now)).alreadyApplied,true);assert.equal((await db.collection(moveRoot).get()).size,2);
  await assertFails(setDoc(doc(client,stockRoot+'/entry'),s.stock));
 });
 await t.test('two real concurrent transactions reconcile 6 + 6 against 10 with only two adjusted pieces',async()=>{
  const s=fixture([6,6]);await seed(s);const results=await Promise.all(s.commands.map(command=>reconcileOfflinePiecesV1024(db,owner,command,now)));assert.equal(results.reduce((sum,result)=>sum+result.adjustedPieces,0),2);
  assert.equal((await db.doc(stockRoot+'/entry').get()).data().quantidade,0);const rows=(await db.collection(moveRoot).get()).docs.map(doc=>doc.data());assert.equal(rows.filter(row=>row.tipo==='saida').reduce((sum,row)=>sum+row.quantidade,0),12);assert.equal(rows.filter(row=>row.tipo==='ajuste').reduce((sum,row)=>sum+row.quantidade,0),2);
 });
 await t.test('client queue reads real server snapshots and saves the local zero balance before acknowledgement',async()=>{
  const s=fixture();await seed(s);const queue=setupQueue({backend:s});queue.c.db=client;queue.c.setTimeout=setTimeout;
  queue.c.doc=(database,name,id)=>doc(database,`empresas/tenant/dados/${name}/registros/${id}`);
  queue.c.getDocFromServer=getDocFromServer;
  queue.c.financeRequestV722=async input=>{const result=await reconcileOfflinePiecesV1024(db,owner,input,now);return {...result,empresaId:result.companyId};};
  const stop=[];
  try{
   await Promise.all([
    new Promise((resolve,reject)=>{stop.push(onSnapshot(collection(client,stockRoot),{includeMetadataChanges:true},snapshot=>{queue.c.estoque1Lancamentos=snapshot.docs.map(doc=>({...doc.data(),id:doc.id})).filter(row=>!(row.stockReconciliationProtectedV1025&&row.quantidade===0&&row.volume===0));if(!snapshot.metadata.fromCache)resolve();},reject));}),
    new Promise((resolve,reject)=>{stop.push(onSnapshot(collection(client,loadRoot),{includeMetadataChanges:true},snapshot=>{queue.c.carregamentos=snapshot.docs.map(doc=>({...doc.data(),id:doc.id}));if(!snapshot.metadata.fromCache)resolve();},reject));})
   ]);
   await queue.queueLoad();assert.equal(queue.queue.length,1);queue.online(true);await queue.sync();assert.equal(queue.queue.length,0);
   assert.equal(queue.c.estoque1Lancamentos.length,0);assert.deepEqual(JSON.parse(queue.calls.cache.get('estoque1_lancamentos_v1')),[]);assert.equal(JSON.parse(queue.calls.cache.get('carregamentos_lancamentos_v1'))[0].cargaStatus,'concluido');assert.equal((await db.doc(stockRoot+'/entry').get()).data().quantidade,0);
  }finally{for(const unsubscribe of stop)unsubscribe();}
 });

});
