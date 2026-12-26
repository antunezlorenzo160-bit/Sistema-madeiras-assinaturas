import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {businessRateLimit} from '../Netlify/Funtions/lib/business-rate-limit.mjs';
import {authenticatedRateLimit} from '../Netlify/Funtions/lib/authenticated-rate-limit.mjs';
test('business buckets serialize and remain server-only under complete Firestore rules',{skip:!process.env.SM_FIRESTORE_TEST_DEPS},async t=>{
 assert.equal(process.env.FIRESTORE_EMULATOR_HOST,'127.0.0.1:8180');
 const require=createRequire(process.env.SM_FIRESTORE_TEST_DEPS+'/package.json'),{initializeTestEnvironment,assertFails}=require('@firebase/rules-unit-testing'),{doc,setDoc,getDocFromServer,getDocs,collection}=require('firebase/firestore'),{Firestore}=require('@google-cloud/firestore');
 const projectId='demo-business-rate-audit',env=await initializeTestEnvironment({projectId,firestore:{host:'127.0.0.1',port:8180,rules:readFileSync(new URL('../firestore.rules',import.meta.url),'utf8')}});t.after(()=>env.cleanup());await env.clearFirestore();const db=new Firestore({projectId});t.after(()=>db.terminate());
 const keys=['BUSINESS_RATE_LIMIT_ENABLED','BUSINESS_RATE_LIMIT_SECRET','AUTH_RATE_LIMIT_ENABLED','AUTH_RATE_LIMIT_SECRET'],old=keys.map(k=>process.env[k]);process.env.BUSINESS_RATE_LIMIT_ENABLED='true';process.env.BUSINESS_RATE_LIMIT_SECRET='synthetic-dedicated-business-quota-secret';process.env.AUTH_RATE_LIMIT_ENABLED='true';process.env.AUTH_RATE_LIMIT_SECRET='synthetic-independent-authenticated-secret';t.after(()=>keys.forEach((k,i)=>old[i]===undefined?delete process.env[k]:process.env[k]=old[i]));
 const identity={uid:'owner',db},req={method:'POST',url:'https://test.invalid/'},opts={now:2000000000000};
 await t.test('last save slot admits one concurrent writer; cancellation, other actor and A.1 remain independent',async()=>{
  await businessRateLimit(identity,'company-finance',req,{action:'save'},opts);
  const row=(await db.collection('limitesAutenticadosV1034').get()).docs[0];await row.ref.update({tokens:1});
  const result=await Promise.allSettled([businessRateLimit(identity,'company-finance',req,{action:'save'},opts),businessRateLimit(identity,'company-finance',req,{action:'save'},opts)]);
  assert.equal(result.filter(r=>r.status==='fulfilled').length,1);assert.equal(result.find(r=>r.status==='rejected').reason.status,429);assert.equal((await row.ref.get()).data().tokens,0);
  await businessRateLimit(identity,'company-finance',req,{action:'cancel'},opts);await businessRateLimit({...identity,uid:'other'},'company-finance',req,{action:'save'},opts);await authenticatedRateLimit(identity,'bootstrap',opts);
  assert.equal((await db.collection('limitesAutenticadosV1034').get()).size,4);
 });
 await t.test('anonymous and authenticated owner cannot read, list, reset or forge private quotas',async()=>{
  await db.doc('membros/owner').set({ativo:true,empresaId:'tenant',papel:'admin'});await db.doc('empresas/tenant').set({ownerUid:'owner'});const row=(await db.collection('limitesAutenticadosV1034').get()).docs[0];
  for(const client of [env.unauthenticatedContext().firestore(),env.authenticatedContext('owner',{auth_time:100}).firestore()]){await assertFails(getDocFromServer(doc(client,row.ref.path)));await assertFails(getDocs(collection(client,'limitesAutenticadosV1034')));await assertFails(setDoc(doc(client,row.ref.path),{tokens:999,at:0}));await assertFails(setDoc(doc(client,'limitesAutenticadosV1034/forged'),{tokens:999,at:0}));}
 });
});
