import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {authorizationCases} from './fixtures/authorization-cases.mjs';
import {authorizationFixture,authorizationEnvironment,authorizationCall,authMatrixState} from './fixtures/authorization-handlers.mjs';
function prepare(row){const s=authorizationFixture(row.areas);if(row.kind==='binding')s.records.set('plataforma_admin/onboarding/invites/'+createHash('sha256').update(row.body.token).digest('hex'),{status:'pending',empresaId:'new-company',name:'Empresa fictícia nova',email:''});return s;}
const request=(row,uid)=>authorizationCall(row.handler,uid,row.body,{method:row.method,query:row.query});
test('business role/area matrix uses real shared authentication and business authorization before any write attempt',async t=>{
 authorizationEnvironment(t);
 for(const row of authorizationCases){
  const profiles=row.kind==='member'?['inactive']:row.kind==='binding'?['owner','writer','reader','none','wrong','pretender','foreign']:row.kind==='platform'?['owner','writer','reader','none','wrong','pretender','inactive','foreign']:row.kind==='owner'?['writer','reader','none','wrong','pretender','inactive']:row.kind==='area-write'?['reader','none','wrong','pretender','inactive']:['none','wrong','pretender','inactive'];
  if(row.foreign!==null)profiles.push('foreign');
  for(const uid of profiles)await t.test(row.handler+' '+row.label+' actor='+uid,async()=>{
   const s=prepare(row),before=JSON.stringify([...s.records]);
   if(uid==='foreign'&&row.foreign===400){
    // These two handlers combine tenant mismatch and input validation in HTTP 400.
    // An authorized control must accept the identical payload before this is counted.
    const control=await request(row,'owner');assert.equal(control.status,200,await control.clone().text());assert.equal(s.attempts.length,0);
   }
   const verified=authMatrixState.verification,readStart=s.reads.length;
   const response=await request(row,uid),body=await response.json(),expected=row.kind==='binding'?409:uid==='foreign'?row.foreign??403:403;
   assert.equal(response.status,expected,JSON.stringify(body));assert(authMatrixState.verification>verified,'token verifier must be reached');
   assert.equal(s.attempts.length,0,'denial must precede even staged/aborted writes');assert.equal(s.committed.length,0);assert.equal(JSON.stringify([...s.records]),before);assert.equal(authMatrixState.network,0);
   if(uid==='foreign')assert(!s.reads.slice(readStart).some(path=>path.startsWith('empresas/tenant/')),'company B must not read company A business documents');
  });
 }
});
test('canonical owner and authorized employee write controls exercise real business logic in the correct tenant',async t=>{
 authorizationEnvironment(t);
 const labels=new Set(['company-finance|save','company-cash-book|opening','company-cash-book|movement','company-stock-purchase|confirm','company-initial-stock|confirm','company-initial-debt|confirm','company-opening-stock-cost|save','company-profit-policy|save','company-price-policy|save','company-crm|mutate.create','company-production|start','company-production|observation','company-public-quote|save','compartilhar-documento|create']);
 for(const row of authorizationCases.filter(row=>labels.has(row.handler+'|'+row.label))){
  const actors=['owner',...(['company-crm','company-production','compartilhar-documento'].includes(row.handler)?['writer']:[])];
  for(const uid of actors)await t.test(row.handler+' '+row.label+' writes admitted='+uid,async()=>{
   const s=prepare(row);assert.equal(s.records.get('membros/owner').papel,'employee','ownerUid must take precedence over the role label');
   const r=await request(row,uid);assert.equal(r.status,200,await r.clone().text());assert(s.attempts.length>0);assert(s.committed.length>0);
   assert(!s.committed.some(path=>path.startsWith('empresas/other/')));assert.equal(authMatrixState.network,0);
  });
 }
});
test('budget read-only member never triggers migration; owner preparation remains tenant scoped',async t=>{
 authorizationEnvironment(t);
 for(const uid of ['reader','owner']){
  const s=authorizationFixture(['budgets']),marker='empresas/tenant/dados/sm2_sync_status/registros/orcamento_schema_v704';s.records.delete(marker);
  const r=await authorizationCall('budget-schema',uid,{});assert.equal(r.status,200);const body=await r.json();
  if(uid==='reader'){assert.equal(body.readOnly,true);assert.equal(body.ready,false);assert.equal(s.attempts.length,0);assert(!s.records.has(marker));}
  else {assert.equal(body.ready,true);assert.deepEqual(s.committed,[marker]);assert.equal(s.records.get(marker).preparedBy,'owner');}
 }
});
test('implicit tenant routing lets owner B create only in B without touching company A',async t=>{
 authorizationEnvironment(t);const row=authorizationCases.find(row=>row.handler==='company-finance'&&row.label==='save'),s=prepare(row),before=[...s.records].filter(([path])=>path.startsWith('empresas/tenant/'));
 const r=await request(row,'foreign');assert.equal(r.status,200,await r.clone().text());assert.equal((await r.json()).empresaId,'other');
 assert(s.committed.length>0);assert(s.committed.every(path=>path.startsWith('empresas/other/')));assert.deepEqual([...s.records].filter(([path])=>path.startsWith('empresas/tenant/')),before);
});
test('allowed read controls prove employee read-only access and foreign-tenant scoping rather than blanket denial',async t=>{
 authorizationEnvironment(t);
 for(const row of authorizationCases.filter(row=>(row.kind==='area-read'&&['GET','context','clients','list','read','prepare-or-read','balance','operation'].includes(row.label))||row.kind==='member')){
  for(const uid of (row.kind==='member'?['owner','writer','reader','none','wrong','pretender']:['owner','writer','reader']))await t.test(row.handler+' '+row.label+' admitted='+uid,async()=>{
   const s=prepare(row),before=JSON.stringify([...s.records]);const r=await request(row,uid);assert.equal(r.status,200,await r.clone().text());assert.equal(s.attempts.length,0);assert.equal(JSON.stringify([...s.records]),before);
  });
 }
 for(const row of authorizationCases.filter(row=>(row.method==='GET'&&row.handler==='company-production')||row.kind==='member'))await t.test(row.handler+' own company B scope',async()=>{
  const s=prepare(row),r=await request(row,'foreign');assert.equal(r.status,200);assert(!JSON.stringify(await r.json()).includes('SENTINELA_EMPRESA_A'));assert(!s.reads.some(path=>path.startsWith('empresas/tenant/')));assert.equal(s.attempts.length,0);
 });
});
test('platform owner is a distinct realm and an owner disabled during the transaction cannot write',async t=>{
 authorizationEnvironment(t);
 let s=authorizationFixture();const platform=await authorizationCall('platform-admin','platform-audit',null,{method:'GET'});assert.equal(platform.status,200,await platform.clone().text());assert.equal(s.attempts.length,0);
 const row=authorizationCases.find(row=>row.handler==='company-finance'&&row.label==='save');s=prepare(row);
 const before=[...s.records].filter(([key])=>key!=='membros/owner'),run=s.db.runTransaction;
 s.db.runTransaction=fn=>{s.records.get('membros/owner').ativo=false;return run(fn);};
 const response=await request(row,'owner');assert.equal(response.status,403,await response.clone().text());assert.equal(s.attempts.length,0);assert.equal(s.committed.length,0);assert.deepEqual([...s.records].filter(([key])=>key!=='membros/owner'),before);
});
