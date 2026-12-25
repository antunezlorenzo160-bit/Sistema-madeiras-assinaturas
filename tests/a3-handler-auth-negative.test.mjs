import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PlatformError,platformFailure} from '../Netlify/Funtions/lib/platform.mjs';
const inventory=JSON.parse(readFileSync(new URL('../docs/reviews/pr12-a3-handler-policy.json',import.meta.url),'utf8'));
const state={PlatformError,mode:'missing',authCalls:0,otherCalls:0};globalThis.__a3NegativeHandlers=state;
const json=(status,data)=>new Response(JSON.stringify(data),{status});
state.json=json;state.failure=error=>{const r=platformFailure(error);return json(r.status,{...r.body,...(error.sessionRequired?{sessionRequired:true}:{})});};
state.authenticate=async()=>{state.authCalls++;throw Object.assign(new PlatformError(state.mode==='unavailable'?503:401,'Sessão sintética indisponível.'),{sessionRequired:state.mode==='revoked'});};
state.unexpected=()=>{state.otherCalls++;throw new Error('A denied request must not touch Firebase/provider.');};
async function load(name){
 let source=readFileSync(new URL('../Netlify/Funtions/'+name+'.mjs',import.meta.url),'utf8');
 source=source.replace(/^import .* from '\.\/lib\/platform-auth.mjs';$/m,'const {authenticate,failure,json,PlatformError}=globalThis.__a3NegativeHandlers;const serverDb=()=>globalThis.__a3NegativeHandlers.unexpected();')
  .replace(/^import .* from 'firebase-admin\/app';$/m,'const getApp=()=>globalThis.__a3NegativeHandlers.unexpected();')
  .replace(/^import .* from 'firebase-admin\/auth';$/m,'const getAuth=()=>globalThis.__a3NegativeHandlers.unexpected();')
  .replace(/from '(\.[^']+)'/g,(_,path)=>'from '+JSON.stringify(new URL('../Netlify/Funtions/'+path,import.meta.url).href));
 return (await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))).default;
}
test('all inventoried private handler/actions preserve authentication rejection before data/provider effects',async t=>{
 const keys=['PUBLIC_RATE_LIMIT_ENABLED','AUTH_RATE_LIMIT_ENABLED'],old=keys.map(k=>process.env[k]);keys.forEach(k=>delete process.env[k]);t.after(()=>keys.forEach((k,i)=>old[i]===undefined?delete process.env[k]:process.env[k]=old[i]));
 // Auth is injected to test handler propagation, not to claim a real Firebase revocation test.
 // Each original action dispatcher and its real business imports remain in place.
 for(const row of inventory.routes.filter(row=>row.authenticatedPostActions)){
  const handler=await load(row.handler),operations=[...(row.get?[{method:'GET',action:null}]:[]),...row.authenticatedPostActions.map(action=>({method:'POST',action}))];
  for(const op of operations)for(const mode of ['missing','revoked','unavailable'])await t.test(row.handler+' '+op.method+' '+(op.action||'(no action)')+' '+mode,async()=>{
   state.mode=mode;state.authCalls=0;state.otherCalls=0;
   const body={...(op.action?{action:op.action}:{}),companyId:'tenant',empresaId:'foreign',uid:'owner-forged',orderId:'order',revision:0,operationId:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'};
   const request=new Request('https://test.invalid/?empresaId=foreign&uid=owner-forged',{method:op.method,headers:{'content-type':'application/json',...(mode==='missing'?{}:{authorization:'Bearer synthetic-test-only'})},...(op.method==='POST'?{body:JSON.stringify(body)}:{})});
   const response=await handler(request);
   assert.equal(response.status,mode==='unavailable'?503:401);assert.equal(state.authCalls,1);assert.equal(state.otherCalls,0);
   if(mode==='revoked')assert.equal((await response.json()).sessionRequired,true);
  });
 }
});
