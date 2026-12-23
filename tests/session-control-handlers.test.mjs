import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {randomUUID} from 'node:crypto';
import {PlatformError} from '../Netlify/Funtions/lib/platform.mjs';import {fakeCrmDb,fixtureCrmSeed} from './fixtures/crm-db.mjs';
const key='__sessionHandlersV1030';globalThis[key]={PlatformError};
async function load(name){let source=readFileSync(new URL('../Netlify/Funtions/'+name+'.mjs',import.meta.url),'utf8');
 source=source.replace(/^import .* from 'firebase-admin\/app';$/gm,`const getApp=()=>({options:{credential:{getAccessToken:async()=>({access_token:'test'})}}});`)
 .replace(/^import .* from 'firebase-admin\/auth';$/gm,`const getAuth=()=>globalThis.${key}.auth;`)
 .replace(/^import .* from '\.\/lib\/employee-rules.mjs';$/gm,`const requireEmployeeRules=async()=>{if(globalThis.${key}.mismatch)throw Object.assign(Error('rules mismatch'),{status:409});};const employeeRulesReady=async()=>!globalThis.${key}.mismatch;`)
 .replace(/^import .* from '\.\/lib\/platform-auth.mjs';$/gm,`const PlatformError=globalThis.${key}.PlatformError;const json=(status,data)=>new Response(JSON.stringify(data),{status});const failure=e=>json(e.status||500,{error:e.status?e.message:'internal'});const authenticate=async(req,admin=true)=>{const uid=(req.headers.get('authorization')||'').replace(/^Bearer /,'');if(!uid)throw new PlatformError(401,'login');if(admin&&uid!=='platform')throw new PlatformError(403,'platform only');return {db:globalThis.${key}.db,uid,emailVerified:true,authTime:100};};`)
 .replace(/from '(\.[^']+)'/g,(_,path)=>'from '+JSON.stringify(new URL('../Netlify/Funtions/'+path,import.meta.url).href));
 return (await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))).default;
}
const company=await load('company-employees'),platform=await load('platform-admin');
function fixture(){const s=fakeCrmDb(fixtureCrmSeed());let revokes=0;const times=new Map();Object.assign(globalThis[key],{db:s.db,mismatch:false,auth:{getUser:async uid=>({uid,disabled:false,tokensValidAfterTime:new Date(times.get(uid)||0).toISOString()}),revokeRefreshTokens:async uid=>{revokes++;times.set(uid,Date.now());}}});return {...s,get revokes(){return revokes;}};}
const call=(handler,uid,input)=>handler(new Request('https://test.invalid',{method:'POST',headers:{'content-type':'application/json',...(uid?{authorization:'Bearer '+uid}:{})},body:JSON.stringify(input)}));
test('session handlers enforce actor authorization, feature gate and matching published-rules check before effects',async()=>{
 const saved=process.env.SESSION_REVOCATION_CONTROL_ENABLED;try{
  const s=fixture(),input={action:'sessions.revoke',uid:'seller',operationId:randomUUID()};delete process.env.SESSION_REVOCATION_CONTROL_ENABLED;
  assert.equal((await call(company,'owner',input)).status,503);process.env.SESSION_REVOCATION_CONTROL_ENABLED='true';
  for(const [handler,uid,code,target]of [[company,null,401,'seller'],[company,'reader',403,'seller'],[company,'owner',403,'foreign'],[platform,'owner',403,'seller']])assert.equal((await call(handler,uid,{...input,uid:target})).status,code);
  globalThis[key].mismatch=true;assert.equal((await call(company,'owner',input)).status,409);assert.equal(s.writes.length,0);assert.equal(s.revokes,0);
 }finally{if(saved===undefined)delete process.env.SESSION_REVOCATION_CONTROL_ENABLED;else process.env.SESSION_REVOCATION_CONTROL_ENABLED=saved;}
});
test('company owner revokes only employee, while platform-authenticated route can manage a company owner',async()=>{
 const saved=process.env.SESSION_REVOCATION_CONTROL_ENABLED;try{process.env.SESSION_REVOCATION_CONTROL_ENABLED='true';
  const s=fixture(),employee={action:'sessions.revoke',uid:'seller',operationId:randomUUID()};let response=await call(company,'owner',employee);assert.equal(response.status,200);assert.equal((await response.json()).status,'complete');
  response=await call(platform,'platform',{action:'sessions.revoke',uid:'owner',operationId:randomUUID()});assert.equal(response.status,200);assert.equal((await response.json()).status,'complete');assert.equal(s.revokes,2);
 }finally{if(saved===undefined)delete process.env.SESSION_REVOCATION_CONTROL_ENABLED;else process.env.SESSION_REVOCATION_CONTROL_ENABLED=saved;}
});
