import {confirmTestPayment} from './lib/payment-confirmation.mjs';
import {serverDb,json,failure} from './lib/platform-auth.mjs';
import {runPaymentWebhook,paymentWebhookFailure} from './lib/payment-webhook.mjs';
export default async function handler(req){
 if(req.method!=='POST')return json(405,{error:'Método não permitido.'});
 try{
  return await runPaymentWebhook(req,{mode:'test',secret:process.env.MERCADO_PAGO_TEST_WEBHOOK_SECRET,getDb:serverDb,
   confirm:args=>confirmTestPayment({...args,token:process.env.MERCADO_PAGO_TEST_ACCESS_TOKEN})});
 }catch(error){
  if(error.supportCode){
   console.warn('mercadopago_webhook_rejected',{supportCode:error.supportCode});
   return json(error.status,{error:error.message,supportCode:error.supportCode});
  }
  return paymentWebhookFailure(error,failure);
 }
}
