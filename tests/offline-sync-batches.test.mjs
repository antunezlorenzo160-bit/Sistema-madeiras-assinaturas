import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';
import {offlineSyncBatchesV794,acknowledgeOfflineBatchV794,summarizeOfflineQueueV794} from '../public/offline-sync-batches.mjs';
import {applyOfflineSyncBatchesV794} from '../scripts/offline-sync-batches-build.mjs';
const op=(id,mode='set',name='loads')=>({chave:name+'|'+id,nome:name,id,modo:mode,obj:{id,quantidade:3,volume:0.144,grupoCargaId:'g'},revisao:'r1'});
function setup(rows,storage=new Map()){
 let queue=structuredClone(rows);const calls={batches:[],flushes:0,status:[],remaining:[],budgets:0},c={authV456:{currentUser:{uid:"owner"}},empresaV456:"tenant",TextEncoder,Date,setTimeout:fn=>fn(),window:{__v456Local:{getItem:key=>storage.get(key)||null,setItem:(key,value)=>storage.set(key,value),flush:async()=>{calls.flushes++;}}},offlineSyncBatchesV794,acknowledgeOfflineBatchV794,parent:{__smOfflineDispatchPermit:async()=>{},__smEmployeeCollectionCan:()=>true},COL:{orcamento:'budgets',madeiras:'woods'},acessoPlanoAtual:()=>({write:true}),lotePacotesEmCurso:false,conexaoOnline:()=>true,offlineOps:()=>queue,salvarOfflineOps:rows=>{queue=rows;calls.remaining.push(rows.length);},erroEnvioOfflineV792:null,erroCadastroSyncV457:'',atualizarStatusSync:(...a)=>calls.status.push(a),marcarSyncErro:(...a)=>calls.status.push(['erro',a[1]]),agendarAplicacaoV428(){},atualizarPendenciasCadastroV457(){},enviarOperacaoOrcamentoV705:async()=>{calls.budgets++;},db:{},doc:(_,name,id)=>({name,id}),writeBatch:()=>{const staged=[];return {set:(ref,obj,options)=>staged.push({mode:options?'merge':'set',ref,obj}),delete:ref=>staged.push({mode:'delete',ref}),commit:async()=>{if(c.beforeCommit)await c.beforeCommit(staged);calls.batches.push(staged);}};}};
 vm.createContext(c);vm.runInContext(readFileSync(new URL('../ui/offline-sync-batches.js',import.meta.url),'utf8'),c);return {c,calls,get queue(){return queue;},set queue(value){queue=value;}};
}
test('9671 operations use 97 bounded commits with durable per-batch acknowledgement and no per-record network write',async()=>{
 const rows=Array.from({length:9671},(_,i)=>op(String(i))),before=JSON.stringify(rows),s=setup(rows);await s.c.sincronizarOfflineOps();assert.equal(s.calls.batches.length,97);assert(s.calls.batches.every(b=>b.length<=100));assert.equal(s.calls.batches.flat().length,9671);assert.equal(s.queue.length,0);assert.equal(s.calls.remaining[0],9571);assert.equal(s.calls.remaining.at(-1),0);assert.equal(s.calls.flushes,98);assert.equal(JSON.stringify(rows),before);
});
test('budget upserts retain their transaction barrier and deletes/merges keep their original semantics',async()=>{
 const rows=[op('a'),op('quote','merge','budgets'),op('gone','delete'),op('patch','merge')],s=setup(rows);await s.c.sincronizarOfflineOps();assert.equal(s.calls.budgets,1);assert.equal(s.calls.batches.length,2);assert.deepEqual(s.calls.batches[1].map(o=>o.mode),['delete','merge']);assert.equal(s.queue.length,0);
});
test('rejected atomic batch keeps all operations and stops without automatic retry or clearing',async()=>{
 const s=setup(Array.from({length:250},(_,i)=>op(String(i))));let attempts=0;s.c.beforeCommit=()=>{attempts++;const error=Error('not allowed');error.code='permission-denied';throw error;};await s.c.sincronizarOfflineOps();assert.equal(attempts,1);assert.equal(s.queue.length,250);assert.equal(s.calls.remaining.length,0);assert.equal(s.c.erroEnvioOfflineV792.code,'permission-denied');assert(s.calls.status.some(a=>a[0]==='erro'));
});
test('new revision queued during commit is not acknowledged with the old snapshot and is sent afterwards',async()=>{
 const s=setup([op('a')]);let first=true;s.c.beforeCommit=()=>{if(first){first=false;s.queue=[{...op('a'),revisao:'r2',obj:{quantidade:8,volume:1}}];}};await s.c.sincronizarOfflineOps();assert.equal(s.calls.remaining[0],1);assert.equal(s.calls.batches.length,2);assert.equal(s.calls.batches[1][0].obj.quantidade,8);assert.equal(s.queue.length,0);
});
test('connection loss cannot acknowledge a wrapper commit that may only have queued locally',async()=>{
 const s=setup([op('a')]);let online=true;s.c.conexaoOnline=()=>online;s.c.beforeCommit=()=>{online=false;};await s.c.sincronizarOfflineOps();assert.equal(s.queue.length,1);assert.equal(s.calls.remaining.length,0);
});
test('session rejection pauses durably without clearing queue; another account cannot resume after reload',async()=>{
 const storage=new Map(),s=setup([op('pending')],storage);let attempts=0;
 s.c.beforeCommit=()=>{attempts++;throw Object.assign(Error('session rejected'),{sessionRequired:true});};await s.c.sincronizarOfflineOps();await s.c.sincronizarOfflineOps();assert.equal(attempts,1);assert.equal(s.queue.length,1);
 const other=setup(s.queue,storage);other.c.authV456.currentUser.uid='other';await other.c.window.tentarEnviarPendenciasV794();await other.c.sincronizarOfflineOps();assert.equal(other.calls.batches.length,0);assert.equal(other.queue.length,1);assert(other.calls.status.some(row=>/origina/.test(row[1])));
});
test('same account resumes only after forced token refresh and successful scoped server session check',async()=>{
 const s=setup([op('pending')]);s.c.window.__smPauseOfflineSessionV1028({uid:'owner',company:'tenant'});s.c.AbortSignal=AbortSignal;
 let checks=0;s.c.authV456.currentUser.getIdToken=async force=>{assert.equal(force,true);checks++;return 'fresh';};
 s.c.fetch=async()=>({ok:false,json:async()=>({error:'unavailable'})});await s.c.window.tentarEnviarPendenciasV794();assert.equal(s.queue.length,1);assert.equal(s.calls.batches.length,0);
 s.c.fetch=async(url,options)=>{assert.match(url,/company-session/);assert.equal(options.headers.Authorization,'Bearer fresh');return {ok:true,json:async()=>({uid:'owner',empresaId:'tenant'})};};await s.c.window.tentarEnviarPendenciasV794();assert.equal(checks,2);assert.equal(s.queue.length,0);assert.equal(s.calls.batches.length,1);
});
test('identity switch during commit preserves unacknowledged operations and binds the pause to original sender',async()=>{
 const s=setup([op('pending')]);s.c.beforeCommit=()=>{s.c.authV456.currentUser.uid='other';};await s.c.sincronizarOfflineOps();assert.equal(s.queue.length,1);assert.equal(s.calls.remaining.length,0);await s.c.sincronizarOfflineOps();assert.equal(s.calls.batches.length,1);
});
test('temporary failure does not require login; changed company or offline resume never clears pause',async()=>{
 const s=setup([op('pending')]);s.c.beforeCommit=()=>{throw Object.assign(Error('temporary service outage'),{status:503});};await s.c.sincronizarOfflineOps();s.c.beforeCommit=null;await s.c.sincronizarOfflineOps();assert.equal(s.queue.length,0);
 const t=setup([op('pending')]);t.c.window.__smPauseOfflineSessionV1028({uid:'owner',company:'tenant'});t.c.empresaV456='foreign';await t.c.window.tentarEnviarPendenciasV794();assert.equal(t.calls.batches.length,0);t.c.empresaV456='tenant';t.c.conexaoOnline=()=>false;await t.c.window.tentarEnviarPendenciasV794();assert.equal(t.queue.length,1);
});
test('late local storage initialization does not create a permanent invalid-session pause',async()=>{
 const s=setup([op('pending')]),local=s.c.window.__v456Local;delete s.c.window.__v456Local;await s.c.sincronizarOfflineOps();assert.equal(s.queue.length,1);assert.equal(s.calls.batches.length,0);s.c.window.__v456Local=local;await s.c.sincronizarOfflineOps();assert.equal(s.queue.length,0);
});
test('SDK permission denial consults server before distinguishing a blocked session from ordinary permission or service errors',async()=>{
 for(const status of [401,403,503]){
  const s=setup([op('pending')]);let tries=0,checks=0;s.c.AbortSignal=AbortSignal;s.c.authV456.currentUser.getIdToken=async()=> 'token';s.c.fetch=async()=>{checks++;return {status,json:async()=>({sessionRequired:status===401})};};
  s.c.beforeCommit=()=>{tries++;throw Object.assign(Error('denied'),{code:'permission-denied'});};await s.c.sincronizarOfflineOps();assert.equal(s.queue.length,1);assert.equal(checks,1);
  s.c.beforeCommit=null;await s.c.sincronizarOfflineOps();assert.equal(s.queue.length,status===401?1:0);assert.equal(tries,1);
 }
});
test('local flush failure before sending leaves queue intact and parallel attempts share one sender',async()=>{
 const s=setup([op('a')]);s.c.window.__v456Local.flush=async()=>{throw Error('disk failed');};await s.c.sincronizarOfflineOps();assert.equal(s.calls.batches.length,0);assert.equal(s.queue.length,1);
 const t=setup(Array.from({length:150},(_,i)=>op(String(i))));await Promise.all([t.c.sincronizarOfflineOps(),t.c.sincronizarOfflineOps()]);assert.equal(t.calls.batches.length,2);assert.equal(t.queue.length,0);
});
test('blocked collection is retained without committing, payload cap splits before server size limits, and diagnostics are read-only',async()=>{
 const s=setup([op('a')]);s.c.parent.__smEmployeeCollectionCan=()=>false;await s.c.sincronizarOfflineOps();assert.equal(s.queue.length,1);assert.equal(s.calls.batches.length,0);
 const rows=[op('a'),{...op('b'),obj:{note:'x'.repeat(1000)}}];assert.equal(offlineSyncBatchesV794(rows,'budgets',{maxBytes:1100}).length,2);assert.deepEqual(summarizeOfflineQueueV794([op('a'),op('b'),op('c','delete')]),[{collection:'loads',mode:'set',count:2},{collection:'loads',mode:'delete',count:1}]);assert.equal(acknowledgeOfflineBatchV794([{...op('a'),revisao:'r2'}],[op('a')]).length,1);
 const source="let offlineSyncPromiseV396=null;\nasync function sincronizarOfflineOps(){}\nwindow.addEventListener('online',()=>{});",built=applyOfflineSyncBatchesV794(source);assert.equal(applyOfflineSyncBatchesV794(built),built);assert.throws(()=>applyOfflineSyncBatchesV794('unknown'));
});
