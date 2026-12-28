import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {accessStartupWaitV11,accessStartupFailureV11} from '../public/access-startup-policy.mjs';
import {applyAccessStartupDeadline} from '../scripts/access-startup-build.mjs';
const known={uid:'owner',empresaId:'tenant',ativo:true,verificadoEm:100,employeeMember:{ativo:true,empresaId:'tenant',papel:'admin'},companyRoleContext:{uid:'owner',empresaId:'tenant',isCompanyOwner:true},planoAcesso:{enabled:false}};
const raw=readFileSync(new URL('../public/index.html',import.meta.url),'utf8'),built=applyAccessStartupDeadline(raw);
const start=built.indexOf('const TEMPLATE=')+15;let end=start+1;for(;end<built.length;end++){if(built[end]==='\\'){end++;continue;}if(built[end]==='"'){end++;break;}}
const shell=built.slice(end),a=shell.indexOf('async function lerVinculoOffline('),b=shell.indexOf('window.__smValidarVinculoOffline=',a),c=shell.indexOf('async function abrirSessaoV492('),d=shell.indexOf('\nfunction falhaEntradaV492',c),h=shell.indexOf('// FRESH_ACCESS_STARTUP_V11');
assert(a>=0&&b>a&&c>=0&&d>c&&h>=0);
function setup({record=null,delayMember=false,denyMember=false,exposedProbe=false,roleError=false}={}){
 let current=record,now=0,seq=0,release;
 const timers=new Map(),waits=[],calls={server:[],cache:0,roles:0,saved:0,revoked:0},nodes=new Map();
 const member={exists:()=>true,data:()=>({ativo:true,empresaId:'tenant',papel:'admin'})},absent={exists:()=>false,data:()=>({})};
 const denied=()=>Object.assign(Error('denied'),{code:'permission-denied'});
 const context={
 auth:{currentUser:{uid:'owner'}},db:'db',probeDb:'probe',navigator:{onLine:true},expected:Object.create(null),context:null,credentials:null,frame:null,busy:true,etapaEntradaOffline:'',primeiroErroInterface:null,
 empresaValidaV702:v=>typeof v==='string'&&/^[-A-Za-z0-9_]{1,120}$/.test(v),
 chaveVinculoOffline:uid=>'member:'+uid,localStorage:{getItem:()=>current?JSON.stringify(current):null},
 erroDeRedeOffline:e=>['unavailable','deadline-exceeded','auth/network-request-failed'].includes(e?.code),
 guardarVinculoOffline(){calls.saved++;current=known;},revogarVinculoOffline(){calls.revoked++;},
 window:{__smSetAccessPolicy(){},__smSetCompanyRoleContext(){},__smSetEmployeeMember(m){context.member=m;},__smEmployeeMember:()=>context.member,
 __smResolveCompanyMember:async data=>{calls.roles++;if(roleError)throw Object.assign(Error('private backend message'),{code:'unavailable'});return data;},
 __smEmployeeCollectionCan:()=>true,__smBeginAccessSession(){},__smAccessState:()=>({phase:'active',read:true}),innerHeight:700},
 out:{textContent:''},TEMPLATE:'<html></html>',document:{createElement:()=>({style:{}})},
 $:id=>{if(!nodes.has(id))nodes.set(id,{style:{},append(){}});return nodes.get(id);},
 sdk:{doc:(database,...parts)=>({database,parts}),collection:(database,...parts)=>({database,parts}),query:(ref)=>ref,limit:n=>n,
 getDocFromServer:async ref=>{
  calls.server.push(ref);
  if(ref.database==='probe'){if(exposedProbe)return absent;throw denied();}
  if(ref.parts[0]==='membros'){
   if(denyMember)throw denied();
   if(delayMember)return new Promise(resolve=>{release=()=>resolve(member);});
   return member;
  }
  if(ref.parts[0]==='empresas'&&ref.parts[1]!=='tenant')throw denied();
  return absent;
 },getDocsFromServer:async ref=>{calls.server.push(ref);return {docs:[]};},
 getDocFromCache:async ref=>{calls.cache++;return ref.parts[0]==='membros'?member:absent;}},
 setTimeout:(fn,ms)=>{const id=++seq;waits.push(ms);timers.set(id,{fn,at:now+ms});return id;},
 clearTimeout:id=>timers.delete(id)
 };
 vm.createContext(context);vm.runInContext(shell.slice(h,c)+'\nlet vinculoParaInterfaceV9=null;\n'+shell.slice(a,b)+'\n'+shell.slice(c,d),context);
 const settle=async()=>{for(let i=0;i<80;i++)await Promise.resolve();};
 return {context,calls,waits,timers,release:()=>{assert(release);release();},settle,async advance(ms){const target=now+ms;await settle();for(let i=0;i<100;i++){const next=[...timers].filter(([,t])=>t.at<=target).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;now=next[1].at;timers.delete(next[0]);next[1].fn();await settle();}now=target;await settle();}};
}
test('fresh online validation that needs four seconds opens without a prior offline record',async()=>{
 const s=setup({delayMember:true}),task=s.context.abrirSessaoV492();await s.settle();await s.advance(4000);
 assert.equal(s.context.frame,null);assert(s.waits.includes(15000));assert(!s.waits.includes(3000));s.release();await task;
 assert.equal(s.context.context.empresaId,'tenant');assert.equal(s.context.context.offline,false);assert.equal(s.calls.saved,1);assert.equal(s.calls.roles,1);assert(s.context.frame);assert.equal(s.calls.cache,0);
});
test('fresh unresolved validation stops after fifteen seconds and preserves the online timeout in the error',async()=>{
 const s=setup({delayMember:true}),task=s.context.abrirSessaoV492();const rejected=assert.rejects(task,error=>{
  assert.equal(error.code,'deadline-exceeded');assert.match(error.message,/prazo 15 s.*navegador online/);assert.match(error.message,/offline indisponível/);assert.equal(error.accessStartup.onlineCode,'deadline-exceeded');return true;
 });await s.advance(15001);await rejected;assert.equal(s.context.frame,null);assert.equal(s.calls.saved,0);assert.equal(s.calls.revoked,0);
 // A late SDK response cannot resume the opening after its deadline.
 s.release();await s.settle();assert.equal(s.context.frame,null);assert.equal(s.calls.saved,0);
});
test('a previously confirmed account keeps the three-second fallback and full offline membership checks',async()=>{
 const s=setup({record:known,delayMember:true}),task=s.context.abrirSessaoV492(true);await s.advance(3001);await task;
 assert(s.waits.includes(3000));assert(!s.waits.includes(15000));assert.equal(s.context.context.offline,true);assert.equal(s.context.context.uid,'owner');assert.equal(s.calls.cache,2);assert.equal(s.calls.saved,0);assert(s.context.frame);
});
test('blocked and foreign offline records never open after an online timeout',async()=>{
 for(const record of [{...known,bloqueado:true},{...known,uid:'other'}]){
  const s=setup({record,delayMember:true}),task=s.context.abrirSessaoV492();const rejected=assert.rejects(task,e=>e.code==='deadline-exceeded');
  await s.advance(15001);await rejected;assert.equal(s.context.frame,null);assert.equal(s.calls.saved,0);
 }
});
test('explicit server denial never turns into offline access or a longer retry',async()=>{
 const s=setup({record:known,denyMember:true});await assert.rejects(s.context.abrirSessaoV492(),e=>e.code==='permission-denied');
 assert.equal(s.context.frame,null);assert.equal(s.calls.cache,0);assert.equal(s.calls.roles,0);assert.equal(s.calls.saved,0);assert.equal(s.calls.revoked,1);
});
test('an exposed anonymous probe still blocks the opening',async()=>{
 const s=setup({exposedProbe:true});await assert.rejects(s.context.abrirSessaoV492(),/Abertura bloqueada/);assert.equal(s.context.frame,null);assert.equal(s.calls.saved,0);assert.equal(s.calls.roles,0);
});
test('fresh backend profile failure stays visible as profile unavailable without exposing private server text',async()=>{
 const s=setup({roleError:true});await assert.rejects(s.context.abrirSessaoV492(),e=>{
  assert.equal(e.code,'unavailable');assert.match(e.message,/confirmar o perfil de acesso/);assert.doesNotMatch(e.message,/private backend/);return true;
 });assert.equal(s.context.frame,null);assert.equal(s.calls.saved,0);
});
test('only matching, active, unblocked saved records select the short wait; this choice never authorizes access',()=>{
 assert.equal(accessStartupWaitV11(known,'owner'),3000);
 for(const record of [null,{...known,uid:'foreign'},{...known,bloqueado:true},{...known,ativo:false},{...known,verificadoEm:null},{...known,empresaId:'bad/path'}])assert.equal(accessStartupWaitV11(record,'owner'),15000);
});
test('diagnostics expose only fixed operations/codes, browser reachability flag and numeric deadline',()=>{
 const error=accessStartupFailureV11({code:'token-secret-value',message:'password secret',accessOperation:'user@example.com',accessDeadlineMs:15000},{code:'cookie-secret'},true);
 assert.equal(error.code,'unavailable');assert.equal(error.accessStartup.cacheCode,'offline-unavailable');assert.doesNotMatch(JSON.stringify(error)+error.message,/token-secret|password|cookie-secret|user@example/);
});
test('revision 11 build is idempotent and keeps the complete embedded application unchanged',()=>{
 assert.equal(applyAccessStartupDeadline(built),built);assert.match(built,/Acesso offline • revisão 11/);
 const i=raw.indexOf('const TEMPLATE=')+15;let e=i+1;for(;e<raw.length;e++){if(raw[e]==='\\'){e++;continue;}if(raw[e]==='"'){e++;break;}}
 assert.equal(built.slice(start,end),raw.slice(i,e));
});
