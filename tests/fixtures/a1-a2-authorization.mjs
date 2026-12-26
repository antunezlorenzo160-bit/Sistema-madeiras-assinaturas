import {PlatformError} from '../../Netlify/Funtions/lib/platform.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash,createCipheriv} from 'node:crypto';
import {CONTRACT_TERMS} from '../../config/contract-terms.mjs';
import {stockCostKey} from '../../public/stock-purchase.mjs';
import {createDeliveryReceiptV765,deliveryProjectionV765} from '../../Netlify/Funtions/lib/delivery-receipt.mjs';
import {authorizationFixture,authorizationEnvironment,authorizationSharedAuthModule,authMatrixState,auditNow,auditId} from './authorization-handlers.mjs';
export const a1State={PlatformError,authCalls:[],providerCalls:[],rulesMismatch:false,times:new Map()};globalThis.__a1Matrix=a1State;
a1State.auth={verifyIdToken:async(token,revoked)=>{assert.equal(revoked,true);assert.equal(token,authMatrixState.uid);authMatrixState.verification++;return {uid:token,email:token+'@authorization-audit.invalid',email_verified:true,auth_time:Math.floor(auditNow/1000)};},getUser:async uid=>{a1State.authCalls.push({action:'getUser',uid});return {uid,disabled:false,tokensValidAfterTime:new Date(a1State.times.get(uid)||auditNow-3600000).toISOString()};},revokeRefreshTokens:async uid=>{a1State.authCalls.push({action:'revokeRefreshTokens',uid});a1State.times.set(uid,auditNow);}};
const root=new URL('../../Netlify/Funtions/',import.meta.url),cache=new Map();
export async function a1Handler(name){
 if(cache.has(name))return cache.get(name);const url=new URL(name+'.mjs',root);let source=readFileSync(url,'utf8');
 source=source.replaceAll("'./lib/platform-auth.mjs'",JSON.stringify(authorizationSharedAuthModule))
  .replace(/^import .* from 'firebase-admin\/app';$/m,'const cert=()=>({}),getApps=()=>[{}],initializeApp=()=>{},getApp=()=>({options:{credential:{getAccessToken:async()=>({access_token:"synthetic-rules"})}}});')
  .replace(/^import .* from 'firebase-admin\/firestore';$/m,'const getFirestore=()=>globalThis.__authorizationMatrix.fixture.db;')
  .replace(/^import .* from 'firebase-admin\/auth';$/m,'const getAuth=()=>globalThis.__a1Matrix.auth;')
  .replace(/^import .* from '\.\/lib\/employee-rules.mjs';$/m,'const requireEmployeeRules=async()=>{if(globalThis.__a1Matrix.rulesMismatch)throw new globalThis.__a1Matrix.PlatformError(409,"rules mismatch");};const employeeRulesReady=async()=>!globalThis.__a1Matrix.rulesMismatch;')
  .replace(/from '(\.[^']+)'/g,(_,p)=>'from '+JSON.stringify(new URL(p,url).href));
 const handler=(await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))).default;cache.set(name,handler);return handler;
}
export const liveChargeId='live-'+'a'.repeat(48),testChargeId='company-'+'b'.repeat(48),deliveryToken='C'.repeat(43),inviteToken='D'.repeat(43);
export function a1Fixture(areas=null){
 const s=authorizationFixture(areas);a1State.authCalls=[];a1State.providerCalls=[];a1State.rulesMismatch=false;a1State.times=new Map();
 for(const [company,owner]of [['tenant','owner'],['other','foreign']])s.records.set('plataforma_admin/billing/companies/'+company,{ownerUid:owner,name:'Empresa fictícia '+company});
 s.records.set('plataforma_admin/billing/plans/monthly',{name:'Plano fictício',active:true,amountCents:19900,interval:'monthly',updatedAt:1});s.records.set('plataforma_admin/billing/plans/free',{name:'Teste fictício',active:true,amountCents:0,interval:'monthly',updatedAt:1});
 s.records.set('plataforma_admin/billing/contract_requests/tenant',{empresaId:'tenant',companyName:'Empresa A',planId:'free',planName:'Teste fictício',amountCents:0,interval:'monthly',status:'requested_test',simulationOnly:true,requestedAt:auditNow-1000,renewalPreference:'manual'});
 s.records.set('plataforma_admin/billing/charges/'+testChargeId,{empresaId:'tenant',source:'company_test',mode:'test',status:'test_free_period'});
 s.records.set('plataforma_admin/billing/live_charges/'+liveChargeId,{empresaId:'tenant',collectorId:'123',mode:'live',status:'checkout_ready',planId:'monthly',planName:'Plano fictício',amountCents:19900,interval:'monthly',paymentId:'700',createdAt:auditNow-1000,previousPeriodId:null});
 const row={madeiraId:'wood',madeira:'Pinus fictício',tipoMedida:'m3',espessura:5,largura:12,comprimento:3,estadoMadeira:'seca',quantidade:1,volume:0.018};
 s.records.set('empresas/tenant/dados/sm2_carregamentos/registros/line-a',{...row,grupoCargaId:'load-a',cargaStatus:'aguardando_conferencia',estoqueOrigem:'estoque1',atualizadoEm:1});
 s.records.set('empresas/tenant/dados/sm2_estoque1/registros/stock-a',{...row,id:'stock-a',atualizadoEm:1});
 s.command={action:'reconcile',operationId:'operation-a',companyId:'tenant',loadId:'load-a',source:'estoque1',physicallyConfirmed:true,lines:[{id:'line-a',quantity:1,volume:0.018,materialKey:stockCostKey(row),finish:'normal'}]};
 s.inviteId=createHash('sha256').update(inviteToken).digest('hex');s.records.set('empresas/tenant/convitesFuncionarios/'+s.inviteId,{empresaId:'tenant',email:'invite-target@authorization-audit.invalid',name:'Convidado fictício',status:'pending',createdAt:1,expiresAt:auditNow+86400000,permissionsVersion:2,permissoes:{production:{read:true,write:false}}});
 const orderPath='empresas/tenant/dados/sm2_orcamentos_guardados/registros/order-a',signedPath=orderPath.replace('/order-a','/signed-a'),order={...s.records.get(orderPath),status:'entregue',assinaturaStatus:'assinado'};s.records.set(signedPath,order);
 s.deliveryInviteId=createHash('sha256').update('tenant:signed-a').digest('hex');s.deliveryInvitePath='empresas/tenant/dados/sm2_entrega_assinaturas/registros/'+s.deliveryInviteId;
 const receipt=createDeliveryReceiptV765({orderId:'signed-a',pedido:deliveryProjectionV765(order),recipientName:'Recebedor fictício',signatureImage:'data:image/png;base64,c3ludGhldGlj',signedAt:auditNow-1000});
 const key=createHash('sha256').update(process.env.DELIVERY_SIGNATURE_SECRET||'synthetic-delivery-signature-secret-32').digest(),iv=Buffer.alloc(12,7),cipher=createCipheriv('aes-256-gcm',key,iv),body=Buffer.concat([cipher.update(deliveryToken,'utf8'),cipher.final()]),tokenCipher=Buffer.concat([iv,cipher.getAuthTag(),body]).toString('base64url');
 s.records.set(s.deliveryInvitePath,{empresaId:'tenant',orderId:'signed-a',status:'signed',receiptV765:receipt,receiptTokenCipherV766:tokenCipher});s.records.set('sm2_entrega_tokens/'+createHash('sha256').update(deliveryToken).digest('hex'),{empresaId:'tenant',inviteId:s.deliveryInviteId,status:'signed',receiptOnly:true});
 return s;
}
export function a1Environment(t){
 authorizationEnvironment(t);const values={SESSION_REVOCATION_CONTROL_ENABLED:'true',DELIVERY_SIGNATURE_SECRET:'synthetic-delivery-signature-secret-32',MERCADO_PAGO_LIVE_ENABLED:'true',MERCADO_PAGO_LIVE_ACCESS_TOKEN:'APP_USR-synthetic-never-real',MERCADO_PAGO_LIVE_COLLECTOR_ID:'123',MERCADO_PAGO_LIVE_WEBHOOK_SECRET:'synthetic-webhook-key',MERCADO_PAGO_LIVE_ORIGIN:'https://audit.invalid',MERCADO_PAGO_LIVE_COMPANY_POLICY:'registered',PAYMENT_TERMS_URL:'https://audit.invalid'+CONTRACT_TERMS.path},old=Object.fromEntries(Object.keys(values).map(k=>[k,process.env[k]]));Object.assign(process.env,values);t.after(()=>{for(const k in old)old[k]===undefined?delete process.env[k]:process.env[k]=old[k];});
 globalThis.fetch=async(url,options={})=>{
  assert(String(url).startsWith('https://api.mercadopago.com/'));assert.equal(options.headers.Authorization,'Bearer APP_USR-synthetic-never-real');a1State.providerCalls.push(String(url));
  let body;if(String(url).endsWith('/users/me'))body={id:123,tags:[]};
  else if(String(url).endsWith('/checkout/preferences')){const input=JSON.parse(options.body);body={id:'synthetic-preference',collector_id:123,external_reference:input.external_reference,init_point:'https://www.mercadopago.com.br/checkout/start?pref_id=synthetic'};}
  else if(String(url).includes('/v1/payments/700'))body={id:700,external_reference:liveChargeId,collector_id:123,live_mode:true,currency_id:'BRL',transaction_amount:199,status:'approved',date_approved:new Date(auditNow).toISOString()};
  else throw Error('Unexpected simulated provider endpoint');return {ok:true,json:async()=>body};
 };
}
export async function a1Call(handler,uid,input,{method='POST'}={}){authMatrixState.uid=uid;return (await a1Handler(handler))(new Request('https://audit.invalid/'+handler,{method,headers:{authorization:'Bearer '+uid,'content-type':'application/json'},...(method==='POST'?{body:JSON.stringify(input)}:{})}));}
export const liveCreateInput=()=>({action:'create',planId:'monthly',acceptRealPayment:true,renewalPreference:'manual',termsVersion:CONTRACT_TERMS.version,termsContentId:CONTRACT_TERMS.contentId,expectedAmountCents:19900,expectedInterval:'monthly',revision:1});
export {auditNow,auditId};
