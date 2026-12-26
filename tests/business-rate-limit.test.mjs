import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {businessRateLimit,businessRateFamily,businessRateIdentity} from '../Netlify/Funtions/lib/business-rate-limit.mjs';
import {fakeCrmDb} from './fixtures/crm-db.mjs';
const now=2000000000000,req=(method='POST',query='')=>({method,url:'https://test.invalid/'+query});
export function enableBusiness(t){const keys=['BUSINESS_RATE_LIMIT_ENABLED','BUSINESS_RATE_LIMIT_SECRET'],old=keys.map(k=>process.env[k]);process.env.BUSINESS_RATE_LIMIT_ENABLED='true';process.env.BUSINESS_RATE_LIMIT_SECRET='synthetic-dedicated-business-quota-secret';t.after(()=>keys.forEach((k,i)=>old[i]===undefined?delete process.env[k]:process.env[k]=old[i]));}
test('business quotas default off without parsing input or using DB; enabled invalid config fails closed',async t=>{
 enableBusiness(t);delete process.env.BUSINESS_RATE_LIMIT_ENABLED;const identity={};assert.equal(await businessRateIdentity(identity,'bad',req('GET')),identity);await businessRateLimit(null,'bad',null);
 process.env.BUSINESS_RATE_LIMIT_ENABLED='true';for(const secret of [undefined,'short']){if(secret===undefined)delete process.env.BUSINESS_RATE_LIMIT_SECRET;else process.env.BUSINESS_RATE_LIMIT_SECRET=secret;await assert.rejects(businessRateLimit({uid:'owner',db:{}},'company-finance',req(),{action:'save'}),{status:503});}
});
test('business selector is closed, ignores forged actor/family and separates read, create and reduction paths',()=>{
 const select=(route,input={},request=req(),options)=>businessRateFamily(route,request,input,options);
 assert.equal(select('company-finance',{action:'save',uid:'forged',family:'finance.cancel'}),'finance.save');
 for(const action of ['save','cancel'])assert.equal(select('company-finance',{action}),'finance.'+action);
 assert.equal(select('company-finance',{},req('GET')),'finance.read');
 assert.notEqual(select('company-load-sale',{include:false}),select('company-load-sale',{}));
 assert.notEqual(select('company-shared-trips',{status:'cancelled'}),select('company-shared-trips',{status:'active'}));
 assert.notEqual(select('company-transport',{costs:{carrier:0,fuel:0,tolls:0,driver:0,maintenance:0,other:0}}),select('company-transport',{costs:{carrier:1}}));
 for(const type of ['create','edit','move','sent','start','lost','reopen','link','unlink'])assert.equal(select('company-crm',{action:'mutate',command:{type}}),'crm.mutate.'+type);
 for(const mode of ['reuse','update','disable'])assert.equal(select('company-material-returns',{action:'proof-link',mode}),'returns.proof-link.'+mode);
 assert.notEqual(select('platform-admin',{action:'company.access',accessStatus:'active'}),select('platform-admin',{action:'company.access',accessStatus:'suspended'}));
 assert.notEqual(select('platform-admin',{action:'subscription.save',status:'active'}),select('platform-admin',{action:'subscription.save',status:'canceled'}));
 assert.equal(select('company-shared-trips',{},req('GET','?loadIds=[]')),'trips.candidates');assert.equal(select('company-shared-trips',{},req('GET','?id=trip')),'trips.report');
 assert.equal(select('budget-schema',null,req(),{budgetReadOnly:true}),'budget-schema.read');assert.equal(select('budget-schema',null,req(),{budgetReadOnly:false}),'budget-schema.prepare');
 for(const input of [{action:'__proto__'},{action:'unknown'}])assert.throws(()=>select('company-finance',input),{status:400});
 assert.throws(()=>select('company-crm',{action:'mutate',command:{type:'unknown'}}),{status:400});assert.throws(()=>select('budget-schema'),{status:503});assert.throws(()=>select('bad'),{status:503});
});
test('shared transaction admission limits concurrent business writes without consuming cancel/read/other-actor budgets',async t=>{
 enableBusiness(t);const s=fakeCrmDb(),id={uid:'verified-owner',db:s.db},input={action:'save',empresaId:'forged'};
 const results=await Promise.allSettled(Array.from({length:32},()=>businessRateLimit(id,'company-finance',req(),input,{now})));
 assert.equal(results.filter(r=>r.status==='fulfilled').length,30);assert(results.filter(r=>r.status==='rejected').every(r=>r.reason.status===429&&r.reason.retryAfter===2));
 await businessRateLimit(id,'company-finance',req(),{action:'cancel'},{now});await businessRateLimit(id,'company-finance',req('GET'),undefined,{now});await businessRateLimit({...id,uid:'other'},'company-finance',req(),input,{now});
 await businessRateLimit(id,'company-finance',req(),input,{now:now+2000});
 assert.equal(s.records.size,4);for(const [path,row]of s.records){assert.match(path,/^limitesAutenticadosV1034\/[a-f0-9]{64}$/);assert.deepEqual(Object.keys(row).sort(),['at','expiresAt','tokens']);}
 assert(!JSON.stringify([...s.records]).includes('verified-owner'));assert(!JSON.stringify([...s.records]).includes(process.env.BUSINESS_RATE_LIMIT_SECRET));
});
test('every configured business family has a positive budget; storage failure and bad actor cannot permit effects',async t=>{
 enableBusiness(t);const policy=JSON.parse(readFileSync(new URL('../config/business-rate-policy.json',import.meta.url)));assert.equal(Object.keys(policy.routes).length,29);assert(Object.values(policy.limits).every(n=>Number.isSafeInteger(n)&&n>0));
 for(const uid of [null,'',' ',7,'x'.repeat(129)])await assert.rejects(businessRateLimit({uid,db:{}},'company-finance',req(),{action:'save'}),{status:503});
 const s=fakeCrmDb();s.db.failWrite=true;await assert.rejects(businessRateLimit({uid:'owner',db:s.db},'company-finance',req(),{action:'save'},{now}),{status:503});assert.equal(s.writes.length,0);
});
