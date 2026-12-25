import {liveConfiguration,confirmLivePayment} from './lib/live-payments.mjs';
import {serverDb,json,failure} from './lib/platform-auth.mjs';
import {runPaymentWebhook,paymentWebhookFailure} from './lib/payment-webhook.mjs';
export default async function handler(req){
 if(req.method!=='POST')return json(405,{error:'Método não permitido.'});
 try{
  const config=liveConfiguration();
  return await runPaymentWebhook(req,{mode:'live',secret:config.secret,getDb:serverDb,confirm:args=>confirmLivePayment({...args,config})});
 }catch(error){return paymentWebhookFailure(error,failure);}
}
