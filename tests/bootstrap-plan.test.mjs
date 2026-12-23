import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {fakeCrmDb,fixtureCrmSeed} from './fixtures/crm-db.mjs';
import {billingAccessWindow,freeTrialAccessWindow,BILLING_ACCESS_DAY as DAY} from '../public/billing-access.mjs';
import {companyAccess} from '../Netlify/Funtions/lib/company-access.mjs';
import {companySession} from '../Netlify/Funtions/lib/company-session.mjs';
import {priceReadContext} from '../Netlify/Funtions/lib/company-price-access.mjs';
import {listEmployees,blockEmployee,updateEmployee,createEmployeeInvite,employeeOwnerContext} from '../Netlify/Funtions/lib/employees.mjs';
import {companyContext} from '../Netlify/Funtions/lib/company-contract.mjs';
import {controlSessions} from '../Netlify/Funtions/lib/session-control.mjs';
const now=2000000000000,owner={uid:'owner',email:'owner@example.com',emailVerified:true,authTime:100},path='empresas/tenant/acesso/plano';
function fixture(policy){const s=fakeCrmDb(fixtureCrmSeed());s.records.set('plataforma_admin/billing/companies/tenant',{ownerUid:'owner',name:'Fictícia',accessStatus:'active'});if(policy!==undefined)s.records.set(path,policy);return s;}
test('server access retains exact paid boundaries, trial expiry and legacy/off policies',async()=>{
 for(const [time,phase]of [[now-1,'active'],[now,'grace'],[now+5*DAY-1,'grace'],[now+5*DAY,'readonly'],[now+35*DAY-1,'readonly'],[now+35*DAY,'settings']]){const s=fixture(billingAccessWindow(now));assert.equal((await companyAccess(s.db,'tenant',undefined,time)).phase,phase);}
 for(const policy of [undefined,{enabled:false},{enabled:false,mode:'owner_exempt'}])assert.equal((await companyAccess(fixture(policy).db,'tenant',undefined,now)).write,true);
 for(const policy of [{enabled:true},freeTrialAccessWindow(now)])assert.equal((await companyAccess(fixture(policy).db,'tenant',undefined,now)).phase,'settings');
});
test('expired bootstrap returns only own identity, permissions and capabilities without internal member data',async()=>{
 const s=fixture({enabled:true});Object.assign(s.records.get('membros/owner'),{privateNote:'do not expose',invites:['private'],financial:{secret:123}});
 const result=await companySession(s.db,{...owner,empresaId:'other'});assert.equal(result.empresaId,'tenant');assert.equal(result.capabilities.phase,'settings');assert.equal(result.capabilities.renew,true);assert.equal(result.capabilities.write,false);assert.equal(result.capabilities.security,true);assert(!JSON.stringify(result).includes('do not expose'));assert(!Object.hasOwn(result.member,'financial'));assert.equal(s.writes.length,0);
 const worker=await companySession(s.db,{uid:'seller'});assert.equal(worker.capabilities.renew,false);assert.equal(worker.capabilities.security,false);
});
test('administrative suspension and inactive bindings deny bootstrap, renewal, pricing and owner security',async()=>{
 for(const mode of ['suspended','inactive']){const s=fixture();if(mode==='suspended')s.records.get('plataforma_admin/billing/companies/tenant').accessStatus='suspended';else s.records.get('membros/owner').ativo=false;
 for(const run of [()=>companySession(s.db,owner),()=>companyContext(s.db,owner),()=>priceReadContext(s.db,owner),()=>listEmployees(s.db,owner),()=>blockEmployee(s.db,owner,{uid:'seller',revision:0},now)])await assert.rejects(run(),{status:403});assert.equal(s.writes.length,0);}
});
test('renewal stays owner-only and accessible after commercial plan expiry without activating anything',async()=>{
 const s=fixture({enabled:true});assert.equal((await companyContext(s.db,owner)).empresaId,'tenant');assert.equal((await companyAccess(s.db,'tenant')).phase,'settings');await assert.rejects(companyContext(s.db,{uid:'seller',emailVerified:true}),{status:403});assert.equal(s.writes.length,0);
});
test('dependent pricing reads allow calculator without catalog; production-only, settings and unverified are denied',async()=>{
 for(const area of ['calculator','budgets','orders','catalog','stock','loads']){const s=fixture();Object.assign(s.records.get('membros/seller'),{permissoes:{[area]:{read:true}}});assert.equal((await priceReadContext(s.db,{uid:'seller',emailVerified:true})).empresaId,'tenant');}
 const s=fixture();s.records.get('membros/seller').permissoes={production:{read:true,write:true}};await assert.rejects(priceReadContext(s.db,{uid:'seller',emailVerified:true}),{status:403});await assert.rejects(priceReadContext(s.db, {...owner,emailVerified:false}),{status:403});s.records.set(path,{enabled:true});await assert.rejects(priceReadContext(s.db,owner),{status:403});assert.equal(s.writes.length,0);
});
test('security roster after expiry excludes permissions, emails, invites and foreign company',async()=>{
 const s=fixture({enabled:true});s.records.set('empresas/tenant/convitesFuncionarios/pending',{status:'pending',name:'Invitation',email:'private@example.com'});
 const result=await listEmployees(s.db,owner);assert.equal(result.teamMode,'security');assert.equal(result.canManage,false);assert.deepEqual(result.invites,[]);assert(result.members.length>0);for(const member of result.members)assert.deepEqual(Object.keys(member).sort(),['active','name','revision','uid']);assert(!JSON.stringify(result).includes('foreign'));await assert.rejects(listEmployees(s.db,{uid:'seller',emailVerified:true}),{status:403});
});
test('owner security reduction preserves all permissions and suspension flags, and rejects smuggled privilege changes',async()=>{
 const s=fixture({enabled:true});const previous=structuredClone(s.records.get('membros/seller'));previous.suspensoPelaPlataforma=true;s.records.set('membros/seller',previous);
 for(const extras of [{active:true},{permissions:{}},{empresaId:'other'}])await assert.rejects(blockEmployee(s.db,owner,{uid:'seller',revision:0,...extras},now),{status:400});assert.equal(s.writes.length,0);
 await blockEmployee(s.db,owner,{action:'member.block',uid:'seller',revision:0},now);const actual=s.records.get('membros/seller');assert.equal(actual.ativo,false);assert.equal(actual.permissionsRevision,1);assert.equal(actual.suspensoPelaPlataforma,true);assert.deepEqual(actual.permissoes,previous.permissoes);assert.equal(actual.empresaId,'tenant');
 assert(s.writes.every(key=>key==='membros/seller'||key.startsWith('plataforma_admin/audit/')));await assert.rejects(blockEmployee(s.db,owner,{uid:'seller',revision:0},now),{status:409});const count=s.writes.length;await blockEmployee(s.db,owner,{uid:'seller',revision:1},now);assert.equal(s.writes.length,count);
});
test('blocking cannot target owner, other company, or originate from employee, and transaction rechecks owner',async()=>{
 for(const [uid,actor]of [['owner',owner],['foreign',owner],['seller',{uid:'reader',emailVerified:true}]]){const s=fixture({enabled:true});await assert.rejects(blockEmployee(s.db,actor,{uid,revision:0},now),{status:403});assert.equal(s.writes.length,0);}
 const s=fixture();s.db.before=()=>s.records.get('membros/owner').ativo=false;await assert.rejects(blockEmployee(s.db,owner,{uid:'seller',revision:0},now),{status:403});assert.equal(s.writes.length,0);
});
test('consultation and settings allow reduction but never general edits, reactivation or invitations',async()=>{
 for(const policy of [billingAccessWindow(Date.now()-6*DAY),{enabled:true}]){const s=fixture(policy);await assert.rejects(updateEmployee(s.db,owner,{uid:'seller',revision:0,active:true,permissions:{}},Date.now()),{status:403});await assert.rejects(createEmployeeInvite(s.db,owner,{name:'Test',email:'test@example.com',permissions:{}},Date.now()),{status:403});assert.equal(s.writes.length,0);await blockEmployee(s.db,owner,{uid:'seller',revision:0},Date.now());assert.equal(s.records.get('membros/seller').ativo,false);}
});
test('revoking after expiry remains reduction-only; permissive Auth sync is still denied',async()=>{
 const s=fixture({enabled:true}),marker='segurancaSessoes/seller';s.records.set(marker,{version:1,revision:1,disabled:true,revokedAfterAuthTimeS:0});let cutoff=0,calls=0;
 const auth={getUser:async uid=>({uid,disabled:false,tokensValidAfterTime:new Date(cutoff).toISOString()}),revokeRefreshTokens:async()=>{calls++;cutoff=now;}};
 const options={auth,enabled:true,verifyRules:async()=>{},now},input={uid:'seller',operationId:randomUUID(),action:'sessions.sync'};
 await assert.rejects(controlSessions(s.db,owner,input,options),{status:403});assert.equal(s.writes.length,0);assert.equal(calls,0);
 assert.equal((await controlSessions(s.db,owner,{...input,action:'sessions.revoke'},options)).status,'complete');assert.equal(s.records.get(marker).disabled,true);assert.equal(calls,1);
});
test('owner context cannot use legacy admin fallback when explicit owner is empty or different',async()=>{
 for(const uid of ['',null,'another']){const s=fixture();s.records.get('empresas/tenant').ownerUid=uid;await assert.rejects(employeeOwnerContext(s.db,owner),{status:403});}
});
