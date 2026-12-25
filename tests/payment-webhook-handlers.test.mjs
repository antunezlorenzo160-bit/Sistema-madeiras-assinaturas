import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PlatformError,platformFailure} from '../Netlify/Funtions/lib/platform.mjs';
import {paymentFixture,signedNotification,enableWebhookRate,webhookSecret} from './fixtures/payment-webhook-fixture.mjs';
const state={db:null,calls:[],json:(status,body)=>new Response(JSON.stringify(body),{status}),serverDb:()=>state.db};
state.failure=error=>{const r=platformFailure(error);return state.json(r.status,r.body);};state.confirm=async(mode,args)=>{state.calls.push({mode,...args});return {status:'approved'};};
globalThis.__webhookHandlers=state;
async function load(name){
 let source=readFileSync(new URL('../Netlify/Funtions/'+name+'.mjs',import.meta.url),'utf8');
 source=source.replace(/^import .* from '\.\/lib\/platform-auth.mjs';$/m,'const {serverDb,json,failure}=globalThis.__webhookHandlers;')
  .replace(/^import .* from '\.\/lib\/payment-confirmation.mjs';$/m,"const confirmTestPayment=args=>globalThis.__webhookHandlers.confirm('test',args);")
  .replace(/^import .* from '\.\/lib\/live-payments.mjs';$/m,"const liveConfiguration=()=>({secret:process.env.MERCADO_PAGO_TEST_WEBHOOK_SECRET,ready:false});const confirmLivePayment=args=>globalThis.__webhookHandlers.confirm('live',args);")
  .replace(/from '(\.[^']+)'/g,(_,path)=>'from '+JSON.stringify(new URL('../Netlify/Funtions/'+path,import.meta.url).href));
 return (await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))).default;
}
const handlers={test:await load('mercadopago-webhook'),live:await load('mercadopago-live-webhook')};
test('real webhook wrappers await shared admission, forward mode and signed ID, and expose retryable failure',async t=>{
 enableWebhookRate(t);const old=process.env.MERCADO_PAGO_TEST_WEBHOOK_SECRET;process.env.MERCADO_PAGO_TEST_WEBHOOK_SECRET=webhookSecret;t.after(()=>old===undefined?delete process.env.MERCADO_PAGO_TEST_WEBHOOK_SECRET:process.env.MERCADO_PAGO_TEST_WEBHOOK_SECRET=old);
 // Handler clock is real; requests are signed freshly rather than weakening timestamp validation.
 for(const mode of ['test','live']){
  const s=paymentFixture();state.db=s.db;state.calls=[];
  for(let i=0;i<30;i++)assert.equal((await handlers[mode](signedNotification({now:Date.now()}))).status,200);
  const response=await handlers[mode](signedNotification({now:Date.now()}));assert.equal(response.status,503);assert.equal(response.headers.get('retry-after'),'2');assert.equal(state.calls.length,30);assert(state.calls.every(call=>call.mode===mode&&call.paymentId==='456'&&call.db===s.db));
  delete process.env.PAYMENT_WEBHOOK_RATE_LIMIT_SECRET;assert.equal((await handlers[mode](signedNotification({now:Date.now()}))).status,503);assert.equal(state.calls.length,30);process.env.PAYMENT_WEBHOOK_RATE_LIMIT_SECRET='synthetic-dedicated-webhook-rate-secret';
 }
});
