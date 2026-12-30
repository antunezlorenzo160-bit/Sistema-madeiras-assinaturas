import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';
import {closedStockOriginV1046,closedStockMatchesV1046,linearConferenceV744} from '../../public/linear-total.mjs';
import {stockCostKey} from '../../public/stock-purchase.mjs';
import {offlineSyncBatchesV794,acknowledgeOfflineBatchV794} from '../../public/offline-sync-batches.mjs';
import {fixture,owner,loadRoot,stockRoot} from './offline-stock-reconciliation-fixture.mjs';
import {reconcileOfflinePiecesV1024} from '../../Netlify/Funtions/lib/offline-stock-reconciliation.mjs';
const ui=readFileSync(new URL('../../ui/offline-stock-queue.js',import.meta.url),'utf8'),sender=readFileSync(new URL('../../ui/offline-sync-batches.js',import.meta.url),'utf8');
function setup({backend=fixture(),initial=[],online=false}={}){
 let queue=structuredClone(initial),connected=online,sequence=0;const calls={alerts:[],confirm:0,flush:0,api:0,batches:0,order:[],render:0,reads:[],cache:new Map()};
 const c={authV456:{currentUser:{uid:"owner"}},TextEncoder,Date,Number,Math,Set,Map,stockCostKey,closedStockOriginV1046,closedStockMatchesV1046,linearConferenceV744,ehMadeiraVerde:row=>row.estadoMadeira==='verde',crypto:{randomUUID:()=> 'queue-op-'+(++sequence)},empresaV456:'tenant',COL:{cargas:'sm2_carregamentos',estoque1:'sm2_estoque1',estoque2:'sm2_estoque2',madeiras:'sm2_madeiras',orcamento:'sm2_orcamento_itens'},estoque1Lancamentos:[...backend.records].filter(([path])=>path.startsWith(stockRoot+'/')).map(([,row])=>structuredClone(row)),estoque2Lancamentos:[],carregamentos:[...backend.records].filter(([path])=>path.startsWith(loadRoot+'/')).map(([,row])=>structuredClone(row)),window:{__smLoadDeductionJournal:{busy:false},__v456Local:{getItem:key=>calls.cache.get(key)||null,durable:true,setItem:(key,value)=>calls.cache.set(key,value),flush:async()=>{calls.flush++;if(c.failFlush)throw Error('disk unavailable');}}},parent:{__smOfflineDispatchPermit:async()=>{},__smEmployeeCollectionCan:()=>true,__smEmployeeCan:()=>!c.denied},
  employeeRequireLoadAdmin(){if(c.denied)throw Error('not owner');},exigirEscritaPlano(){},conexaoOnline:()=>connected,acessoPlanoAtual:()=>({write:true}),lotePacotesEmCurso:false,offlineOps:()=>queue,salvarOfflineOps:rows=>{queue=JSON.parse(JSON.stringify(rows));},alert:text=>calls.alerts.push(text),confirm:()=>true,renderCarregamentosV392:()=>calls.render++,atualizarFluxoCargaV388(){},atualizarStatusSync(){},marcarSyncErro(){},agendarAplicacaoV428(){},atualizarPendenciasCadastroV457(){},erroEnvioOfflineV792:null,erroCadastroSyncV457:'',offlineSyncBatchesV794,acknowledgeOfflineBatchV794,setTimeout:fn=>fn(),db:{},doc:(_,name,id)=>({name,id}),enviarOperacaoOrcamentoV705:async()=>{},
  financeRequestV722:async(input,range,endpoint)=>{
   calls.api++;calls.order.push('reconcile');assert.equal(input.localSummarySnapshotsV1025,undefined);assert.equal(endpoint,'company-offline-stock');assert.equal(input.action,'reconcile');const result=await reconcileOfflinePiecesV1024(backend.db,owner,input);
   if(c.afterAPI)c.afterAPI();if(c.loseResponse)throw Error('response lost');return {...result,empresaId:result.companyId};
  },
  serverReadWithDeadlineV792:fn=>fn(),getDocFromServer:async ref=>{
   calls.reads.push(ref.name+'/'+ref.id);
   if(c.failRefresh)throw Error('network failed after confirmation');
   if(!c.suppressWatch){
    c.estoque1Lancamentos=[...backend.records].filter(([path,row])=>path.startsWith(stockRoot+'/')&&!(row.stockReconciliationProtectedV1025&&row.quantidade===0&&row.volume===0)).map(([,row])=>structuredClone(row));
    c.carregamentos=[...backend.records].filter(([path])=>path.startsWith(loadRoot+'/')).map(([,row])=>structuredClone(row));
   }
   const path=`empresas/tenant/dados/${ref.name}/registros/${ref.id}`;return {exists:()=>backend.records.has(path),data:()=>structuredClone(backend.records.get(path))};
  },
  writeBatch:()=>{const staged=[];return {set:(ref,obj)=>staged.push({ref,obj}),delete:ref=>staged.push({ref,remove:true}),commit:async()=>{calls.batches++;calls.order.push('batch');for(const op of staged){const path=`empresas/tenant/dados/${op.ref.name}/registros/${op.ref.id}`;if(op.remove)backend.records.delete(path);else backend.records.set(path,structuredClone(op.obj));}}};}
 };
 c.fonteFisicaCargaV388=row=>{const origin=closedStockOriginV1046(row.estoqueOrigem);return {arr:origin?.stock==='estoque2'?c.estoque2Lancamentos:c.estoque1Lancamentos,verde:!!origin?.green,nome:origin?.stock||'estoque1'};};
 c.window.__smStockUIV1050={show:(gid,message,phase,details)=>{calls.alerts.push(message);calls.lastNotice={gid,message,phase,details};},confirm:async()=>{calls.confirm++;return c.confirm();},schedule(){}};
 vm.createContext(c);vm.runInContext(ui+'\n'+sender,c);
 const items=()=>[...backend.records].filter(([path])=>path.startsWith(loadRoot+'/')).map(([,row])=>structuredClone(row));
 return {c,calls,backend,items,get queue(){return queue;},online:value=>{connected=value;},sync:()=>c.sincronizarOfflineOps(),queueLoad:()=>c.queuePhysicalStockConferenceV1025('load-0',items())};
}

export {setup};
