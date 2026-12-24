import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {publicRateLimit} from '../Netlify/Funtions/lib/public-rate-limit.mjs';
test('public quota is server-private and serialized in real Firestore transactions',{skip:!process.env.SM_FIRESTORE_TEST_DEPS},async t=>{
 assert.equal(process.env.FIRESTORE_EMULATOR_HOST,'127.0.0.1:8180');
 const require=createRequire(process.env.SM_FIRESTORE_TEST_DEPS+'/package.json'),{initializeTestEnvironment,assertFails}=require('@firebase/rules-unit-testing'),{doc,setDoc,getDocFromServer,getDocs,collection}=require('firebase/firestore'),{Firestore}=require('@google-cloud/firestore');
 const projectId='demo-public-rate-audit',env=await initializeTestEnvironment({projectId,firestore:{host:'127.0.0.1',port:8180,rules:readFileSync(new URL('../firestore.rules',import.meta.url),'utf8')}});t.after(()=>env.cleanup());await env.clearFirestore();const db=new Firestore({projectId});t.after(()=>db.terminate());
 const keys=['PUBLIC_RATE_LIMIT_ENABLED','PUBLIC_RATE_LIMIT_TRUST_NETLIFY_IP','PUBLIC_RATE_LIMIT_SECRET'],old=keys.map(k=>process.env[k]);process.env.PUBLIC_RATE_LIMIT_ENABLED='true';process.env.PUBLIC_RATE_LIMIT_TRUST_NETLIFY_IP='true';process.env.PUBLIC_RATE_LIMIT_SECRET='test-only-local-emulator-limit-key';t.after(()=>keys.forEach((k,i)=>old[i]===undefined?delete process.env[k]:process.env[k]=old[i]));
 const req=new Request('https://test.invalid',{headers:{'x-nf-client-connection-ip':'192.0.2.1'}}),opts={now:2000000000000,token:'known-document',action:'sign'};
 await t.test('two transactions competing for last slot grant exactly one and retry preserves the counter',async()=>{
  for(let n=0;n<9;n++)await publicRateLimit(req,'sign',()=>db,opts);
  const results=await Promise.allSettled([publicRateLimit(req,'sign',()=>db,opts),publicRateLimit(req,'sign',()=>db,opts)]);assert.equal(results.filter(x=>x.status==='fulfilled').length,1);assert.equal(results.find(x=>x.status==='rejected').reason.status,429);
  const rows=await db.collection('limitesPublicosV1032').get();assert.equal(rows.size,1);assert.equal(rows.docs[0].data().tokens,0);assert.equal(rows.docs[0].data().expiresAt.toMillis(),opts.now+172800000);
 });
 await t.test('anonymous and authenticated company owner cannot read/list/create or reset quota',async()=>{
  await db.doc('membros/owner').set({empresaId:'tenant',ativo:true,papel:'admin'});await db.doc('empresas/tenant').set({ownerUid:'owner'});const row=(await db.collection('limitesPublicosV1032').get()).docs[0];
  for(const client of [env.unauthenticatedContext().firestore(),env.authenticatedContext('owner',{auth_time:100}).firestore()]){await assertFails(getDocFromServer(doc(client,row.ref.path)));await assertFails(getDocs(collection(client,'limitesPublicosV1032')));await assertFails(setDoc(doc(client,row.ref.path),{tokens:999,at:0}));await assertFails(setDoc(doc(client,'limitesPublicosV1032/forged'),{tokens:999,at:0}));}
 });
});
