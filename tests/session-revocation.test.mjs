import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {PlatformError,isPlatformAdmin} from '../Netlify/Funtions/lib/platform.mjs';
import {sessionVerificationError} from '../Netlify/Funtions/lib/session-verification.mjs';
import {assertRemoteSession} from '../Netlify/Funtions/lib/session-state.mjs';
const definitive=['auth/id-token-revoked','auth/user-disabled','auth/id-token-expired','auth/invalid-id-token','auth/argument-error','auth/user-not-found'];
test('shared verifier requires checkRevoked and refuses invalid sessions before membership reads',async()=>{
 let code,reads=0,checks=0;
 const c=vm.createContext({assertRemoteSession,sessionVerificationError,PlatformError,isPlatformAdmin,OWNER_EMAIL:'owner@example.com',Response,process:{env:{FIREBASE_SERVICE_ACCOUNT_JSON:'{"project_id":"estoque-madeiras-cc4d7"}'}},getApps:()=>[{}],getFirestore:()=>({doc:path=>{reads++;return {get:async()=>({exists:!path.startsWith("segurancaSessoes/"),data:()=>({ativo:true,empresaId:'tenant'})})};}}),getAuth:()=>({verifyIdToken:async(token,revoked)=>{checks++;assert.equal(revoked,true);if(code)throw Object.assign(Error('internal detail'),{code});return {uid:'worker',email_verified:true};}})});
 const source=readFileSync(new URL('../Netlify/Funtions/lib/platform-auth.mjs',import.meta.url),'utf8').replace(/^import .*;\n/gm,'').replace(/^export \{.*\};\n/gm,'').replace(/export (async )?function /g,'$1function ');vm.runInContext(source,c);
 const request=new Request('https://test.invalid',{headers:{authorization:'Bearer test'}});
 for(code of definitive){const before=reads;await assert.rejects(c.authenticate(request,false),e=>e.status===401&&e.sessionRequired===true);assert.equal(reads,before);}
 for(code of ['auth/internal-error','app/network-error','auth/insufficient-permission'])await assert.rejects(c.authenticate(request,false),e=>e.status===503&&!e.sessionRequired);
 code=null;assert.equal((await c.authenticate(request,false)).uid,'worker');assert.equal(checks,10);
});
test('classification preserves transient errors as unavailable rather than invalidating the account',()=>{
 for(const error of [Error('network timeout'),{code:'auth/internal-error'},null]){const e=sessionVerificationError(error);assert.equal(e.status,503);assert.equal(e.sessionRequired,undefined);assert.doesNotMatch(e.message,/internal|timeout/);}
});
let source=readFileSync(new URL('../Netlify/Funtions/assinatura-entrega.mjs',import.meta.url),'utf8').replace(/from '(\.[^']+)'/g,(_,p)=>'from '+JSON.stringify(new URL('../Netlify/Funtions/'+p,import.meta.url).href)).replace(/^import .* from 'firebase-admin\/.*';\n/gm,'').replace(/function services\(\) \{[\s\S]*?\n\}\n\nfunction digest/,'function services(){return globalThis.__revocationDeliveryServices;}\n\nfunction digest');
const {default:handler}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
test('legacy delivery authenticator also checks revocation and fails closed without database access',async()=>{
 for(const action of ['mark-delivered','receipt-link'])for(const code of [...definitive,'auth/internal-error']){
  let checks=0;globalThis.__revocationDeliveryServices={auth:{verifyIdToken:async(token,revoked)=>{checks++;assert.equal(revoked,true);throw Object.assign(Error('sensitive detail'),{code});}},db:{doc(){throw Error('must not read database');}}};
  const response=await handler(new Request('https://test.invalid',{method:'POST',headers:{authorization:'Bearer token','content-type':'application/json'},body:JSON.stringify({action,orderId:'test-order'})}));
  assert.equal(response.status,code==='auth/internal-error'?503:401);const data=await response.json();assert.equal(data.sessionRequired,code==='auth/internal-error'?undefined:true);assert.doesNotMatch(data.error,/sensitive detail/);assert.equal(checks,1);
 }
});
test('legacy delivery rejects a token accepted by Auth when its session watermark is blocked',async()=>{
 let memberReads=0;globalThis.__revocationDeliveryServices={auth:{verifyIdToken:async(token,check)=>{assert.equal(check,true);return {uid:'worker',auth_time:100};}},db:{doc(path){if(path==='segurancaSessoes/worker')return {get:async()=>({exists:true,data:()=>({revokedAfterAuthTimeS:100,disabled:false})})};memberReads++;throw Error('membership must not be read');}}};
 const response=await handler(new Request('https://test.invalid',{method:'POST',headers:{authorization:'Bearer token','content-type':'application/json'},body:JSON.stringify({action:'mark-delivered',orderId:'order'})}));assert.equal(response.status,401);assert.equal((await response.json()).sessionRequired,true);assert.equal(memberReads,0);
});
