import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';import {JSDOM} from 'jsdom';
import {functionsOf,templateOf} from '../scripts/lib/html-security-audit.mjs';import {setup} from './helpers/offline-stock-queue-fixture.mjs';import {fixture,stockRoot,loadRoot,movements} from './helpers/offline-stock-reconciliation-fixture.mjs';
function closedSetup(quantities=[20,1],balance=.1,options={}){
 const backend=fixture(quantities,0);for(const [path,row]of backend.records)if(path.startsWith(loadRoot+'/'))Object.assign(row,{estoqueOrigem:'fechado1',espessura:2.5,largura:10,comprimento:3,volume:row.quantidade*.0075});
 const pool={id:'closed',madeiraId:'wood',madeira:'Madeira teste',tipoMedida:'m3',closedVolumeM3V1046:true,stockReconciliationProtectedV1025:true,espessura:2.5,largura:0,comprimento:3,quantidade:0,volume:balance,estadoMadeira:'seca'};
 backend.records.set(stockRoot+'/closed',pool);backend.records.set(stockRoot+'/normal',{...pool,id:'normal',closedVolumeM3V1046:false,largura:10,quantidade:10,volume:.075});
 const s=setup({backend,...options});s.load=gid=>s.c.queuePhysicalStockConferenceV1025(gid,s.items().filter(row=>row.grupoCargaId===gid));return s;
}
function attachDOM(s){const dom=new JSDOM('<button data-html-click-arg0="load-0" onclick="conferirEDarBaixaCargaV388(this.dataset.htmlClickArg0)">Dar baixa</button>');s.c.document=dom.window.document;s.c.queueMicrotask=queueMicrotask;vm.runInContext(readFileSync(new URL('../ui/stock-conference-feedback.js',import.meta.url),'utf8'),s.c);return dom.window.document;}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
test('DOM confirmation works without native confirm; cancel and Escape create no intent or stock writes',async()=>{
 for(const mode of ['cancel','escape']){const s=setup({online:true}),doc=attachDOM(s);s.c.confirm=()=>{throw Error('native dialog forbidden');};const pending=s.queueLoad();assert(doc.querySelector('dialog[open]'));assert.equal(s.queue.length,0);if(mode==='cancel')doc.querySelector('dialog button[type=button]').click();else doc.querySelector('dialog').dispatchEvent(new doc.defaultView.Event('cancel',{cancelable:true}));await pending;assert.equal(s.queue.length,0);assert.equal(s.calls.api,0);assert.match(doc.querySelector('#stockConferenceNoticeV1050').textContent,/cancelada/);assert.match(doc.querySelector('[data-stock-notice-v1050]').textContent,/cancelada/);}
});
test('DOM accept, duplicate click and hanging local flush show progress with exactly one intent',async()=>{
 const s=setup(),doc=attachDOM(s);s.c.confirm=()=>{throw Error('native dialog forbidden');};let release;s.c.window.__v456Local.flush=()=>new Promise(resolve=>release=resolve);
 const pending=s.queueLoad();await s.queueLoad();assert.equal(doc.querySelectorAll('dialog').length,1);doc.querySelector('dialog form').dispatchEvent(new doc.defaultView.Event('submit',{cancelable:true}));await tick();assert.equal(s.queue.length,1);assert.match(doc.querySelector('#stockConferenceNoticeV1050').textContent,/Gravando/);release();await pending;assert.equal(s.queue.length,1);assert.equal(s.calls.api,0);assert.match(doc.querySelector('#stockConferenceNoticeV1050').textContent,/sem conexão|Sem conexão/);
});
test('0.150m3 is visibly refused locally; 0.0075m3 consumes only closed balance, once',async()=>{
 const s=closedSetup();await s.load('load-0');assert.match(s.calls.lastNotice.message,/insuficiente.*0,1000.*0,1500/);assert.equal(s.queue.length,0);assert.equal(s.calls.confirm,0);assert.equal(s.backend.writes.length,0);
 await s.load('load-1');const id=s.queue[0].id;s.online(true);await s.sync();assert.equal(s.queue.length,0);assert.equal(s.backend.records.get(stockRoot+'/closed').volume,.0925);assert.equal(s.backend.records.get(stockRoot+'/normal').volume,.075);assert.equal(movements(s.backend).filter(row=>row.tipo==='saida').length,1);const writes=s.backend.writes.length;await s.sync();assert.equal(s.backend.writes.length,writes);assert.equal(s.calls.api,1);assert(id);
});
test('23 timed-out earlier operations are preserved in order; retry reuses stock intent and withdraws once',async()=>{
 const initial=Array.from({length:23},(_,i)=>({nome:'sm2_madeiras',id:'draft-'+i,chave:'draft|'+i,modo:'set',obj:{id:'draft-'+i},revisao:'1'}));const s=closedSetup([1],.1,{initial,online:true});const original=s.c.writeBatch; s.c.writeBatch=()=>({set(){},delete(){},commit:async()=>{throw Object.assign(Error('deadline'),{name:'TimeoutError',code:23});}});
 await s.load('load-0');assert.equal(s.queue.length,24);assert.deepEqual(s.queue.slice(0,23),initial);assert.equal(s.calls.api,0);assert.match(s.calls.lastNotice.message,/pendência anterior.*Tempo esgotado/);assert.match(s.calls.lastNotice.message,/24 pendência/);const id=s.queue.at(-1).id;
 s.c.writeBatch=original;await s.c.window.__smRetryStockConferenceV1050('load-0');assert.equal(s.queue.length,0);assert.equal(s.calls.api,1);assert.equal(s.backend.records.get(stockRoot+'/closed').volume,.0925);assert.equal(s.calls.lastNotice.phase,'success');assert.equal(s.calls.confirm,1);assert(id);
});
test('server shortage with stale local cache retains refused intent and permits later valid conference',async()=>{
 const s=closedSetup([20,1],.2);s.c.offlineOps=()=>JSON.parse(JSON.stringify(s.queue));await s.load('load-0');await s.load('load-1');assert.equal(s.queue.length,2);const rejected=structuredClone(s.queue[0]);s.backend.records.get(stockRoot+'/closed').volume=.1;s.online(true);await s.sync();
 assert.equal(s.queue.length,1);assert.equal(s.queue[0].id,rejected.id);assert.deepEqual(s.queue[0].obj,rejected.obj);assert.equal(s.queue[0].closedStockRefusalV1050.status,409);assert.equal(s.backend.records.get(stockRoot+'/closed').volume,.0925);assert.equal(s.backend.records.get(loadRoot+'/line-0').cargaStatus,'aguardando_conferencia');assert.equal(s.backend.records.get(loadRoot+'/line-1').cargaStatus,'concluido');assert.equal(s.calls.api,2);
 const calls=s.calls.api;await s.sync();assert.equal(s.calls.api,calls);await s.c.window.__smRetryStockConferenceV1050('load-0');assert.equal(s.calls.api,calls);assert(s.queue[0].closedStockRefusalV1050);assert.match(s.calls.lastNotice.message,/insuficiente/);
 const restarted=setup({backend:s.backend,initial:s.queue,online:true});await restarted.sync();assert.equal(restarted.calls.api,0);assert.equal(restarted.queue.length,1);
});
test('unknown response, auth, rate and unrelated conflict never become a held shortage or bypass FIFO',async()=>{
 for(const error of [Object.assign(Error('deadline'),{name:'TimeoutError',code:23}),Object.assign(Error('permission'),{status:403}),Object.assign(Error('different conflict'),{status:409}),Object.assign(Error('rate'),{status:429})]){
  const s=closedSetup([1,1]);await s.load('load-0');await s.load('load-1');const original=JSON.stringify(s.queue);let calls=0;s.c.financeRequestV722=async()=>{calls++;throw error;};s.online(true);await s.sync();assert.equal(calls,1);assert.equal(JSON.stringify(s.queue),original);assert.equal(s.queue.some(op=>op.closedStockRefusalV1050),false);assert.equal(s.backend.writes.length,0);
 }
});
test('failure persisting a known refusal stops following operations and retains both original intents',async()=>{
 const s=closedSetup([20,1],.2);await s.load('load-0');await s.load('load-1');s.backend.records.get(stockRoot+'/closed').volume=.1;let flush=0;const before=JSON.stringify(s.queue),old=s.c.window.__v456Local.flush;s.c.window.__v456Local.flush=async()=>{if(++flush===2)throw Error('disk refusal');return old();};s.online(true);await s.sync();assert.equal(s.calls.api,1);assert.equal(s.queue.length,2);assert.equal(JSON.stringify(s.queue),before);assert.equal(s.backend.writes.length,0);
});

test('both compiled Dar baixa entry points reach the DOM confirmation and cancel without writes',async()=>{
 const functions=functionsOf(templateOf(readFileSync(new URL('../public/index.html',import.meta.url),'utf8')));
 for(const name of ['conferirEDarBaixaCargaV388','darBaixaCargaPelaPlanilhaV392']){const s=closedSetup([1]),doc=attachDOM(s);s.c.itensGrupoCargaV388=()=>s.items();vm.runInContext(functions.get('conferirEDarBaixaCargaV388')+'\n'+functions.get('darBaixaCargaPelaPlanilhaV392'),s.c);s.c.window.conferirEDarBaixaCargaV388=s.c.conferirEDarBaixaCargaV388;const pending=s.c[name]('load-0');assert(doc.querySelector('dialog[open]'));doc.querySelector('dialog button').click();await pending;assert.equal(s.queue.length,0);assert.equal(s.calls.api,0);}
});
test('a refused intent can only be re-evaluated explicitly, with consent and the same id',async()=>{
 const s=closedSetup([20],.2);await s.load('load-0');const id=s.queue[0].id;s.backend.records.get(stockRoot+'/closed').volume=.1;s.online(true);await s.sync();assert(s.queue[0].closedStockRefusalV1050);
 s.backend.records.get(stockRoot+'/closed').volume=.2;s.c.estoque1Lancamentos.find(row=>row.id==='closed').volume=.2;s.c.confirm=()=>false;await s.c.window.__smRetryStockConferenceV1050('load-0');assert(s.queue[0].closedStockRefusalV1050);assert.equal(s.calls.api,1);
 s.c.confirm=()=>true;await s.c.window.__smRetryStockConferenceV1050('load-0');assert.equal(s.queue.length,0);assert.equal(s.backend.records.get(stockRoot+'/closed').volume,.05);assert.equal(s.calls.api,2);assert(id);
});
