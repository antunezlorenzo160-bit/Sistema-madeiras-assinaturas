import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';import {offlineSyncBatchesV794,acknowledgeOfflineBatchV794} from '../public/offline-sync-batches.mjs';import {applyLaunchSyncV902} from '../scripts/launch-sync-build.mjs';
const source=readFileSync(new URL('../ui/offline-sync-batches.js',import.meta.url),'utf8');
function setup(){
 let now=10000,seq=0,queue=[],online=true;const timers=new Map(),events={},calls={commits:[],flushes:0,status:[]};
 const op=(id,revision='1')=>({chave:'loads|'+id,nome:'loads',id,modo:'set',obj:{id,volume:.03},revisao:revision});
 const c={empresaV456:"tenant",authV456:{currentUser:{uid:"owner"}},console,TextEncoder,Date:{now:()=>now},setTimeout:(fn,delay)=>{const id=++seq;timers.set(id,{fn,at:now+delay});return id;},clearTimeout:id=>timers.delete(id),window:{__v456Local:{getItem:()=>null,flush:async()=>{calls.flushes++;}}},document:{hidden:false,addEventListener:(name,fn)=>events[name]=fn},offlineSyncBatchesV794,acknowledgeOfflineBatchV794,COL:{orcamento:'budgets',madeiras:'woods'},parent:{__smOfflineDispatchPermit:async()=>{},__smEmployeeCollectionCan:()=>true},acessoPlanoAtual:()=>({write:true}),lotePacotesEmCurso:false,conexaoOnline:()=>online,offlineOps:()=>queue,salvarOfflineOps:value=>{queue=value;},erroEnvioOfflineV792:null,erroCadastroSyncV457:'',atualizarStatusSync:(...args)=>calls.status.push(args),marcarSyncErro(){},atualizarPendenciasCadastroV457(){},agendarAplicacaoV428(){},enviarOperacaoOrcamentoV705:async()=>{},db:{},doc:(_,name,id)=>({name,id}),writeBatch:()=>{const staged=[];return {set:(ref,obj)=>staged.push({ref,obj}),delete:ref=>staged.push({ref}),commit:async()=>{calls.commits.push(staged);if(c.gate)await c.gate();}};}};
 vm.createContext(c);vm.runInContext(source,c);
 const settle=async()=>{for(let i=0;i<30;i++)await Promise.resolve();};
 return {c,calls,events,timers,get queue(){return queue;},set online(value){online=value;},add(id,revision){const next=op(id,revision);queue=queue.filter(x=>x.chave!==next.chave);queue.push(next);c.agendarSyncLancamentoV902();},async tick(ms){const end=now+ms;await settle();for(let safety=0;safety<1000;safety++){const due=[...timers].filter(([,t])=>t.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!due)break;now=due[1].at;timers.delete(due[0]);due[1].fn();await settle();}now=end;await settle();}};
}
test('five already-local pieces send in one batch after 1500ms idle, never one request per launch',async()=>{
 const s=setup();for(let i=0;i<5;i++){s.add('r'+i);assert.equal(s.queue.length,i+1);await s.tick(200);assert.equal(s.calls.commits.length,0);}
 await s.tick(1299);assert.equal(s.calls.commits.length,0);await s.tick(1);assert.equal(s.calls.commits.length,1);assert.equal(s.calls.commits[0].length,5);assert.equal(s.queue.length,0);assert.equal(s.timers.size,0);
});
test('continuous entry sends bounded groups after at most 6 seconds instead of starving the queue',async()=>{
 const s=setup();for(let i=0;i<16;i++){s.add('r'+i);await s.tick(500);}
 assert.equal(s.calls.commits.length,1);assert.equal(s.calls.commits[0].length,12);assert.equal(s.queue.length,4);await s.tick(1500);assert.equal(s.calls.commits.length,2);assert.equal(s.calls.commits[1].length,4);
});
test('explicit send on save/close cancels the delayed timer and sends immediately',async()=>{
 const s=setup();s.add('r');const p=s.c.sincronizarOfflineOps();await s.tick(0);await p;assert.equal(s.queue.length,0);assert.equal(s.calls.commits.length,1);await s.tick(6000);assert.equal(s.calls.commits.length,1);
});
test('new input during an in-flight batch preserves the new revision and waits for the next quiet period',async()=>{
 const s=setup();let finish;s.c.gate=()=>new Promise(resolve=>finish=resolve);s.add('r','1');await s.tick(1500);assert.equal(s.calls.commits.length,1);s.add('r','2');finish();s.c.gate=null;await s.tick(0);assert.equal(s.queue.length,1);assert.equal(s.queue[0].revisao,'2');assert.notEqual(s.calls.status.at(-1)[0],'ok');await s.tick(1500);assert.equal(s.calls.commits.length,2);assert.equal(s.queue.length,0);
});
test('offline timeout retains queue; reconnect/manual send delivers it and backgrounding flushes early',async()=>{
 const s=setup();s.online=false;s.add('r');await s.tick(1500);assert.equal(s.calls.commits.length,0);assert.equal(s.queue.length,1);s.online=true;const p=s.c.sincronizarOfflineOps();await s.tick(0);await p;assert.equal(s.queue.length,0);
 const t=setup();t.add('r');t.c.document.hidden=true;t.events.visibilitychange();await t.tick(0);assert.equal(t.calls.commits.length,1);assert.equal(t.queue.length,0);
});
test('generated entry paths use the scheduler while save/close and manual sends remain immediate',()=>{
 const raw=readFileSync(new URL('../public/index.html',import.meta.url),'utf8'),app=JSON.parse(raw.match(/const TEMPLATE\s*=\s*("(?:\\.|[^"\\])*")/)[1]);assert.equal(applyLaunchSyncV902(app),app);
 const scope=(a,b)=>app.slice(app.indexOf(a),app.indexOf(b,app.indexOf(a)+a.length));
 assert(!scope('async function lancar(){','// O número digitado').includes('sincronizarOfflineOps().catch'));
 assert(scope('  async function salvarPreCargaSemBaixaV388(','  salvarCargaComBaixa=').includes('agendarSyncLancamentoV902();'));
 assert(scope('  function guardarCarregamentoMontagemV594(','  async function fecharCarregamentoV388(').includes('sincronizarOfflineOps().catch'));
 assert(scope('  async function fecharCarregamentoV388(','  function fonteFisicaCargaV388(').includes('sincronizarOfflineOps().catch'));
 assert(app.includes('await offlineSessionResumeV1028();return await sincronizarOfflineOps();'));
});

test('typing the next measurement postpones automatic send, without modifying the already-saved queue',async()=>{
 const s=setup();s.add('r');await s.tick(1000);s.events.input({target:{closest:()=>({})}});await s.tick(1000);assert.equal(s.calls.commits.length,0);assert.equal(s.queue.length,1);await s.tick(500);assert.equal(s.calls.commits.length,1);assert.equal(s.queue.length,0);
});
