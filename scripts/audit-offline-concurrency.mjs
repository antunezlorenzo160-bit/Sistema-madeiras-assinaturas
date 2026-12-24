// Read-only diagnostic: real offline sender, two independent clients and an in-memory server.
// No Firebase SDK, credentials, HTTP requests or real records are used.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {offlineSyncBatchesV794,acknowledgeOfflineBatchV794} from '../public/offline-sync-batches.mjs';
const sender=readFileSync(new URL('../ui/offline-sync-batches.js',import.meta.url),'utf8');
const stock='sm2_estoque1',loads='sm2_carregamentos',moves='sm2_movimentos';
const key=(name,id)=>name+'/'+id;
const operation=(name,id,obj,revision)=>({nome:name,id,chave:name+'|'+id,modo:'set',obj,revisao:revision,criadoEm:1});
function device(server,initial){
 let queue=structuredClone(initial),online=true,commits=0;
 const history=[];
 const c={TextEncoder,Date,setTimeout:fn=>fn(),window:{__v456Local:{getItem:()=>null,flush:async()=>{}}},parent:{__smOfflineDispatchPermit:async()=>{},__smEmployeeCollectionCan:()=>true},offlineSyncBatchesV794,acknowledgeOfflineBatchV794,
  COL:{orcamento:'sm2_orcamentos_guardados',madeiras:'sm2_madeiras'},acessoPlanoAtual:()=>({write:true}),lotePacotesEmCurso:false,conexaoOnline:()=>online,
  offlineOps:()=>queue,salvarOfflineOps:rows=>{queue=rows;},erroEnvioOfflineV792:null,erroCadastroSyncV457:'',atualizarStatusSync:(...s)=>history.push(s),marcarSyncErro(){},agendarAplicacaoV428(){},atualizarPendenciasCadastroV457(){},enviarOperacaoOrcamentoV705:async()=>{throw Error('Unexpected budget operation');},db:{},doc:(_,name,id)=>({name,id}),
  writeBatch:()=>{const staged=[];return {set:(ref,data,options)=>staged.push({ref,data,merge:options?.merge}),delete:ref=>staged.push({ref,remove:true}),commit:async()=>{
   commits++;if(c.beforeCommit)await c.beforeCommit(commits);
   const next=new Map(server);
   for(const op of staged){const path=key(op.ref.name,op.ref.id);if(op.remove)next.delete(path);else next.set(path,structuredClone(op.merge?{...next.get(path),...op.data}:op.data));}
   server.clear();for(const [path,value] of next)server.set(path,value);
   if(c.afterCommit)await c.afterCommit(commits);
  }};}
 };
 vm.createContext(c);vm.runInContext(sender,c);
 return {sync:()=>c.sincronizarOfflineOps(),context:c,online:value=>{online=value;},get pending(){return queue.length;},get commits(){return commits;},history};
}
const order=(id,remaining,quantity)=>[
 operation(stock,'entry',{id:'entry',quantidade:remaining},id+'-stock'),
 operation(loads,id,{id,quantidade:quantity,cargaStatus:'concluido'},id+'-load'),
 operation(moves,id,{id,quantidade:quantity,tipo:'saida'},id+'-move')
];
async function simultaneousSales(){
 const server=new Map([[key(stock,'entry'),{id:'entry',quantidade:10}]]);
 const a=device(server,order('A',4,6)),b=device(server,order('B',4,6));
 await a.sync();await b.sync();
 const sold=[...server].filter(([path])=>path.startsWith(loads+'/')).reduce((sum,[,row])=>sum+row.quantidade,0);
 const remaining=server.get(key(stock,'entry')).quantidade;
 assert.equal(sold,12);assert.equal(remaining,4);assert.equal(a.pending+b.pending,0);
 return {initialStock:10,confirmedQuantity:sold,storedStock:remaining,arithmeticStock:10-sold,pendingOperations:a.pending+b.pending,detected:sold+remaining!==10};
}
async function replayAfterLostAcknowledgement(){
 const server=new Map([[key(stock,'entry'),{id:'entry',quantidade:10}]]),a=device(server,order('A',4,6));
 a.context.afterCommit=()=>a.online(false);await a.sync();assert.equal(a.pending,3);
 const b=device(server,order('B',2,2));await b.sync();assert.equal(server.get(key(stock,'entry')).quantidade,2);
 a.context.afterCommit=null;a.online(true);await a.sync();
 const remaining=server.get(key(stock,'entry')).quantidade;assert.equal(remaining,4);
 return {stockBeforeReplay:2,stockAfterReplay:remaining,expectedStock:2,detected:remaining!==2};
}
async function partialLogicalOperation(){
 const server=new Map([[key(stock,'entry'),{id:'entry',quantidade:10}]]);
 const operations=[operation(stock,'entry',{id:'entry',quantidade:4},'stock')];
 for(let i=0;i<99;i++)operations.push(operation(moves,'part-'+i,{id:'part-'+i},'move-'+i));
 operations.push(operation(loads,'A',{id:'A',quantidade:6,cargaStatus:'concluido'},'load'));
 const a=device(server,operations);a.context.beforeCommit=attempt=>{if(attempt===2)throw Object.assign(Error('Simulated second batch failure'),{code:'unavailable'});};
 await a.sync();const stockChanged=server.get(key(stock,'entry')).quantidade===4,loadConfirmed=server.has(key(loads,'A'));
 assert(stockChanged);assert.equal(loadConfirmed,false);assert.equal(a.pending,1);
 return {logicalOperationWrites:101,stockChanged,loadConfirmed,pendingOperations:a.pending,detected:stockChanged&&!loadConfirmed};
}
const report={readOnly:true,simulated:true,scenarios:{simultaneousSales:await simultaneousSales(),lostAcknowledgement:await replayAfterLostAcknowledgement(),partialOperation:await partialLogicalOperation()}};
console.log(JSON.stringify(report,null,2));
// A finding is an unsuccessful safety gate, never a claim that concurrency passed.
if(Object.values(report.scenarios).some(s=>s.detected))process.exitCode=1;
