import {createHmac} from 'node:crypto';
import {FINANCE_PREVIEW} from './finance-context.mjs';
import {PlatformError} from './platform.mjs';
import {verifyWebhook} from './payment-confirmation.mjs';
import {boundedPublicText} from './public-rate-limit.mjs';
import {consumeRateBucket,rateUnavailable} from './rate-bucket.mjs';

// This is a per-payment repeat budget, not an IP/global ingress limit or a durable inbox.
// Only call after verifying the provider signature and binding the body to its signed ID.
export async function paymentWebhookRateLimit(db,mode,paymentId,{now=Date.now()}={}){
 if(process.env.PAYMENT_WEBHOOK_RATE_LIMIT_ENABLED!=='true')return;
 try{
  const secret=process.env.PAYMENT_WEBHOOK_RATE_LIMIT_SECRET;
  if(typeof secret!=='string'||secret.length<32||!['test','live'].includes(mode)||typeof paymentId!=='string'||!/^\d{1,30}$/.test(paymentId))throw rateUnavailable();
  const key=createHmac('sha256',secret).update(JSON.stringify(['payment-webhook-v1',FINANCE_PREVIEW?'preview':'production',mode,paymentId])).digest('hex');
  await consumeRateBucket(db,{collection:'limitesWebhooksV1036',key,capacity:30,now});
 }catch(error){
  // Never ACK an unprocessed notification. No dependency on provider support for HTTP 429.
  throw Object.assign(new PlatformError(503,'Notificação não processada. Tente entregá-la novamente mais tarde.'),{webhookRetryAfter:error?.status===429?error.retryAfter:60});
 }
}
const response=(status,body)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store'}});
export async function runPaymentWebhook(req,{mode,secret,getDb,confirm,now=Date.now()}){
 if(req.method!=='POST')return response(405,{error:'Método não permitido.'});
 const paymentId=verifyWebhook(req,secret,now),raw=await boundedPublicText(req,16000);
 let body;try{body=JSON.parse(raw);}catch{throw new PlatformError(400,'Notificação inválida.');}
 if(!body||typeof body!=='object'||Array.isArray(body))throw new PlatformError(400,'Notificação inválida.');
 if(body.type!=='payment')return response(200,{ok:true,ignored:true});
 if(String(body.data?.id)!==paymentId)throw new PlatformError(400,'Pagamento divergente.');
 const db=getDb();
 await paymentWebhookRateLimit(db,mode,paymentId,{now});
 // No success cache by payment ID: later refund/chargeback notifications must requery the provider.
 const result=await confirm({db,paymentId});
 return response(200,result);
}
export function paymentWebhookFailure(error,failure){
 const result=failure(error);
 if(error?.webhookRetryAfter)result.headers.set('retry-after',String(Math.max(1,Math.ceil(error.webhookRetryAfter))));
 return result;
}
