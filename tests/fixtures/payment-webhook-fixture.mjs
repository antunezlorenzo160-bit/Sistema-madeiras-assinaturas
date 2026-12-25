import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {confirmTestPayment} from '../../Netlify/Funtions/lib/payment-confirmation.mjs';
import {confirmLivePayment} from '../../Netlify/Funtions/lib/live-payments.mjs';
export const webhookNow=Date.parse('2026-12-24T13:00:00Z');
export const webhookSecret='synthetic-provider-webhook-signing-fixture';
export const webhookKeys=['PAYMENT_WEBHOOK_RATE_LIMIT_ENABLED','PAYMENT_WEBHOOK_RATE_LIMIT_SECRET'];
export function enableWebhookRate(t){
 const old=webhookKeys.map(k=>process.env[k]);
 process.env.PAYMENT_WEBHOOK_RATE_LIMIT_ENABLED='true';process.env.PAYMENT_WEBHOOK_RATE_LIMIT_SECRET='synthetic-dedicated-webhook-rate-secret';
 t.after(()=>webhookKeys.forEach((k,i)=>old[i]===undefined?delete process.env[k]:process.env[k]=old[i]));
}
export function signedNotification({id='456',now=webhookNow,body={type:'payment',data:{id}},method='POST',secret=webhookSecret,headers={}}={}){
 const ts=String(now),requestId='synthetic-request',signature=createHmac('sha256',secret).update(`id:${id};request-id:${requestId};ts:${ts};`).digest('hex');
 return new Request('https://system.example/webhook?data.id='+id,{method,headers:{'x-request-id':requestId,'x-signature':`ts=${ts},v1=${signature}`,...headers},...(method==='POST'?{body:typeof body==='string'?body:JSON.stringify(body)}:{})});
}
export function paymentFixture(mode='live',realDb=null){
 const chargePath='plataforma_admin/billing/'+(mode==='live'?'live_charges':'charges')+'/invoice';
 const seed=[[chargePath,{mode,empresaId:'tenant',planId:'monthly',planName:'SM',amountCents:19000,interval:'monthly',status:'checkout_created',createdAt:webhookNow,previousPeriodId:null,...(mode==='live'?{collectorId:'123'}:{sellerId:'123',contractPeriodVersion:1})}],['plataforma_admin/billing/subscriptions/tenant',{empresaId:'tenant',planId:'monthly',status:'trial'}]];
 const records=new Map(structuredClone(seed)),writes=[],calls=[];let chain=Promise.resolve();
 const db=realDb||{doc:path=>({path,id:path.split('/').at(-1)}),runTransaction(fn){
  const task=chain.then(async()=>{const pending=[];let writing=false;
   const result=await fn({get:async ref=>{assert(!writing);return {id:ref.id,exists:records.has(ref.path),data:()=>structuredClone(records.get(ref.path))};},
    set(ref,value,options){writing=true;pending.push([ref.path,options?.merge?{...records.get(ref.path),...structuredClone(value)}:structuredClone(value)]);},
    update(ref,value){writing=true;assert(records.has(ref.path));pending.push([ref.path,{...records.get(ref.path),...structuredClone(value)}]);},
    create(ref,value){writing=true;assert(!records.has(ref.path));pending.push([ref.path,structuredClone(value)]);}});
   for(const [path,data]of pending){records.set(path,data);writes.push(path);}return result;});chain=task.catch(()=>{});return task;
 }};
 const payment={id:'456',external_reference:'invoice',collector_id:123,live_mode:mode==='live',currency_id:'BRL',transaction_amount:190,date_approved:new Date(webhookNow).toISOString(),status:'approved'};
 const request=async url=>{calls.push(url);return {ok:true,json:async()=>url.endsWith('/users/me')?{id:123,tags:mode==='test'?['test_user']:[]}:structuredClone(payment)};};
 const options={mode,secret:webhookSecret,getDb:()=>db,now:webhookNow,confirm:args=>mode==='live'?confirmLivePayment({...args,config:{token:'APP_USR-synthetic-only',collectorId:'123',ready:false},request,now:webhookNow}):confirmTestPayment({...args,token:'TEST-synthetic-only',request,now:webhookNow})};
 return {db,seed,records,writes,calls,payment,options,chargePath};
}
