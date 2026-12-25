import test from 'node:test';
import assert from 'node:assert/strict';
import {paymentWebhookRateLimit,runPaymentWebhook,paymentWebhookFailure} from '../Netlify/Funtions/lib/payment-webhook.mjs';
import {PlatformError,platformFailure} from '../Netlify/Funtions/lib/platform.mjs';
import {enableWebhookRate,paymentFixture,signedNotification,webhookNow,webhookSecret} from './fixtures/payment-webhook-fixture.mjs';
const failure=error=>{const r=platformFailure(error);return new Response(JSON.stringify(r.body),{status:r.status,headers:{'cache-control':'no-store'}});};
const receive=async(req,options)=>{try{return await runPaymentWebhook(req,options);}catch(error){return paymentWebhookFailure(error,failure);}};

test('webhook protection is default off; activation requires its own secret and closed policy',async t=>{
 enableWebhookRate(t);delete process.env.PAYMENT_WEBHOOK_RATE_LIMIT_ENABLED;
 await paymentWebhookRateLimit(null,'invalid','invalid');
 process.env.PAYMENT_WEBHOOK_RATE_LIMIT_ENABLED='true';
 for(const secret of [undefined,'short']){if(secret===undefined)delete process.env.PAYMENT_WEBHOOK_RATE_LIMIT_SECRET;else process.env.PAYMENT_WEBHOOK_RATE_LIMIT_SECRET=secret;
  const s=paymentFixture();assert.equal((await receive(signedNotification(),s.options)).status,503);assert.equal(s.calls.length,0);assert.equal(s.writes.length,0);
 }
 process.env.PAYMENT_WEBHOOK_RATE_LIMIT_SECRET='synthetic-dedicated-webhook-rate-secret';
 for(const [mode,id]of [['unknown','456'],['live','abc'],['live',123]])await assert.rejects(paymentWebhookRateLimit({},mode,id,{now:webhookNow}),{status:503});
});
test('both webhook modes reject unsigned, expired, malformed, mismatched and oversized requests before DB/provider',async t=>{
 enableWebhookRate(t);
 for(const mode of ['test','live'])for(const [request,status]of [
  [signedNotification({headers:{'x-signature':''}}),401],
  [signedNotification({secret:'wrong-synthetic-secret'}),401],
  [signedNotification({now:webhookNow-300001}),401],
  [signedNotification({body:'{'}),400],[signedNotification({body:null}),400],
  [signedNotification({body:{type:'payment',data:{id:'789'}}}),400],
  [signedNotification({body:JSON.stringify({type:'payment',data:{id:'456'},pad:'é'.repeat(8100)})}),413],
  [signedNotification({headers:{'content-length':'16001'}}),413],
  [signedNotification({method:'GET'}),405]
 ]){const s=paymentFixture(mode);let reads=0;s.options.getDb=()=>{reads++;return s.db;};assert.equal((await receive(request,s.options)).status,status);assert.equal(reads,0);assert.equal(s.calls.length,0);assert.equal(s.writes.length,0);}
});
test('signed unrelated topics are ignored without quota, DB or provider calls',async t=>{
 enableWebhookRate(t);let calls=0;const response=await runPaymentWebhook(signedNotification({body:{type:'merchant_order'}}),{secret:webhookSecret,mode:'live',now:webhookNow,getDb:()=>calls++,confirm:()=>calls++});assert.equal(response.status,200);assert.equal(calls,0);
});
test('same payment shares 30 credits under concurrency; exhaustion returns retryable 503, not a success ACK',async t=>{
 enableWebhookRate(t);const s=paymentFixture(),results=await Promise.all(Array.from({length:32},()=>receive(signedNotification(),s.options)));
 assert.equal(results.filter(r=>r.status===200).length,30);const denied=results.filter(r=>r.status===503);assert.equal(denied.length,2);
 assert(denied.every(r=>r.headers.get('retry-after')==='2'&&r.headers.get('cache-control')==='no-store'));
 assert.equal(s.calls.filter(url=>url.includes('/v1/payments/')).length,30);
 assert.equal(s.writes.filter(path=>path.startsWith('plataforma_admin/audit/events/')).length,1);
 const count=s.calls.length;assert.equal((await receive(signedNotification(),s.options)).status,503);assert.equal(s.calls.length,count);
 assert.equal((await receive(signedNotification({now:webhookNow+2000}),{...s.options,now:webhookNow+2000})).status,200);
 assert.equal(s.records.get(s.chargePath).status,'approved');
});
test('test/live and different payments are isolated; counter contains no clear payment, request, token or secret',async t=>{
 enableWebhookRate(t);const s=paymentFixture();for(let i=0;i<30;i++)await paymentWebhookRateLimit(s.db,'live','456',{now:webhookNow});
 await assert.rejects(paymentWebhookRateLimit(s.db,'live','456',{now:webhookNow}),{status:503});
 await paymentWebhookRateLimit(s.db,'test','456',{now:webhookNow});await paymentWebhookRateLimit(s.db,'live','789',{now:webhookNow});
 const counters=[...s.records].filter(([path])=>path.startsWith('limitesWebhooksV1036/'));assert.equal(counters.length,3);
 for(const [path,row]of counters){assert.match(path,/^limitesWebhooksV1036\/[a-f0-9]{64}$/);assert.deepEqual(Object.keys(row).sort(),['at','expiresAt','tokens']);assert.equal(row.expiresAt.getTime(),webhookNow+172800000);}
 const serialized=JSON.stringify(counters);for(const secret of [webhookSecret,process.env.PAYMENT_WEBHOOK_RATE_LIMIT_SECRET,'APP_USR-synthetic-only','synthetic-request'])assert(!serialized.includes(secret));
});
test('approved payment duplicates and later refund/chargeback/partial refund are re-fetched, never cached as final',async t=>{
 enableWebhookRate(t);
 for(const kind of ['refunded','charged_back','partial']){
  const s=paymentFixture();assert.equal((await receive(signedNotification(),s.options)).status,200);
  const period=structuredClone(s.records.get('plataforma_admin/billing/live_contract_periods/tenant'));
  const duplicate=await receive(signedNotification(),s.options);assert.equal((await duplicate.json()).alreadyConfirmed,true);
  assert.deepEqual(s.records.get('plataforma_admin/billing/live_contract_periods/tenant'),period);
  if(kind==='partial')s.payment.transaction_amount_refunded=10;else s.payment.status=kind;
  assert.equal((await (await receive(signedNotification(),s.options)).json()).status,'reversed');
  const reversed=s.records.get('plataforma_admin/billing/live_contract_periods/tenant');assert.equal(reversed.id,period.id);assert.equal(reversed.revokedAt,webhookNow);
  assert.equal((await (await receive(signedNotification(),s.options)).json()).status,'reversed');
  assert.equal(s.calls.filter(url=>url.includes('/v1/payments/')).length,4);
  assert.equal(s.writes.filter(path=>path.startsWith('plataforma_admin/audit/events/')&&!path.includes('live-reversed')).length,1);
 }
});
test('test confirmation repeats apply one period; a lost success response can be safely delivered again',async t=>{
 enableWebhookRate(t);const s=paymentFixture('test');await runPaymentWebhook(signedNotification(),s.options);
 const period=structuredClone(s.records.get('plataforma_admin/billing/test_contract_periods/tenant'));
 const result=await runPaymentWebhook(signedNotification(),s.options);assert.equal((await result.json()).alreadyConfirmed,true);
 assert.deepEqual(s.records.get('plataforma_admin/billing/test_contract_periods/tenant'),period);
 assert.equal(s.writes.filter(p=>p==='plataforma_admin/audit/events/payment-test-456').length,1);
});
test('no premature ACK while confirmation is in flight; errors remain non-2xx and can be retried',async t=>{
 enableWebhookRate(t);
 for(const mode of ['test','live']){
  const s=paymentFixture(mode);let release,settled=false;
  const pending=runPaymentWebhook(signedNotification(),{...s.options,confirm:()=>new Promise(resolve=>release=()=>resolve({status:'approved'}))}).then(result=>{settled=true;return result;});
  await new Promise(resolve=>setImmediate(resolve));assert.equal(settled,false);release();assert.equal((await pending).status,200);
  for(const status of [502,503])assert.equal((await receive(signedNotification(),{...s.options,confirm:async()=>{throw new PlatformError(status,'Falha temporária sintética.');}})).status,status);
  assert.equal((await receive(signedNotification(),s.options)).status,200);
 }
});
test('counter unavailable or malformed fails closed with no financial effect and no misleading ACK',async t=>{
 enableWebhookRate(t);const s=paymentFixture();await paymentWebhookRateLimit(s.db,'live','456',{now:webhookNow});
 const path=[...s.records.keys()].find(p=>p.startsWith('limitesWebhooksV1036/'));s.records.set(path,{at:webhookNow,tokens:'corrupt'});
 let r=await receive(signedNotification(),s.options);assert.equal(r.status,503);assert.equal(r.headers.get('retry-after'),'60');assert.equal(s.calls.length,0);
 r=await receive(signedNotification(),{...s.options,getDb:()=>({doc:()=>{throw Error('synthetic unavailable');}})});assert.equal(r.status,503);assert.equal(s.calls.length,0);
});
