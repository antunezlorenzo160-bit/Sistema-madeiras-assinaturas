import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createRequire} from 'node:module';
import {controlSessions} from '../Netlify/Funtions/lib/session-control.mjs';
import {randomUUID} from 'node:crypto';
test('session epoch is enforced by full Firestore rules and real Web SDK',{skip:!process.env.SM_FIRESTORE_TEST_DEPS},async t=>{
 assert.equal(process.env.FIRESTORE_EMULATOR_HOST,'127.0.0.1:8180');
 const require=createRequire(process.env.SM_FIRESTORE_TEST_DEPS+'/package.json'),{initializeTestEnvironment,assertFails,assertSucceeds}=require('@firebase/rules-unit-testing'),{doc,setDoc,getDocFromServer,deleteDoc,writeBatch,disableNetwork,enableNetwork}=require('firebase/firestore');
 const env=await initializeTestEnvironment({projectId:'demo-session-audit',firestore:{host:'127.0.0.1',port:8180,rules:readFileSync(new URL('../firestore.rules',import.meta.url),'utf8')}});t.after(()=>env.cleanup());await env.clearFirestore();
 const stock='empresas/tenant/dados/sm2_estoque1/registros/',marker='segurancaSessoes/owner';
 await env.withSecurityRulesDisabled(async c=>{const db=c.firestore(),batch=writeBatch(db);for(const [path,data]of [['membros/owner',{ativo:true,empresaId:'tenant',papel:'admin'}],['empresas/tenant',{ownerUid:'owner'}],['membros/foreign',{ativo:true,empresaId:'other',papel:'admin'}],['empresas/other',{ownerUid:'foreign'}]])batch.set(doc(db,path),data);for(let i=0;i<102;i++)batch.set(doc(db,stock+i),{quantidade:1});await batch.commit();});
 const client=time=>env.authenticatedContext('owner',{auth_time:time}).firestore(),old=client(200),fresh=client(201);
 const state=async value=>env.withSecurityRulesDisabled(c=>setDoc(doc(c.firestore(),marker),value));
 await t.test('absent marker preserves baseline access; no login is required retroactively without revocation',async()=>{await assertSucceeds(getDocFromServer(doc(old,stock+'0')));await assertSucceeds(setDoc(doc(old,stock+'0'),{quantidade:1}));});
 await t.test('owner cannot create, read, delete or lower its own security marker or operation ledger',async()=>{await assertFails(setDoc(doc(old,marker),{revokedAfterAuthTimeS:0,disabled:false}));await assertFails(getDocFromServer(doc(old,marker)));await assertFails(deleteDoc(doc(old,marker)));await assertFails(setDoc(doc(old,marker+'/operacoes/forged'),{status:'complete'}));});
 await t.test('old session cannot read protected data, own membership or write even with active membership',async()=>{await state({revokedAfterAuthTimeS:200,disabled:false});await assertFails(getDocFromServer(doc(old,stock+'0')));await assertFails(getDocFromServer(doc(old,'membros/owner')));await assertFails(setDoc(doc(old,stock+'0'),{quantidade:99}));});
 await t.test('same second remains blocked; a newer auth_time restores only existing tenant permissions',async()=>{await assertFails(setDoc(doc(client(200),stock+'0'),{quantidade:99}));await assertSucceeds(getDocFromServer(doc(fresh,stock+'0')));await assertSucceeds(setDoc(doc(fresh,stock+'0'),{quantidade:1}));await assertFails(setDoc(doc(fresh,'empresas/other/dados/sm2_estoque1/registros/0'),{quantidade:1}));});
 await t.test('invalid auth_time and malformed marker fail closed',async()=>{await assertFails(getDocFromServer(doc(client('invalid'),stock+'0')));for(const value of [{revokedAfterAuthTimeS:'200',disabled:false},{revokedAfterAuthTimeS:-1,disabled:false},{revokedAfterAuthTimeS:200,disabled:'false'}]){await state(value);await assertFails(getDocFromServer(doc(fresh,stock+'0')));}});
 await t.test('disabled mirror blocks even fresh login; reactivation keeps old cutoff',async()=>{await state({revokedAfterAuthTimeS:200,disabled:true});await assertFails(getDocFromServer(doc(fresh,stock+'0')));await state({revokedAfterAuthTimeS:200,disabled:false});await assertSucceeds(getDocFromServer(doc(fresh,stock+'0')));await assertFails(getDocFromServer(doc(old,stock+'0')));});
 await t.test('100-document valid batch fits rule access limits; old session batch is wholly rejected',async()=>{const valid=writeBatch(fresh),invalid=writeBatch(old);for(let i=1;i<=100;i++){valid.set(doc(fresh,stock+i),{quantidade:2});invalid.set(doc(old,stock+i),{quantidade:999});}await assertSucceeds(valid.commit());await assertFails(invalid.commit());assert.equal((await getDocFromServer(doc(fresh,stock+'100'))).data().quantidade,2);});
 await t.test('SDK write queued offline before revocation is rejected on reconnection and remains unapplied remotely',async()=>{
  const before=env.authenticatedContext('owner',{auth_time:300}).firestore();await disableNetwork(before);const pending=setDoc(doc(before,stock+'101'),{quantidade:777});const rejected=assertFails(pending);await state({revokedAfterAuthTimeS:300,disabled:false});await enableNetwork(before);await rejected;
  const after=client(301);assert.equal((await getDocFromServer(doc(after,stock+'101'))).data().quantidade,1);
 });
 await t.test('coordinated helper uses real Firestore transaction and its marker blocks direct worker SDK without a second Auth revoke',async()=>{
  const {Firestore}=require('@google-cloud/firestore'),admin=new Firestore({projectId:'demo-session-audit'});t.after(()=>admin.terminate());
  await admin.doc('membros/worker').set({ativo:true,empresaId:'tenant',papel:'employee',permissionsVersion:2,permissoes:{stock:{read:true,write:true}}});
  const now=Date.now();let validAfter=0,revokes=0;const auth={getUser:async uid=>({uid,disabled:false,tokensValidAfterTime:new Date(validAfter).toISOString()}),revokeRefreshTokens:async()=>{revokes++;validAfter=now;}};
  const input={action:'sessions.revoke',uid:'worker',operationId:randomUUID()},identity={uid:'owner',emailVerified:true,authTime:400},options={enabled:true,auth,now,verifyRules:async()=>{}};
  const result=await controlSessions(admin,identity,input,options);assert.equal(result.status,'complete');assert.equal(revokes,1);
  const stale=env.authenticatedContext('worker',{auth_time:100}).firestore(),newLogin=env.authenticatedContext('worker',{auth_time:result.cutoff+1}).firestore();
  await assertFails(setDoc(doc(stale,stock+'0'),{quantidade:500}));await assertSucceeds(setDoc(doc(newLogin,stock+'0'),{quantidade:1}));assert.equal((await controlSessions(admin,identity,input,options)).status,'complete');assert.equal(revokes,1);
 });
});
