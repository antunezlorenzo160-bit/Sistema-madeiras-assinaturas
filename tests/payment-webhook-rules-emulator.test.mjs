import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {runPaymentWebhook,paymentWebhookRateLimit} from '../Netlify/Funtions/lib/payment-webhook.mjs';
import {paymentFixture,signedNotification,enableWebhookRate,webhookNow} from './fixtures/payment-webhook-fixture.mjs';
test('payment webhook repeat budget and confirmation transactions with real Firestore emulator',{skip:!process.env.SM_FIRESTORE_TEST_DEPS},async t=>{
 assert.equal(process.env.FIRESTORE_EMULATOR_HOST,'127.0.0.1:8180');enableWebhookRate(t);
 const require=createRequire(process.env.SM_FIRESTORE_TEST_DEPS+'/package.json'),{initializeTestEnvironment,assertFails}=require('@firebase/rules-unit-testing'),{doc,setDoc,getDocFromServer,getDocs,collection}=require('firebase/firestore'),{Firestore}=require('@google-cloud/firestore');
 const projectId='demo-webhook-rate-audit',env=await initializeTestEnvironment({projectId,firestore:{host:'127.0.0.1',port:8180,rules:readFileSync(new URL('../firestore.rules',import.meta.url),'utf8')}});t.after(()=>env.cleanup());await env.clearFirestore();const db=new Firestore({projectId});t.after(()=>db.terminate());
 await t.test('last remaining live credit admits only one concurrent confirmation and retries cannot extend period',async()=>{
  const s=paymentFixture('live',db);for(const [path,row]of s.seed)await db.doc(path).set(row);
  for(let i=0;i<29;i++)await paymentWebhookRateLimit(db,'live','456',{now:webhookNow});
  const results=await Promise.allSettled([runPaymentWebhook(signedNotification(),s.options),runPaymentWebhook(signedNotification(),s.options)]);
  assert.equal(results.filter(r=>r.status==='fulfilled'&&r.value.status===200).length,1);assert.equal(results.find(r=>r.status==='rejected').reason.status,503);
  const path='plataforma_admin/billing/live_contract_periods/tenant',first=(await db.doc(path).get()).data();assert(first.id);
  const result=await runPaymentWebhook(signedNotification({now:webhookNow+2000}),{...s.options,now:webhookNow+2000});assert.equal((await result.json()).alreadyConfirmed,true);assert.deepEqual((await db.doc(path).get()).data(),first);
  s.payment.status='refunded';assert.equal((await (await runPaymentWebhook(signedNotification({now:webhookNow+4000}),{...s.options,now:webhookNow+4000})).json()).status,'reversed');
  const reversed=(await db.doc(path).get()).data();assert.equal(reversed.id,first.id);assert.equal(reversed.revokedAt,webhookNow);
  const audits=await db.collection('plataforma_admin/audit/events').get();assert.equal(audits.docs.filter(d=>d.data().action==='payment.live.approved').length,1);
 });
 await t.test('sandbox simultaneous deliveries consume quota but apply one financial confirmation and period',async()=>{
  const s=paymentFixture('test',db);for(const [path,row]of s.seed)await db.doc(path).set(row);
  const results=await Promise.all([runPaymentWebhook(signedNotification(),s.options),runPaymentWebhook(signedNotification(),s.options)]);
  const bodies=await Promise.all(results.map(r=>r.json()));assert.equal(bodies.filter(b=>b.alreadyConfirmed).length,1);
  assert.equal((await db.doc(s.chargePath).get()).data().status,'test_payment_approved');
  assert.equal((await db.collection('plataforma_admin/audit/events').get()).docs.filter(d=>d.data().action==='payment.test.approved').length,1);
 });
 await t.test('anonymous and authenticated owner cannot read, list, reset or forge webhook counters',async()=>{
  await db.doc('membros/owner').set({ativo:true,empresaId:'tenant',papel:'admin'});await db.doc('empresas/tenant').set({ownerUid:'owner'});
  const row=(await db.collection('limitesWebhooksV1036').get()).docs[0];
  for(const client of [env.unauthenticatedContext().firestore(),env.authenticatedContext('owner',{auth_time:100}).firestore()]){
   await assertFails(getDocFromServer(doc(client,row.ref.path)));await assertFails(getDocs(collection(client,'limitesWebhooksV1036')));await assertFails(setDoc(doc(client,row.ref.path),{tokens:30,at:webhookNow}));await assertFails(setDoc(doc(client,'limitesWebhooksV1036/forged'),{tokens:30,at:webhookNow}));
  }
 });
});
