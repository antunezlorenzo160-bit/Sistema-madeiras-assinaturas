import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PlatformError,platformFailure} from '../Netlify/Funtions/lib/platform.mjs';
import {businessRateLimit} from '../Netlify/Funtions/lib/business-rate-limit.mjs';
import {fakeCrmDb,fixtureCrmSeed} from './fixtures/crm-db.mjs';
const inventory=JSON.parse(readFileSync(new URL('../docs/reviews/pr12-a3-handler-policy.json',import.meta.url))),state={db:null,calls:0,PlatformError};globalThis.__businessHandlers=state;
state.json=(status,body,wait=60)=>new Response(JSON.stringify(body),{status,headers:{...(status===429?{'retry-after':String(wait)}:{})}});state.failure=e=>{const r=platformFailure(e);return state.json(r.status,r.body,e.retryAfter||60);};state.authenticate=async()=>({uid:'owner',emailVerified:true,authTime:100,db:state.db});
async function load(name){let source=readFileSync(new URL('../Netlify/Funtions/'+name+'.mjs',import.meta.url),'utf8');source=source.replace(/^import .* from '\.\/lib\/platform-auth.mjs';$/m,'const {authenticate,failure,json,PlatformError}=globalThis.__businessHandlers;const serverDb=()=>globalThis.__businessHandlers.db;').replace(/^import .* from 'firebase-admin\/app';$/m,'const getApp=()=>({options:{credential:{getAccessToken:async()=>({access_token:"synthetic"})}}});').replace(/^import .* from 'firebase-admin\/auth';$/m,'const getAuth=()=>({});').replace(/^import .* from '\.\/lib\/employee-rules.mjs';$/m,'const requireEmployeeRules=async()=>{};').replace(/from '(\.[^']+)'/g,(_,p)=>'from '+JSON.stringify(new URL('../Netlify/Funtions/'+p,import.meta.url).href));return (await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))).default;}
test('all 29 wired handlers deny exhausted business families before business writes or provider confirmation',async t=>{
 const keys=['BUSINESS_RATE_LIMIT_ENABLED','BUSINESS_RATE_LIMIT_SECRET','PUBLIC_RATE_LIMIT_ENABLED'],old=keys.map(k=>process.env[k]),oldNow=Date.now,oldFetch=globalThis.fetch;Date.now=()=>2000000000000;globalThis.fetch=()=>{state.calls++;throw Error('Unexpected external request');};process.env.BUSINESS_RATE_LIMIT_ENABLED='true';process.env.BUSINESS_RATE_LIMIT_SECRET='synthetic-dedicated-business-quota-secret';delete process.env.PUBLIC_RATE_LIMIT_ENABLED;t.after(()=>{Date.now=oldNow;globalThis.fetch=oldFetch;keys.forEach((k,i)=>old[i]===undefined?delete process.env[k]:process.env[k]=old[i]);});
 for(const row of inventory.routes.filter(r=>r.decision==='separate-families-not-yet-wired')){
  const handler=await load(row.handler),cases=[...(row.get?[{method:'GET'}]:[]),...row.authenticatedPostActions.map(action=>({method:'POST',action}))];
  if(row.handler==='company-crm')for(const type of ['edit','move','sent','start','lost','reopen','link','unlink'])cases.push({method:'POST',action:'mutate',extra:{command:{type}}});
  if(row.handler==='company-material-returns')for(const mode of ['update','disable'])cases.push({method:'POST',action:'proof-link',extra:{mode}});
  if(row.handler==='company-shared-trips')cases.push({method:'GET',query:'?id=trip'},{method:'GET',query:'?loadIds=[]'},{method:'POST',extra:{status:'cancelled'}});
  if(row.handler==='company-load-sale')cases.push({method:'POST',extra:{include:false}});
  if(row.handler==='company-transport')cases.push({method:'POST',extra:{costs:{carrier:0,fuel:0,tolls:0,driver:0,maintenance:0,other:0}}});
  if(row.handler==='platform-admin')cases.push({method:'POST',action:'company.access',extra:{accessStatus:'suspended'}},{method:'POST',action:'subscription.save',extra:{status:'canceled'}},{method:'POST',action:'subscription.save',extra:{status:'past_due'}});
  if(row.handler==='budget-schema')cases.push({method:'POST',readOnly:true});
  for(const op of cases)await t.test(row.handler+' '+op.method+' '+(op.action||'(none)')+' '+JSON.stringify(op.extra||op.query||op.readOnly||''),async()=>{
   const s=fakeCrmDb(fixtureCrmSeed());state.db=s.db;const identity={uid:'owner',db:s.db};
   if(op.readOnly)s.records.set('empresas/tenant/acesso/plano',{enabled:true,endsAt:Date.now()-6*86400000,graceEndsAt:Date.now()-86400000,consultEndsAt:Date.now()+29*86400000});
   const body={companyId:'tenant',orderId:'order',revision:0,accessStatus:'active',status:'active',command:{type:'create'},...(op.action?{action:op.action}:{}),...op.extra},descriptor={method:op.method,url:'https://test.invalid/'+(op.query||'')};
   await businessRateLimit(identity,row.handler,descriptor,body,row.handler==='budget-schema'?{budgetReadOnly:!!op.readOnly}:{});
   const counter=[...s.records.keys()].find(k=>k.startsWith('limitesAutenticadosV1034/'));s.records.get(counter).tokens=0;const before=JSON.stringify([...s.records]),count=s.writes.length;
   const response=await handler(new Request(descriptor.url,{method:op.method,...(op.method==='POST'?{body:JSON.stringify(body)}:{})}));
   assert.equal(response.status,429,await response.clone().text());assert(Number(response.headers.get('retry-after'))>=1);assert.equal(s.writes.length,count);assert.equal(JSON.stringify([...s.records]),before);assert.equal(state.calls,0);
  });
 }
});
test('admitted finance handler keeps idempotency, permits cancellation after create exhaustion and never grants forbidden access',async t=>{
 const keys=['BUSINESS_RATE_LIMIT_ENABLED','BUSINESS_RATE_LIMIT_SECRET'],old=keys.map(k=>process.env[k]);process.env.BUSINESS_RATE_LIMIT_ENABLED='true';process.env.BUSINESS_RATE_LIMIT_SECRET='synthetic-dedicated-business-quota-secret';t.after(()=>keys.forEach((k,i)=>old[i]===undefined?delete process.env[k]:process.env[k]=old[i]));
 const handler=await load('company-finance'),s=fakeCrmDb(fixtureCrmSeed());state.db=s.db;
 const entry={id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',revision:0,type:'sale',date:'2026-11-07',description:'Venda fictícia',partner:'Cliente fictício',reference:'teste',category:'wood',amountCents:50000,costCents:30000};
 const call=body=>handler(new Request('https://test.invalid/',{method:'POST',body:JSON.stringify(body)}));
 assert.equal((await call({action:'save',entry})).status,200);const businessWrites=()=>s.writes.filter(p=>!p.startsWith('limitesAutenticadosV1034/')).length,count=businessWrites();
 assert.equal((await call({action:'save',entry})).status,200);assert.equal(businessWrites(),count);
 for(const [path,row]of s.records)if(path.startsWith('limitesAutenticadosV1034/'))row.tokens=0;
 assert.equal((await call({action:'save',entry})).status,429);
 assert.equal((await call({action:'cancel',entry:{id:entry.id,revision:1}})).status,200);
 s.records.get('membros/owner').ativo=false;const previous=businessWrites();assert.equal((await call({action:'cancel',entry:{id:entry.id,revision:1}})).status,403);assert.equal(businessWrites(),previous);
});
