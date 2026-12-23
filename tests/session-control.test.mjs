import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {fakeCrmDb,fixtureCrmSeed} from './fixtures/crm-db.mjs';
import {controlSessions} from '../Netlify/Funtions/lib/session-control.mjs';
import {assertRemoteSession} from '../Netlify/Funtions/lib/session-state.mjs';
const now=2000000000000,owner={uid:'owner',emailVerified:true,authTime:100},marker='segurancaSessoes/seller';
function fixture(){
 const s=fakeCrmDb(fixtureCrmSeed());let validAfter=0,disabled=false,calls=0;
 const auth={getUser:async uid=>({uid,tokensValidAfterTime:new Date(validAfter).toISOString(),disabled}),revokeRefreshTokens:async()=>{calls++;if(auth.beforeRevoke)await auth.beforeRevoke();if(auth.fail)throw Error('Auth unavailable');validAfter=now;if(auth.lostResponse)throw Error('reply lost');}};
 const input={action:'sessions.revoke',uid:'seller',operationId:randomUUID()};const options={enabled:true,auth,now,verifyRules:async()=>{}};
 return {...s,auth,input,options,get calls(){return calls;},set disabled(v){disabled=v;},set validAfter(v){validAfter=v;},call:(patch={},identity=owner,opts={})=>controlSessions(s.db,identity,{...input,...patch},{...options,...opts})};
}
test('feature disabled and missing rules confirmation fail before any Auth mutation or marker write',async()=>{
 const s=fixture();await assert.rejects(s.call({},owner,{enabled:false}),{status:503});await assert.rejects(s.call({},owner,{verifyRules:undefined}),{status:503});await assert.rejects(s.call({},owner,{verifyRules:async()=>{throw Object.assign(Error('rules mismatch'),{status:409});}}),{status:409});assert.equal(s.writes.length,0);assert.equal(s.calls,0);
});
test('revoke coordinates monotonic marker and Auth; completed retry never advances watermark or repeats revocation',async()=>{
 const s=fixture(),result=await s.call();assert.equal(result.status,'complete');assert.equal(s.records.get(marker).revokedAfterAuthTimeS,now/1000);assert.equal(s.calls,1);
 const snapshot=JSON.stringify([...s.records]),writes=s.writes.length;assert.equal((await s.call({},owner,{now:now+9000})).repeated,true);assert.equal(s.calls,1);assert.equal(s.writes.length,writes);assert.equal(JSON.stringify([...s.records]),snapshot);
});
test('unknown or old sessions fail closed; token refresh does not bypass auth_time but a fresh login can',async()=>{
 const s=fixture();await s.call();for(const time of [undefined,0,now/1000])await assert.rejects(assertRemoteSession(s.db,{uid:'seller',auth_time:time}),e=>e.status===401&&e.sessionRequired);
 await assertRemoteSession(s.db,{uid:'seller',auth_time:now/1000+1});s.records.get(marker).disabled=true;await assert.rejects(assertRemoteSession(s.db,{uid:'seller',auth_time:now/1000+1}),{status:401});s.records.get(marker).disabled='false';await assert.rejects(assertRemoteSession(s.db,{uid:'seller',auth_time:now/1000+1}),{status:503});
});
test('Auth outage leaves marker enforced; retry uses same cutoff and completes without rolling security back',async()=>{
 const s=fixture();s.auth.fail=true;assert.equal((await s.call()).status,'auth-pending');const cutoff=s.records.get(marker).revokedAfterAuthTimeS;await assert.rejects(assertRemoteSession(s.db,{uid:'seller',auth_time:cutoff}),{status:401});s.auth.fail=false;assert.equal((await s.call({},owner,{now:now+5000})).status,'complete');assert.equal(s.records.get(marker).revokedAfterAuthTimeS,cutoff);assert.equal(s.calls,2);
});
test('lost Auth response is reconciled from tokensValidAfterTime without a second revoke',async()=>{
 const s=fixture();s.auth.lostResponse=true;assert.equal((await s.call()).status,'auth-pending');s.auth.lostResponse=false;assert.equal((await s.call()).status,'complete');assert.equal(s.calls,1);
});
test('concurrent retries share a lease rather than invoking Auth twice',async()=>{
 const s=fixture();let release,entered;const inside=new Promise(r=>entered=r);s.auth.beforeRevoke=()=>{entered();return new Promise(r=>release=r);};const first=s.call();await inside;assert.equal((await s.call()).status,'auth-pending');release();assert.equal((await first).status,'complete');assert.equal(s.calls,1);
});
test('failure after Auth but before completion preserves pending state and retry does not revoke again',async()=>{
 const s=fixture();s.auth.beforeRevoke=()=>{s.db.failWrite=true;};await assert.rejects(s.call(),/unavailable/);assert(s.records.has(marker));s.db.failWrite=false;s.auth.beforeRevoke=null;assert.equal((await s.call({},owner,{now:now+180001})).status,'complete');assert.equal(s.calls,1);
});
test('employee, cross-company target, company owner target and inactive actor are rejected without writes',async()=>{
 const s=fixture();for(const [target,actor]of [['seller',{uid:'reader',emailVerified:true}],['foreign',owner],['owner',owner]])await assert.rejects(s.call({uid:target},actor),{status:403});s.records.get('membros/owner').ativo=false;await assert.rejects(s.call(),{status:403});assert.equal(s.writes.length,0);assert.equal(s.calls,0);
});
test('global authorization option permits owner target; self-revocation can record completion of the authorized operation',async()=>{
 const s=fixture();assert.equal((await s.call({uid:'owner'},owner,{platformAdmin:true})).status,'complete');await assert.rejects(assertRemoteSession(s.db,{uid:'owner',authTime:100}),{status:401});
});
test('explicit Auth sync mirrors external disabled/reactivated state without decreasing the watermark',async()=>{
 const s=fixture();s.disabled=true;s.validAfter=now;assert.equal((await s.call({action:'sessions.sync'})).status,'complete');assert.equal(s.records.get(marker).disabled,true);s.disabled=false;s.validAfter=now-5000;await s.call({action:'sessions.sync',operationId:randomUUID()});assert.equal(s.records.get(marker).disabled,false);assert.equal(s.records.get(marker).revokedAfterAuthTimeS,now/1000);
});
test('disable/reactivate sync never resurrects an earlier session even when Auth reports an unchanged validSince',async()=>{
 const s=fixture();s.disabled=true;await s.call({action:'sessions.sync'});assert.equal(s.records.get(marker).revokedAfterAuthTimeS,now/1000);
 s.disabled=false;await s.call({action:'sessions.sync',operationId:randomUUID()},owner,{now:now+5000});assert.equal(s.records.get(marker).revokedAfterAuthTimeS,now/1000+5);await assert.rejects(assertRemoteSession(s.db,{uid:'seller',auth_time:now/1000+1}),{status:401});await assertRemoteSession(s.db,{uid:'seller',auth_time:now/1000+6});
});
test('stale Auth snapshot cannot overwrite a concurrently updated marker',async()=>{
 const s=fixture();const get=s.auth.getUser;s.auth.getUser=async uid=>{const user=await get(uid);s.records.set(marker,{revokedAfterAuthTimeS:now/1000,disabled:true,revision:1});return user;};await assert.rejects(s.call({action:'sessions.sync'}),{status:409});assert.equal(s.records.get(marker).disabled,true);assert.equal(s.calls,0);
});
test('invalid state and ownership of operation references fail closed',async()=>{
 const s=fixture();s.records.set(marker,{revokedAfterAuthTimeS:-1,disabled:false});await assert.rejects(s.call(),{status:409});s.records.delete(marker);await s.call();s.records.set('membros/second',{ativo:true,empresaId:'tenant',papel:'admin'});s.records.get('empresas/tenant').ownerUid='second';await assert.rejects(s.call({}, {uid:'second',emailVerified:true}),{status:409});
});
