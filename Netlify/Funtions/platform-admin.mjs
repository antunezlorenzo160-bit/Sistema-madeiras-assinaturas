import {businessRateIdentity,businessRateLimit} from './lib/business-rate-limit.mjs';
import {exemptOwnerCompany} from './lib/owner-exemption.mjs';
import {getApp} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {controlSessions,sessionControlEnabled} from './lib/session-control.mjs';
import {requireEmployeeRules} from './lib/employee-rules.mjs';
import {liveConfiguration,inspectLiveConnection,confirmLivePayment} from './lib/live-payments.mjs';
import {simulateBillingAccess} from './lib/billing-access.mjs';
import {expirePaidTestForRenewal,startRequestedTestPeriod,assertCheckoutPeriodAvailable,endFreeTestPeriod,serializeTestPeriods} from './lib/contract-periods.mjs';
import {archivePlan,savePlan,renameCurrentPlansToSM,deleteUnusedPlan} from './lib/plans.mjs';
import {removePlanDuplicates} from './lib/plan-duplicates.mjs';
import {confirmTestPayment} from './lib/payment-confirmation.mjs';
import { randomUUID } from 'node:crypto';
import { authenticate, failure, json, PlatformError } from './lib/platform-auth.mjs';
import { METHODS, validateWatermark, validateRenewalPreference, requireManualTestCheckout } from './lib/platform.mjs';
import { testCheckout,inspectTestCheckout } from './lib/mercadopago.mjs';
import { createReadBudget } from './lib/read-budget.mjs';
import { createInvitation } from './lib/invitations.mjs';
import {recoverLegacyCompany} from './lib/legacy-company.mjs';
import {companyDetail,manageCompany} from './lib/company-management.mjs';

const ids = value => typeof value === 'string' && /^[A-Za-z0-9_-]{1,120}$/.test(value);
const overviewReads = createReadBudget();
export default async function handler(req) {
  if (!['GET','POST'].includes(req.method)) return json(405,{error:'Método não permitido.'});
  let stage='authentication',ownerAuthorized=false;
  try {
    const identity = await businessRateIdentity(await authenticate(req),'platform-admin',req);
    const {db,uid} = identity;
    ownerAuthorized=true;
    const root = db.collection('plataforma_admin');
    if (req.method === 'GET') {
      if(new URL(req.url).searchParams.get('refresh')==='1')overviewReads.invalidate();
      const overview = await overviewReads.load(async()=>{
      const read=(name,promise)=>promise.catch(error=>{error.stage=name;throw error;});
      const [plans,companies,subscriptions,watermark,charges,contractRequests,testPeriods,liveCharges] = await Promise.all([
        read('plans',root.doc('billing').collection('plans').limit(200).get()),
        read('companies',root.doc('billing').collection('companies').limit(200).get()),
        read('subscriptions',root.doc('billing').collection('subscriptions').limit(200).get()),
        read('watermark',root.doc('pdf_watermark').get()),
        read('charges',root.doc('billing').collection('charges').limit(100).get()),
        read('subscriptions',root.doc('billing').collection('contract_requests').limit(200).get()),
        read('subscriptions',root.doc('billing').collection('test_contract_periods').limit(200).get()),
        read('charges',root.doc('billing').collection('live_charges').limit(100).get()),
      ]);
      const list = snap => snap.docs.map(d=>({...d.data(),id:d.id}));
      return {plans:list(plans),companies:list(companies),subscriptions:list(subscriptions),charges:list(charges),liveCharges:list(liveCharges),contractRequests:list(contractRequests),testPeriods:serializeTestPeriods(testPeriods),
        watermark:watermark.exists?watermark.data():{widthMm:180,opacity:.04,image:''},
        methods:METHODS.map(id=>({id,status:process.env.MERCADO_PAGO_TEST_ACCESS_TOKEN?'test_available':'not_connected'})),provider:'mercadopago',testConfigured:Boolean(process.env.MERCADO_PAGO_TEST_ACCESS_TOKEN),livePayments:liveConfiguration().ready,livePaymentConfiguration:{ready:liveConfiguration().ready,missing:liveConfiguration().missing},webhookConfigured:Boolean(process.env.MERCADO_PAGO_TEST_WEBHOOK_SECRET)};
      });
      return json(200,{...overview,sessionControlEnabled:sessionControlEnabled()});
    }
    stage='operation';
    const text = await req.text();
    if (text.length > 400000) throw new PlatformError(413,'Arquivo muito grande.');
    let input; try { input = JSON.parse(text); } catch { throw new PlatformError(400,'Pedido inválido.'); }await businessRateLimit(identity,'platform-admin',req,input);
    if (!input || typeof input !== 'object') throw new PlatformError(400,'Pedido inválido.');
    if(['sessions.revoke','sessions.sync'].includes(input.action))return json(200,await controlSessions(db,identity,input,{auth:getAuth(),platformAdmin:true,verifyRules:async()=>{const token=await getApp().options.credential.getAccessToken();await requireEmployeeRules({accessToken:token.access_token});}}));
    if(['company.legacy.inspect','company.legacy.recover'].includes(input.action)){const result=await recoverLegacyCompany(db,identity,input);overviewReads.invalidate();return json(200,result);}
    if(input.action==='payment.live.verify'){if(typeof input.chargeId!=='string'||!/^live-[a-f0-9]{48}$/.test(input.chargeId))throw new PlatformError(400,'Pagamento inválido.');const result=await confirmLivePayment({db,config:liveConfiguration(),chargeId:input.chargeId});overviewReads.invalidate();return json(200,result);}
    if(input.action==='payment.live.inspect')return json(200,await inspectLiveConnection(liveConfiguration()));
    if(input.action==='company.billing_test'){const result=await simulateBillingAccess(db,input,uid);overviewReads.invalidate();return json(200,result);}
    if(input.action==='company.owner_exemption'){const result=await exemptOwnerCompany(db,identity);overviewReads.invalidate();return json(200,result);}
    if(input.action==='company.detail')return json(200,await companyDetail(db,input.empresaId));
    if(['company.access','trial.save'].includes(input.action)){
      const result=await manageCompany(db,input,uid);overviewReads.invalidate();return json(200,result);
    }
    if(input.action==='invitation.create'){
      const base=new URL(req.url).protocol==='https:'?new URL(req.url).origin:process.env.DEPLOY_PRIME_URL||process.env.URL;
      if(!base||!base.startsWith('https://'))throw new PlatformError(503,'URL da prévia não configurada.');
      const result=await createInvitation(db,input,uid);
      const url=new URL('/cadastro/',base);url.hash='convite='+result.token;
      return json(200,{ok:true,url:url.href,empresaId:result.empresaId});
    }
    if(input.action==='contract.period.simulate_paid_expiry'){const result=await expirePaidTestForRenewal(db,input,uid);overviewReads.invalidate();return json(200,result);}
    if(input.action==='contract.period.end_free_test'){const result=await endFreeTestPeriod(db,input,uid);overviewReads.invalidate();return json(200,result);}
    if(input.action==='contract.period.start'){const result=await startRequestedTestPeriod(db,input,uid);overviewReads.invalidate();return json(200,result);}
    if(input.action==='plan.archive'){const result=await archivePlan(db,input,uid);overviewReads.invalidate();return json(200,result);}
    if(input.action==='plan.delete'){const result=await deleteUnusedPlan(db,input,uid);overviewReads.invalidate();return json(200,result);}
    if(input.action==='plan.renameCurrentToSM'){const result=await renameCurrentPlansToSM(db,uid);overviewReads.invalidate();return json(200,result);}
    if(input.action==='plan.save'){const result=await savePlan(db,input,uid);overviewReads.invalidate();return json(200,result);}
    if(input.action==='plan.removeDuplicates'){const result=await removePlanDuplicates(db,input.planId,uid);overviewReads.invalidate();return json(200,result);}
    if(input.action==='charge.inspect')return json(200,await inspectTestCheckout({db,chargeId:input.chargeId,token:process.env.MERCADO_PAGO_TEST_ACCESS_TOKEN}));
    if(input.action==='charge.verify'){
      const result=await confirmTestPayment({db,chargeId:input.chargeId,token:process.env.MERCADO_PAGO_TEST_ACCESS_TOKEN});
      overviewReads.invalidate();return json(200,result);
    }
    if (input.action === 'charge.test') {
      if (!ids(input.empresaId)) throw new PlatformError(400,'Empresa inválida.');
      const subscription = await root.doc('billing').collection('subscriptions').doc(input.empresaId).get();
      if (!subscription.exists || subscription.data().status === 'canceled') throw new PlatformError(400,'Cadastre uma assinatura válida antes de gerar a cobrança de teste.');
      if(!ids(subscription.data().planId))throw new PlatformError(400,'Escolha um plano para esta assinatura antes de gerar o checkout de teste.');
      const plan = await root.doc('billing').collection('plans').doc(subscription.data().planId).get();
      if (!plan.exists || plan.data().active === false) throw new PlatformError(400,'Plano indisponível.');
      if(plan.data().amountCents===0)throw new PlatformError(400,'Este plano está gratuito (R$ 0,00). Não há pagamento a realizar no Mercado Pago.');
      requireManualTestCheckout(subscription.data());
      const base = new URL(req.url).protocol==='https:'?new URL(req.url).origin:process.env.DEPLOY_PRIME_URL || process.env.URL;
      if (!base || !base.startsWith('https://')) throw new PlatformError(503,'URL da prévia não configurada.');
      const currentPeriod=await root.doc('billing').collection('test_contract_periods').doc(input.empresaId).get();
      assertCheckoutPeriodAvailable(currentPeriod.exists?currentPeriod.data():null);
      const id = randomUUID();
      const checkout = await testCheckout({token:process.env.MERCADO_PAGO_TEST_ACCESS_TOKEN,amountCents:plan.data().amountCents,title:plan.data().name,reference:id,returnUrl:new URL('/plataforma/',base).href,...(process.env.MERCADO_PAGO_TEST_WEBHOOK_SECRET?{notificationUrl:new URL('/.netlify/functions/mercadopago-webhook',base).href}:{})});
      await root.doc('billing').collection('charges').doc(id).set({...checkout,empresaId:input.empresaId,planId:plan.id,amountCents:plan.data().amountCents,planName:plan.data().name,interval:plan.data().interval,contractPeriodVersion:1,previousPeriodId:currentPeriod.exists?currentPeriod.data().id:null,status:'test_checkout_created',createdAt:Date.now(),createdBy:uid});
      overviewReads.invalidate();
      return json(200,{ok:true,id,url:checkout.url,mode:'test'});
    }
    let ref, data, clearTrialNotices=[];
    try {
      if (input.action === 'company.save') {
        if (!ids(input.empresaId) || typeof input.name !== 'string' || !input.name.trim() || input.name.length > 120) throw Error('Informe a empresa e o nome.');
        ref = root.doc('billing').collection('companies').doc(input.empresaId);
        data = {name:input.name.trim(),empresaId:input.empresaId};
      } else if (input.action === 'subscription.save') {
        if (!ids(input.empresaId) || !ids(input.planId) || !['trial','active','past_due','canceled'].includes(input.status)) throw Error('Assinatura inválida.');
        const [company,plan] = await Promise.all([root.doc('billing').collection('companies').doc(input.empresaId).get(),root.doc('billing').collection('plans').doc(input.planId).get()]);
        if (!company.exists || !plan.exists) throw Error('Cadastre a empresa e o plano primeiro.');
        ref = root.doc('billing').collection('subscriptions').doc(input.empresaId);
        data = {empresaId:input.empresaId,planId:input.planId,status:input.status,source:'manual_admin',...validateRenewalPreference(input.renewalPreference)};
        if(input.status!=='trial'){
          const members=await db.collection('membros').where('empresaId','==',input.empresaId).limit(401).get();
          if(members.size>400)throw new PlatformError(409,'Esta empresa exige uma operação em lote maior.');
          clearTrialNotices=members.docs.map(member=>member.ref);
          Object.assign(data,{trialMode:null,trialEndDate:null,trialEndsAt:null});
        }
      } else if (input.action === 'watermark.save') {
        ref = root.doc('pdf_watermark'); data = validateWatermark(input);
      } else throw Error('Ação inválida.');
    } catch(error) { if(error instanceof PlatformError)throw error;throw new PlatformError(400,error.message); }
    const batch = db.batch();
    batch.set(ref,{...data,updatedAt:Date.now(),updatedBy:uid},{merge:true});
    for(const member of clearTrialNotices)batch.update(member,{avisoPlataforma:null});
    batch.set(root.doc('audit').collection('events').doc(randomUUID()),{action:input.action,target:ref.path,uid,at:Date.now()});
    await batch.commit();
    overviewReads.invalidate();
    return json(200,{ok:true,id:ref.id});
  } catch(error) { if(!error.stage)error.stage=stage;return failure(error,ownerAuthorized); }
}
