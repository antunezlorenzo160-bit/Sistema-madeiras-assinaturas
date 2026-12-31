import {requestJsonWithDeadlineV1051} from '../public/response-json-deadline.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {createAuthenticatedAccessFetch} from '../public/authenticated-access-wait.mjs';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {normalizePricePolicy} from '../public/document-pricing.mjs';
import {billingAccessState} from '../public/billing-access.mjs';
import {EMPLOYEE_AREAS,normalizePermissions,permissionPreset} from '../public/employee-permissions.mjs';
const require=createRequire(import.meta.url),{JSDOM}=require(process.env.SM_SELECT_JSDOM||'/workspace/.test-deps/crm-history/node_modules/jsdom/lib/api.js');
const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
function pricing({cache=null,phase='active',member={papel:'admin',empresaId:'tenant'},area=true,response}={}){
 const dom=new JSDOM('<section id="cadastro"></section>'),store=new Map(cache===null?[]:[['price_policy_v710',cache]]),calls={fetch:0,preview:0};
 const access={read:phase!=='settings',write:phase==='active'},auth={currentUser:{uid:'owner',getIdToken:async()=> 'test'}};
 const c={document:dom.window.document,window:{__v456Local:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)}},parent:{__smRequestJsonV1051:requestJsonWithDeadlineV1051,__smEmployeeMember:()=>member,__smEmployeeCan:()=>area,__smAccessState:()=>access},normalizePricePolicy,authV456:auth,setTimeout(){},AbortSignal,
 fetch:async()=>{calls.fetch++;return response?response(c):{ok:true,status:200,json:async()=>({empresaId:'tenant',policy:{enabled:true,limits:{m3:5},revision:4}})};},calcPreview:()=>calls.preview++,madeiras:[],normalizarBitolasCadastroV347:x=>x,catalogPricePair:()=>({retail:10,wholesale:8}),lotePacotesEmCurso:false,carregamentos:[]};
 vm.createContext(c);vm.runInContext(read('ui/preview-pricing.js'),c);return {c,store,calls,access,auth,dom};
}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
test('restricted or production-only bootstrap does not fetch prices and prevents new pricing without changing saved values',()=>{
 for(const options of [{phase:'settings'},{member:{papel:'employee',empresaId:'tenant'},area:false}]){const s=pricing({...options,cache:JSON.stringify({enabled:true,limits:{m3:2},revision:3})});vm.runInContext('mountPricePolicyV710()',s.c);assert.equal(s.calls.fetch,0);assert.equal(s.dom.window.document.querySelector('#pricePolicyV710'),null);assert.throws(()=>vm.runInContext('attachPriceV710({tipoMedida:"m3"},[])',s.c),/indisponíveis/);assert.equal(JSON.parse(s.store.get('price_policy_v710')).revision,3);}
});
test('read-only policy refresh updates cached settings but never adopts, reprices or queues commercial load rows',async()=>{
 const s=pricing({phase:'readonly'});Object.defineProperty(s.c,'carregamentos',{get(){throw Error('readonly must never inspect or reprice stored loads');}});vm.runInContext('mountPricePolicyV710()',s.c);await tick();assert.equal(s.calls.fetch,1);assert.equal(JSON.parse(s.store.get('price_policy_v710')).revision,4);assert.equal(s.dom.window.document.querySelector('form').hidden,true);assert.equal(s.calls.preview,1);
});
test('missing or malformed cache and failed lookup never silently authorize default pricing',async()=>{
 for(const cache of [null,'invalid-json','null']){const s=pricing({cache,response:async()=>{throw Error('offline');}});vm.runInContext('mountPricePolicyV710()',s.c);await tick();assert.throws(()=>vm.runInContext('attachPriceV710({tipoMedida:"m3"},[])',s.c),/indisponíveis/);assert.equal(s.store.get('price_policy_v710'),cache===null?undefined:cache);}
});
test('transient lookup failure preserves last confirmed offline policy; permission denial blocks new pricing',async()=>{
 const cache=JSON.stringify({enabled:true,limits:{m3:2},revision:3});
 for(const deny of [false,true]){const s=pricing({cache,response:async()=>{if(!deny)throw Error('offline');return {ok:false,status:403,json:async()=>({error:'Não permitido'})};}});vm.runInContext('mountPricePolicyV710()',s.c);await tick();const run=()=>vm.runInContext('attachPriceV710({tipoMedida:"m3"},[])',s.c);if(deny)assert.throws(run,/indisponíveis/);else assert.equal(run().autoPriceV1.policy.revision,3);assert.equal(s.store.get('price_policy_v710'),cache);}
});
test('policy response after account or plan change is rejected and saved document snapshot remains exact',async()=>{
 for(const mode of ['account','plan','company']){const s=pricing({response:async c=>{if(mode==='account')c.authV456.currentUser={uid:'other'};if(mode==='plan'){const state=c.parent.__smAccessState();state.read=false;state.write=false;}return {ok:true,status:200,json:async()=>({empresaId:mode==='company'?'foreign':'tenant',policy:{enabled:true,limits:{m3:99},revision:8}})};}});vm.runInContext('mountPricePolicyV710()',s.c);await tick();assert.equal(s.store.has('price_policy_v710'),false);assert.throws(()=>vm.runInContext('attachPriceV710({tipoMedida:"m3"},[])',s.c));const old={tipoMedida:'m3',autoPriceV1:{policy:{enabled:false,revision:1}},valor:123.45};s.c.saved=old;assert.equal(vm.runInContext('attachPriceV710(saved,[saved])',s.c),old);assert.equal(old.valor,123.45);}
});
test('expired root shows renewal and security only to verified company owner context',()=>{
 for(const owner of [true,false]){const dom=new JSDOM('<section id="workspace"></section><section id="login"></section>',{url:'https://demo.invalid/'}),w=dom.window;w.__smGetCompanyRoleContext=()=>({isCompanyOwner:owner});const c={window:w,document:w.document,localStorage:w.localStorage,billingAccessState,CustomEvent:w.CustomEvent,setTimeout,clearTimeout};
 // JSDOM localStorage needs an origin; use a minimal isolated store instead.
 c.localStorage={getItem:()=>null};vm.createContext(c);vm.runInContext(read('ui/billing-root.js'),c);w.__smSetAccessPolicy({enabled:true});w.__smBeginAccessSession({uid:'owner',empresaId:'tenant',sdk:{onSnapshot:()=>()=>{},doc(){}},db:{}});const page=w.document.getElementById('billing-settings-only');assert(page);assert.equal(page.querySelector('a[href="/pagamento/"]').hidden,!owner);assert.equal(page.querySelector('a[href="/equipe/"]').hidden,!owner);if(!owner)assert.match(page.textContent,/responsável pela empresa/);w.__smStopAccessSession();}
});
async function team(data){
 const dom=new JSDOM(read('public/equipe/index.html'),{url:'https://demo.invalid/'}),requests=[];
 const source=read('public/equipe/app.mjs').replace(/^import .*;\n/gm,'').replace(/^const app=initializeApp.*;\n/m,'').replace(/^const auth=initializeAuth.*;\n/m,"const $=id=>document.getElementById(id);\n").replace('reset();await auth.authStateReady();if(auth.currentUser)run(load);','reset();return {load};');
 dom.window.fetch=async(url,opt)=>{if(opt.method==='POST')requests.push(JSON.parse(opt.body));return {ok:true,json:async()=>data};};
 const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;
 const api=await new AsyncFunction('document','auth','EMPLOYEE_AREAS','normalizePermissions','permissionPreset','fetch','confirm','localStorage','runSessionControl','createAuthenticatedAccessFetch','requestJsonWithDeadlineV1051',source)(dom.window.document,{currentUser:{uid:'owner',getIdToken:async()=> 'test'}},EMPLOYEE_AREAS,normalizePermissions,permissionPreset,async(url,opt)=>{if(opt.method==='POST')requests.push(JSON.parse(opt.body));return {ok:true,json:async()=>data};},()=>true,dom.window.localStorage,()=>{},options=>createAuthenticatedAccessFetch({...options,request:(...args)=>dom.window.fetch(...args)}),requestJsonWithDeadlineV1051);
 await api.load();return {dom,requests};
}
test('team security UI hides privilege forms and sync, sends only reduction fields on block',async()=>{
 const s=await team({teamMode:'security',canManage:false,canReduceAccess:true,rulesReady:true,sessionControlEnabled:true,members:[{uid:'worker',name:'Fictício',active:true,revision:2}],invites:[]}),doc=s.dom.window.document;
 assert.equal(doc.getElementById('team-editor').hidden,true);assert.equal(doc.getElementById('team-invites').hidden,true);const buttons=[...doc.querySelectorAll('#members button')];assert.deepEqual(buttons.map(b=>b.textContent),['Bloquear funcionário','Encerrar sessões']);await buttons[0].onclick();assert.deepEqual(s.requests,[{action:'member.block',uid:'worker',revision:2}]);
});
test('successful HTTP with missing policy does not replace cache with disabled default',async()=>{
 const cache=JSON.stringify({enabled:true,limits:{m3:2},revision:7}),s=pricing({cache,response:async()=>({ok:true,status:200,json:async()=>({empresaId:'tenant'})})});vm.runInContext('mountPricePolicyV710()',s.c);await tick();assert.equal(s.store.get('price_policy_v710'),cache);assert.equal(vm.runInContext('pricePolicyV710.revision',s.c),7);
});
test('readonly repricing entry points never touch documents, local storage or queue',()=>{
 const s=pricing({phase:'readonly'}),before=[...s.store];Object.defineProperty(s.c,'orcamento',{get(){throw Error('must not mutate readonly budget');}});Object.defineProperty(s.c,'carregamentos',{get(){throw Error('must not mutate readonly loads');}});vm.runInContext('repriceBudgetV710();repriceLoadsV710();adoptCurrentLoadPricingV730()',s.c);const previous=[{valor:99}];s.c.rows=previous;assert.equal(vm.runInContext('updatePricedRowsV710(rows,"test",false,rows)',s.c),previous);assert.deepEqual([...s.store],before);
});
