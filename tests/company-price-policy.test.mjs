import {businessRateIdentity,businessRateLimit} from '../Netlify/Funtions/lib/business-rate-limit.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {normalizePricePolicy} from '../public/document-pricing.mjs';
import {employeeOwnerContext as realOwnerContext} from '../Netlify/Funtions/lib/employees.mjs';
import {billingAccessWindow,BILLING_ACCESS_DAY as DAY} from '../public/billing-access.mjs';
import {priceReadContext} from '../Netlify/Funtions/lib/company-price-access.mjs';
class PlatformError extends Error{constructor(status,message){super(message);this.status=status;}}
function setup(options={}){
 const records=new Map([['membros/user',{ativo:true,empresaId:'tenant',papel:'admin'}]]),writes=[];
 const ref=path=>({path,async get(){return {exists:records.has(path),data:()=>records.get(path)};}});
 const db={doc:ref,async runTransaction(fn){return fn({get:r=>r.get(),set(r,v){writes.push(r.path);records.set(r.path,v);}});}};
 const identity={uid:'user',emailVerified:true,db};let ownerCalls=0;
 const owner=async(...args)=>{if(options.realOwner)return realOwnerContext(...args);ownerCalls++;if(options.employee)throw new PlatformError(403,'Somente responsável.');return {empresaId:options.swap&&ownerCalls>1?'other':'tenant',ownerUid:'user'};};
 const source=readFileSync(new URL('../Netlify/Funtions/company-price-policy.mjs',import.meta.url),'utf8').replace(/^import .*;\n/gm,'').replace('export default async function handler','return async function handler');
 const json=(status,body)=>({status,body});const handler=new Function('authenticate','failure','json','PlatformError','employeeOwnerContext','normalizePricePolicy','priceReadContext','businessRateIdentity','businessRateLimit',source)(async()=>identity,e=>json(e.status||500,{error:e.message}),json,PlatformError,owner,normalizePricePolicy,priceReadContext,businessRateIdentity,businessRateLimit);
 const req=body=>({method:body?'POST':'GET',text:async()=>JSON.stringify(body)});
 return {handler,req,records,writes,identity};
}
test('defaults disabled and saves only authenticated tenant; supplied tenant cannot redirect write',async()=>{
 const s=setup();assert.equal((await s.handler(s.req())).body.policy.enabled,false);
 const r=await s.handler(s.req({enabled:true,limits:{m3:1},revision:0,empresaId:'forged'}));assert.equal(r.status,200);assert.equal(r.body.policy.revision,1);assert.deepEqual(s.writes,['empresas/tenant/configuracao/precos']);
});
test('employee, inactive or unverified identities cannot alter company policy',async()=>{
 for(const mode of ['employee','inactive','unverified']){const s=setup({employee:mode==='employee'});if(mode==='inactive')s.records.get('membros/user').ativo=false;if(mode==='unverified')s.identity.emailVerified=false;const r=await s.handler(s.req({enabled:true,limits:{m3:1}}));assert.equal(r.status,403);assert.equal(s.writes.length,0);}
});
test('stale version, invalid limit, and changed membership fail before writes',async()=>{
 const stale=setup();stale.records.set('empresas/tenant/configuracao/precos',{revision:2});assert.equal((await stale.handler(stale.req({revision:1,limits:{m3:1}}))).status,409);assert.equal(stale.writes.length,0);
 const invalid=setup();assert.equal((await invalid.handler(invalid.req({limits:{m3:-1}}))).status,400);assert.equal(invalid.writes.length,0);
 const swap=setup({swap:true});assert.equal((await swap.handler(swap.req({limits:{m3:1}}))).status,409);assert.equal(swap.writes.length,0);
});
test('GET handler denies production-only and expired plan; calculation dependency works without catalog',async()=>{
 for(const [area,status]of [['production',403],['calculator',200]]){const s=setup();Object.assign(s.records.get('membros/user'),{papel:'employee',permissionsVersion:2,permissoes:{[area]:{read:true}}});const result=await s.handler(s.req());assert.equal(result.status,status);if(status===200)assert.equal(result.body.empresaId,'tenant');else assert(!result.body.policy);assert.equal(s.writes.length,0);}
});
test('GET/POST handlers enforce plan phase and administrative suspension independently',async()=>{
 for(const mode of ['readonly','settings','suspended']){const s=setup({realOwner:true});if(mode==='suspended')s.records.set('plataforma_admin/billing/companies/tenant',{accessStatus:'suspended'});else s.records.set('empresas/tenant/acesso/plano',mode==='settings'?{enabled:true}:billingAccessWindow(Date.now()-6*DAY));assert.equal((await s.handler(s.req())).status,mode==='readonly'?200:403);assert.equal((await s.handler(s.req({enabled:true,limits:{m3:1},revision:0}))).status,403);assert.equal(s.writes.length,0);}
});
