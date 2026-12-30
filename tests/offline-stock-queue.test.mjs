import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';
import {stockCostKey} from '../public/stock-purchase.mjs';
import {offlineSyncBatchesV794,acknowledgeOfflineBatchV794} from '../public/offline-sync-batches.mjs';
import {fixture,owner,loadRoot,stockRoot,movements,stockCount} from './helpers/offline-stock-reconciliation-fixture.mjs';
import {reconcileOfflinePiecesV1024} from '../Netlify/Funtions/lib/offline-stock-reconciliation.mjs';
import {setup} from './helpers/offline-stock-queue-fixture.mjs';
test('offline 10/12 saves only one durable command; reconnect performs adjustment and acknowledges it',async()=>{
 const s=setup();await s.queueLoad();assert.equal(s.queue.length,1);assert.equal(s.queue[0].modo,'reconcile-stock-v1025');assert.equal(s.calls.api,0);assert.equal(stockCount(s.backend),10);assert.equal(movements(s.backend).length,0);assert(s.calls.alerts.at(-1).includes('neste aparelho'));
 const id=s.queue[0].id;await s.queueLoad();assert.equal(s.queue.length,1);assert.equal(s.queue[0].id,id);assert.equal(s.calls.confirm,1);
 s.online(true);await s.sync();assert.equal(s.queue.length,0);assert.equal(stockCount(s.backend),0);assert.equal(movements(s.backend).find(row=>row.tipo==='ajuste').quantidade,2);assert.equal(s.calls.api,1);assert.equal(s.calls.batches,0);
});
test('restart retains the same operation id and never creates another conference',async()=>{
 const first=setup();await first.queueLoad();const id=first.queue[0].id;
 const second=setup({backend:first.backend,initial:first.queue});await second.queueLoad();assert.equal(second.queue.length,1);assert.equal(second.queue[0].id,id);assert.equal(second.calls.confirm,0);second.online(true);await second.sync();assert.equal(second.queue.length,0);assert.equal(stockCount(second.backend),0);
});
test('lost response retains command; replay after server confirmation writes nothing twice',async()=>{
 const s=setup();await s.queueLoad();s.online(true);s.c.loseResponse=true;await s.sync();assert.equal(s.queue.length,1);assert.equal(stockCount(s.backend),0);const writes=s.backend.writes.length;
 s.c.loseResponse=false;await s.sync();assert.equal(s.queue.length,0);assert.equal(s.backend.writes.length,writes);assert.equal(movements(s.backend).length,2);
});
test('draft operations are sent before reconciliation and never share its Firestore batch',async()=>{
 const backend=fixture(),draft=backend.records.get(loadRoot+'/line-0');const initial=[{nome:'sm2_carregamentos',id:'line-0',chave:'sm2_carregamentos|line-0',modo:'set',obj:draft,revisao:'draft'}];
 const s=setup({backend,initial});await s.queueLoad();s.online(true);await s.sync();assert.deepEqual(s.calls.order,['batch','reconcile']);assert.equal(s.queue.length,0);assert.equal(stockCount(backend),0);
});
test('persistence failure sends nothing and preserves the operation for recovery',async()=>{
 const s=setup({online:true});s.c.failFlush=true;await s.queueLoad();assert.equal(s.calls.api,0);assert.equal(s.queue.length,1);assert(s.calls.alerts.at(-1).includes('disk unavailable'));s.c.failFlush=false;await s.sync();assert.equal(s.queue.length,0);
});
test('a changed session or denied permission cannot dispatch or acknowledge another company command',async()=>{
 for(const type of ['company','permission']){const s=setup();await s.queueLoad();if(type==='company')s.c.empresaV456='other';else s.c.denied=true;s.online(true);await s.sync();assert.equal(s.calls.api,0);assert.equal(s.queue.length,1);assert.equal(stockCount(s.backend),10);}
});
test('legacy deduction queue is preserved instead of creating a second withdrawal',async()=>{
 const s=setup({initial:[{nome:'sm2_movimentos',id:'legacy',chave:'move|legacy',modo:'set',obj:{grupoCargaId:'load-0',tipo:'saida'},revisao:'old'}]});await s.queueLoad();assert.equal(s.queue.length,1);assert.equal(s.queue[0].id,'legacy');assert.equal(s.calls.api,0);assert(s.calls.alerts.at(-1).includes('baixa antiga'));
});
test('unsupported modalities remain in the existing flow; a corrupt stock command never becomes an SDK write',async()=>{
 const s=setup();assert.equal(s.c.supportsStockConferenceV1025(s.items()),true);assert.equal(s.c.supportsStockConferenceV1025(s.items().map(row=>({...row,tipoMedida:'m2'}))),false);
 const corrupt=setup({initial:[{nome:'wrong-collection',id:'bad',chave:'bad',modo:'reconcile-stock-v1025',obj:{companyId:'tenant',operationId:'bad'},revisao:'bad'}],online:true});await corrupt.sync();assert.equal(corrupt.calls.api,0);assert.equal(corrupt.calls.batches,0);assert.equal(corrupt.queue.length,1);
});
test('special operations are isolated and acknowledgement remains revision-safe',()=>{
 const normal={nome:'stock',id:'a',chave:'stock|a',modo:'set',revisao:'1'},command={nome:'__stock_reconciliation_v1025',id:'op',chave:'stock-command|x',modo:'reconcile-stock-v1025',revisao:'a'};
 const groups=offlineSyncBatchesV794([normal,command,{...normal,id:'b'}],'budgets');assert.equal(groups.length,3);assert.equal(groups[1].reconciliation,true);assert.equal(groups[1].operations.length,1);assert.equal(acknowledgeOfflineBatchV794([{...command,revisao:'b'}],[command]).length,1);
});

test('compiled confirmation button routes eligible loads to the durable queue before legacy shortage checks',async()=>{
 const s=setup(),html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8'),app=JSON.parse(html.match(/const TEMPLATE\s*=\s*("(?:\\.|[^"\\])*")/)[1]);
 const start=app.indexOf('async function conferirEDarBaixaCargaV388(grupoId){'),end=app.indexOf('  let apagandoCargaV781=',start);assert(start>=0&&end>start);
 s.c.itensGrupoCargaV388=()=>s.items();s.c.ehAdminCargaV388=()=>true;s.c.faltasSaldoCargaV390=()=>{throw Error('legacy shortage check must not run');};
 vm.runInContext(app.slice(start,end),s.c);await s.c.conferirEDarBaixaCargaV388('load-0');assert.equal(s.queue.length,1);assert.equal(s.calls.api,0);assert.equal(stockCount(s.backend),10);
 s.online(true);await s.sync();assert.equal(stockCount(s.backend),0);assert.equal(s.queue.length,0);
});
test('simultaneous clicks share one local physical-conference command',async()=>{const s=setup();await Promise.all([s.queueLoad(),s.queueLoad()]);assert.equal(s.queue.length,1);assert.equal(s.calls.confirm,1);});

test('server acknowledgement removes only unchanged summary lines and preserves edited or unrelated work',async()=>{
 const s=setup(),original=s.items()[0];s.c.STORAGE={lancamentos:'summary'};let saved;
 s.c.window.__v456Local.setItem=(key,value)=>{s.calls.cache.set(key,value);if(key==='summary')saved=JSON.parse(value);};
 const other={...original,id:'other',grupoCargaId:'another'},edited={...original,id:'edited',quantidade:14};
 s.c.lancamentos=[original,other,edited];await s.queueLoad();s.online(true);await s.sync();assert.equal(s.queue.length,0);assert.equal(s.c.lancamentos.length,2);assert.deepEqual(saved.map(row=>row.id),['other','edited']);
 for(const patch of [{quantidade:14},{valor:999},{dadosClienteCargaV407:{nome:'Cliente atualizado'}}]){
  const t=setup();t.c.STORAGE={lancamentos:'summary'};t.c.window.__v456Local.setItem=()=>{};t.c.lancamentos=t.items();await t.queueLoad();t.c.lancamentos=t.c.lancamentos.map(row=>({...row,...patch}));t.online(true);await t.sync();assert.equal(t.queue.length,0);assert.equal(t.c.lancamentos.length,1);for(const key of Object.keys(patch))assert.deepEqual(t.c.lancamentos[0][key],patch[key]);
 }
});
test('a pending deletion cannot be followed by a new reconciliation of the same stale load',async()=>{
 const s=setup({initial:[{nome:'sm2_carregamentos',id:'line-0',chave:'load|line-0',modo:'delete',revisao:'delete'}]});await s.queueLoad();assert.equal(s.queue.length,1);assert.equal(s.calls.api,0);assert(s.calls.alerts.at(-1).includes('exclusão pendente'));
});

test('lost connection after confirmation resumes the durable refresh phase without another business request',async()=>{
 const s=setup();await s.queueLoad();s.c.afterAPI=()=>s.online(false);s.online(true);await s.sync();assert.equal(s.queue.length,1);assert.equal(s.queue[0].modo,'refresh-stock-v1025');assert(s.queue[0].serverReceiptV1025);assert.equal(s.c.estoque1Lancamentos[0].quantidade,10);assert(s.c.window.__smStockPendingBadgeV1025('load-0').includes('confirmada no servidor'));
 const reboot=setup({backend:s.backend,initial:s.queue,online:true});await reboot.sync();assert.equal(reboot.queue.length,0);assert.equal(reboot.calls.api,0);assert.deepEqual(JSON.parse(reboot.calls.cache.get('estoque1_lancamentos_v1')),[]);
});
test('a refresh failure preserves a confirmed command and retries reads without repeating stock effects',async()=>{
 const s=setup();await s.queueLoad();s.c.failRefresh=true;s.online(true);await s.sync();assert.equal(s.queue.length,1);assert.equal(s.queue[0].modo,'refresh-stock-v1025');const writes=s.backend.writes.length;assert.equal(s.calls.api,1);s.c.failRefresh=false;await s.sync();assert.equal(s.queue.length,0);assert.equal(s.calls.api,1);assert.equal(s.backend.writes.length,writes);
});
test('session loss after server confirmation pauses refresh and resumes without a second stock deduction',async()=>{
 const s=setup();await s.queueLoad();const original=s.c.getDocFromServer;
 s.c.getDocFromServer=async()=>{throw Object.assign(Error('session rejected'),{sessionRequired:true});};s.online(true);await s.sync();
 assert.equal(s.queue.length,1);assert.equal(s.queue[0].modo,'refresh-stock-v1025');assert(s.queue[0].serverReceiptV1025);assert.equal(s.calls.api,1);
 const writes=s.backend.writes.length;s.c.getDocFromServer=original;s.c.AbortSignal=AbortSignal;s.c.authV456.currentUser.getIdToken=async force=>{assert.equal(force,true);return 'fresh';};s.c.fetch=async()=>({ok:true,json:async()=>({uid:'owner',empresaId:'tenant'})});
 await s.c.window.tentarEnviarPendenciasV794();assert.equal(s.queue.length,0);assert.equal(s.calls.api,1);assert.equal(s.backend.writes.length,writes);
});
test('stale cached stock is refreshed even when a later operation touches no remaining stock row',async()=>{
 const backend=fixture([10,2]),s=setup({backend});await backend.run(0);assert.equal(s.c.estoque1Lancamentos[0].quantidade,10);
 await s.c.queuePhysicalStockConferenceV1025('load-1',s.items().filter(row=>row.grupoCargaId==='load-1'));s.online(true);await s.sync();assert.equal(s.queue.length,0);assert(s.calls.reads.includes('sm2_estoque1/entry'));assert.deepEqual(JSON.parse(s.calls.cache.get('estoque1_lancamentos_v1')),[]);assert.equal(movements(backend).filter(row=>row.tipo==='ajuste').reduce((sum,row)=>sum+row.quantidade,0),2);
});

test('optional closed-source queue confirms on the server, refreshes a positive zero-piece pool and finishes without another deduction',async()=>{
 const backend=fixture([10],0),row=backend.records.get(loadRoot+'/line-0');Object.assign(row,{estoqueOrigem:'fechado1',espessura:2.5,largura:10,comprimento:3,volume:.075});
 const closed={id:'closed',madeiraId:'wood',madeira:'Madeira teste',tipoMedida:'m3',closedVolumeM3V1046:true,stockReconciliationProtectedV1025:true,espessura:2.5,largura:0,comprimento:3,quantidade:0,volume:2,estadoMadeira:'seca'};backend.records.set(stockRoot+'/closed',closed);
 const s=setup({backend});await s.queueLoad();assert.equal(s.queue.length,1);assert.equal(s.queue[0].obj.source,'estoque1');assert.equal(JSON.parse(s.queue[0].obj.lines[0].materialKey)[3],'fechado');assert.equal(closed.volume,2);
 s.online(true);await s.sync();assert.equal(s.queue.length,0);assert.equal(backend.records.get(stockRoot+'/closed').volume,1.925);assert.equal(backend.records.get(stockRoot+'/closed').quantidade,0);
 const cached=JSON.parse(s.calls.cache.get('estoque1_lancamentos_v1'));assert.equal(cached.find(row=>row.id==='closed').volume,1.925);assert.equal(movements(backend).filter(row=>row.tipo==='ajuste').length,0);const writes=backend.writes.length;await s.sync();assert.equal(backend.writes.length,writes);
});
