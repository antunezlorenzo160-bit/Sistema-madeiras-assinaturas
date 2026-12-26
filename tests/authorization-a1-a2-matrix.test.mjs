import test from 'node:test';
import assert from 'node:assert/strict';
import {a1AuthorizationCases} from './fixtures/a1-a2-authorization-cases.mjs';
import {a1Fixture,a1Environment,a1Call,a1Handler,a1State,auditNow,deliveryToken,inviteToken} from './fixtures/a1-a2-authorization.mjs';
import {authMatrixState} from './fixtures/authorization-handlers.mjs';
import {billingAccessWindow} from '../public/billing-access.mjs';
function prepare(row,uid){const s=a1Fixture(row.areas),body=structuredClone(row.handler==='company-offline-stock'?s.command:row.body);if(row.label==='invite.cancel')body.id=s.inviteId;if(row.kind==='binding')s.records.get('empresas/tenant/convitesFuncionarios/'+s.inviteId).email=uid+'@authorization-audit.invalid';return {s,body};}
test('remaining seven handlers enforce role, area, membership and tenant before any write attempt or provider side effect',async t=>{
 a1Environment(t);
 for(const row of a1AuthorizationCases){
  const actors=row.kind==='binding'?['owner','writer','reader','none','wrong','pretender','inactive','foreign']:row.kind==='member'?['inactive']:row.kind==='owner'?['writer','reader','none','wrong','pretender','inactive']:row.kind==='area-write'?['reader','none','wrong','pretender','inactive']:['none','wrong','pretender','inactive'];if(row.foreign!==null)actors.push('foreign');
  for(const uid of actors)await t.test(row.handler+' '+row.label+' actor='+uid,async()=>{
   const {s,body}=prepare(row,uid),before=JSON.stringify([...s.records]),verified=authMatrixState.verification;
   const r=await a1Call(row.handler,uid,body,{method:row.method});assert.equal(r.status,row.kind==='binding'?409:uid==='foreign'?row.foreign:403,await r.clone().text());
   assert(authMatrixState.verification>verified);assert.equal(s.attempts.length,0);assert.equal(s.committed.length,0);assert.equal(JSON.stringify([...s.records]),before);assert.equal(a1State.providerCalls.length,0);assert.equal(a1State.authCalls.length,0);
   if(uid==='foreign')assert(!s.reads.some(path=>path.startsWith(row.kind==='binding'?'empresas/tenant/dados/':'empresas/tenant/')));
  });
 }
});
test('permitted controls retain renewal, team, session, official offline admission and reconciliation behavior',async t=>{
 a1Environment(t);
 for(const row of a1AuthorizationCases.filter(row=>row.kind!=='binding')){
  const actors=row.kind==='member'?['owner','writer','reader','none','wrong','pretender','foreign']:row.kind==='owner'?['owner']:row.kind==='area-write'?['owner','writer']:['owner','writer','reader'];
  for(const uid of actors)await t.test(row.handler+' '+row.label+' allowed='+uid,async()=>{
   const {s,body}=prepare(row,uid),r=await a1Call(row.handler,uid,body,{method:row.method});assert.equal(r.status,200,await r.clone().text());const result=await r.json();
   assert(!s.committed.some(path=>path.startsWith('empresas/other/')));
   if(row.handler==='company-session'){assert.equal(result.empresaId,uid==='foreign'?'other':'tenant');assert.equal(s.attempts.length,0);if(uid==='pretender')assert.equal(result.member.papel,'employee');}
   if(row.handler==='company-offline-dispatch'){assert.equal(result.allowed,true);assert.equal(result.uid,uid);assert.equal(s.attempts.length,0);}
   if(row.handler==='company-offline-stock'){assert.equal(result.companyId,'tenant');assert.equal(s.records.get('empresas/tenant/dados/sm2_estoque1/registros/stock-a').quantidade,0);assert(s.attempts.length>0);const count=s.attempts.length;const retry=await a1Call(row.handler,uid,body);assert.equal(retry.status,200);assert.equal((await retry.json()).alreadyApplied,true);assert.equal(s.attempts.length,count);}
   if(row.handler==='assinatura-entrega'&&row.label==='receipt-link'){assert(result.link.endsWith(deliveryToken));assert.equal(s.attempts.length,0);}
  });
 }
});
test('invite redemption is email-bound and cannot promote a fresh account or switch an existing company',async t=>{
 a1Environment(t);let s=a1Fixture();let r=await a1Call('company-employees','owner',{action:'invite.redeem',empresaId:'tenant',token:inviteToken});assert.equal(r.status,403);assert.equal(s.attempts.length,0);
 s=a1Fixture();s.records.get('empresas/tenant/convitesFuncionarios/'+s.inviteId).email='new-join@authorization-audit.invalid';
 r=await a1Call('company-employees','new-join',{action:'invite.redeem',empresaId:'tenant',token:inviteToken,papel:'admin',permissions:{stock:{read:true,write:true}}});assert.equal(r.status,200,await r.clone().text());const member=s.records.get('membros/new-join');assert.equal(member.papel,'employee');assert.equal(member.empresaId,'tenant');assert.equal(member.permissoes.production.read,true);assert.equal(member.permissoes.production.write,false);assert.equal(member.permissoes.stock.write,false);assert.equal(s.records.get('empresas/tenant').ownerUid,'owner');
});
test('security operations reject own owner and foreign target; expired plans allow reduction but not expansion',async t=>{
 a1Environment(t);
 for(const action of ['member.block','member.update','sessions.revoke','sessions.sync'])for(const target of ['owner','foreign']){
  const s=a1Fixture(),row=a1AuthorizationCases.find(row=>row.handler==='company-employees'&&row.label===action),body={...row.body,uid:target};const r=await a1Call(row.handler,'owner',body);assert.equal(r.status,403,await r.clone().text());assert.equal(s.attempts.length,0);assert.equal(a1State.authCalls.length,0);
 }
 for(const action of ['member.block','member.update','invite.create','sessions.revoke','sessions.sync']){
  const row=a1AuthorizationCases.find(row=>row.handler==='company-employees'&&row.label===action),{s,body}=prepare(row,'owner');s.records.set('empresas/tenant/acesso/plano',billingAccessWindow(auditNow-40*86400000));const r=await a1Call(row.handler,'owner',body);assert.equal(r.status,['member.block','sessions.revoke'].includes(action)?200:403,await r.clone().text());if(r.status===403){assert.equal(s.attempts.length,0);assert.equal(a1State.authCalls.length,0);}
 }
});
test('missing matching rules blocks employee mutation and offline reconciliation without writes',async t=>{
 a1Environment(t);for(const name of ['company-employees','company-offline-stock']){const row=a1AuthorizationCases.find(row=>row.handler===name&&(name==='company-offline-stock'||row.label==='member.update')),{s,body}=prepare(row,'owner');a1State.rulesMismatch=true;const r=await a1Call(name,'owner',body);assert.equal(r.status,409);assert.equal(s.attempts.length,0);assert.equal(a1State.authCalls.length,0);}
});
test('standalone signature create/sign remain 410; signed public receipt remains consultation only',async t=>{
 a1Environment(t);for(const action of ['create','sign'])for(const uid of ['owner','reader','none','inactive','foreign']){const s=a1Fixture(),r=await a1Call('assinatura-entrega',uid,{action,token:deliveryToken});assert.equal(r.status,410);assert.equal(s.attempts.length,0);}
 let s=a1Fixture(),r=await a1Call('assinatura-entrega','none',{action:'preview',token:deliveryToken});assert.equal(r.status,200);assert.equal((await r.json()).alreadySigned,true);assert.equal(s.attempts.length,0);
 s=a1Fixture();r=await a1Call('assinatura-entrega','none',{action:'preview',token:'bad'});assert.equal(r.status,404);assert.equal(s.attempts.length,0);
});
test('legacy receipt link recovery behavior is explicit: orders reader can mint a receipt-only token',async t=>{
 a1Environment(t);for(const consult of [false,true]){const s=a1Fixture(['orders']);if(consult)s.records.set('empresas/tenant/acesso/plano',billingAccessWindow(auditNow-6*86400000));delete s.records.get(s.deliveryInvitePath).receiptTokenCipherV766;const before=structuredClone(s.records.get(s.deliveryInvitePath).receiptV765),r=await a1Call('assinatura-entrega','reader',{action:'receipt-link',orderId:'signed-a'});assert.equal(r.status,200);assert.equal(s.attempts.length,2);assert.deepEqual(s.records.get(s.deliveryInvitePath).receiptV765,before);assert(s.committed.some(path=>path.startsWith('sm2_entrega_tokens/')));assert(!s.committed.some(path=>path.includes('sm2_orcamentos_guardados')));}
 const denied=a1Fixture(['orders']);denied.records.set('empresas/tenant/acesso/plano',billingAccessWindow(auditNow-40*86400000));const r=await a1Call('assinatura-entrega','reader',{action:'receipt-link',orderId:'signed-a'});assert.equal(r.status,403);assert.equal(denied.attempts.length,0);
});
test('all seven private entry points reject missing login and server-blocked sessions without effects',async t=>{
 a1Environment(t);
 for(const name of new Set(a1AuthorizationCases.map(row=>row.handler))){
  const row=a1AuthorizationCases.find(row=>row.handler===name&&(name!=='assinatura-entrega'||row.label==='mark-delivered'));
  for(const mode of ['missing','blocked'])await t.test(name+' '+mode,async()=>{
   const {s,body}=prepare(row,'owner');if(mode==='blocked')s.records.set('segurancaSessoes/owner',{disabled:false,revokedAfterAuthTimeS:Math.floor(auditNow/1000),revision:1});authMatrixState.uid='owner';
   const r=await (await a1Handler(name))(new Request('https://audit.invalid/'+name,{method:row.method,headers:{...(mode==='blocked'?{authorization:'Bearer owner'}:{}),'content-type':'application/json'},...(row.method==='POST'?{body:JSON.stringify(body)}:{})}));
   assert.equal(r.status,401,await r.clone().text());if(mode==='blocked')assert.equal((await r.json()).sessionRequired,true);assert.equal(s.attempts.length,0);assert.equal(a1State.authCalls.length,0);assert.equal(a1State.providerCalls.length,0);
  });
 }
});
test('billing restrictions preserve owner renewal, security-only team view and inactive business admission',async t=>{
 a1Environment(t);
 let s=a1Fixture();s.records.set('empresas/tenant/acesso/plano',billingAccessWindow(auditNow-40*86400000));
 let r=await a1Call('company-employees','owner',null,{method:'GET'});assert.equal(r.status,200);let result=await r.json();assert.equal(result.teamMode,'security');assert.equal(result.canManage,false);assert.equal(s.attempts.length,0);
 r=await a1Call('company-session','owner',null,{method:'GET'});assert.equal(r.status,200);assert.equal((await r.json()).capabilities.write,false);assert.equal(s.attempts.length,0);
 const request=a1AuthorizationCases.find(row=>row.handler==='company-contract'&&row.label==='request.create');r=await a1Call('company-contract','owner',request.body);assert.equal(r.status,200,await r.clone().text());
 s=a1Fixture();s.records.set('empresas/tenant/acesso/plano',billingAccessWindow(auditNow-40*86400000));r=await a1Call('company-offline-dispatch','owner',{companyId:'tenant',kind:'batch',count:1,collections:['sm2_estoque1']});assert.equal(r.status,403);assert.equal(s.attempts.length,0);
 s=a1Fixture();s.records.set('plataforma_admin/billing/companies/tenant',{ownerUid:'owner',name:'Empresa fictícia',accessStatus:'suspended'});r=await a1Call('company-contract','owner',request.body);assert.equal(r.status,403);assert.equal(s.attempts.length,0);
});
test('owner B reads and creates only within B when routes derive their company from the verified membership',async t=>{
 a1Environment(t);for(const handler of ['company-contract','company-employees','company-live-payment','company-session']){
  const s=a1Fixture(),r=await a1Call(handler,'foreign',null,{method:'GET'});assert.equal(r.status,200,await r.clone().text());const result=await r.json();assert.equal(result.company?.empresaId||result.empresaId,'other');assert.equal(s.attempts.length,0);assert(!s.reads.some(path=>path.startsWith('empresas/tenant/')));
 }
 for(const handler of ['company-contract','company-employees']){
  const row=a1AuthorizationCases.find(row=>row.handler===handler&&row.label===(handler==='company-contract'?'request.create':'invite.create')),s=a1Fixture(),before=[...s.records].filter(([path])=>path.startsWith('empresas/tenant/')||path==='plataforma_admin/billing/contract_requests/tenant'),r=await a1Call(handler,'foreign',{...row.body,empresaId:'tenant',uid:'owner'});assert.equal(r.status,200,await r.clone().text());assert(s.committed.length>0);assert(!s.committed.some(path=>path.startsWith('empresas/tenant/')));assert.deepEqual([...s.records].filter(([path])=>path.startsWith('empresas/tenant/')||path==='plataforma_admin/billing/contract_requests/tenant'),before);assert(!s.reads.some(path=>path.startsWith('empresas/tenant/')));
 }
 const s=a1Fixture(),r=await a1Call('company-offline-dispatch','foreign',{companyId:'other',kind:'batch',count:1,collections:['sm2_estoque1'],uid:'owner'});assert.equal(r.status,200);assert.equal((await r.json()).uid,'foreign');assert.equal(s.attempts.length,0);
});
