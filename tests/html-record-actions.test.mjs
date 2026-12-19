import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import vm from 'node:vm';
import {applyHtmlRecordActionsV1021} from '../scripts/html-record-actions-build.mjs';
const require=createRequire(import.meta.url),JSDOM=process.env.SM_SELECT_JSDOM?require(process.env.SM_SELECT_JSDOM).JSDOM:null;
const raw=readFileSync(new URL('../public/index.html',import.meta.url),'utf8'),app=JSON.parse(raw.match(/const TEMPLATE\s*=\s*("(?:\\.|[^"\\])*")/)[1]);
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const actions=[...app.matchAll(/data-html-safe-record-id="\$\{(?:esc|escProd)\((m|o)\.id\)\}" (onclick|onchange)="([^"\n]*)"/g)];
const payloads=["order');window.__injected=1;//",`order" autofocus onfocus="window.__injected=1`,`</button><img src=x onerror="window.__injected=1">`,`ação & ' " < > \\ /`];
test('build covers 24 record actions, card identifier and PDF target and fails if source changes',()=>{
 assert.equal(actions.length,24);assert.equal(applyHtmlRecordActionsV1021(app),app);
 assert(!/\b(?:onclick|onchange)="[^"\n]*'\$\{(?:m|o)\.id\}'/.test(app));
 assert(app.includes('id="orcGuardado_${esc(o.id)}"'));
 assert(app.includes('data-html-safe-order-block="orcGuardado_${esc(o.id)}"'));
 assert.throws(()=>applyHtmlRecordActionsV1021('<html></html>'),/boundary changed|anchors changed/);
});
for(const payload of payloads)test('all record actions keep identifiers literal: '+payload,{skip:!JSDOM},async()=>{
 const dom=new JSDOM('',{runScripts:'outside-only'}),w=dom.window,ctx=dom.getInternalVMContext(),calls=[];
 Object.assign(w,{m:{id:payload},o:{id:payload},esc:escape,escProd:escape});
 for(const [attributes,,event,handler] of actions){
  const fn=handler.match(/^(\w+)\(/)?.[1];assert(fn,handler);
  let refreshed=0;w.renderTelaProducao=()=>{refreshed++;};
  w[fn]=(...args)=>{calls.push({fn,args});return Promise.resolve();};
  const tag=event==='onchange'?'input':'button';
  vm.runInContext('globalThis.testMarkup=`<'+tag+' '+attributes+' '+(tag==='input'?'value="7">':'>Ação</button>')+'`;',ctx);
  const host=w.document.createElement('div');host.innerHTML=w.testMarkup;
  const node=host.firstElementChild;assert.equal(host.children.length,1);assert.equal(node.dataset.htmlSafeRecordId,payload);
  assert.equal(host.querySelector('[onfocus],[onerror],[autofocus],script,img'),null);
  const previous=calls.length;
  await new w.Function('event',node.getAttribute(event)).call(node,new w.Event(event==='onchange'?'change':'click'));
  await Promise.resolve();assert.equal(calls.length,previous+1);assert.equal(calls.at(-1).fn,fn);assert.equal(calls.at(-1).args[0],payload);
  const urgency=handler.match(/,'(baixa|media|alta)'/);if(urgency)assert.equal(calls.at(-1).args[1],urgency[1]);
  if(event==='onchange')assert.equal(calls.at(-1).args[1],'7');
  assert.equal(refreshed,handler.includes('.then(')?1:0);assert.equal(w.__injected,undefined);
 }
 dom.window.close();
});
test('order PDF receives the exact card id and literal client name',{skip:!JSDOM},()=>{
 const dom=new JSDOM('',{runScripts:'outside-only'}),w=dom.window,ctx=dom.getInternalVMContext();
 const attributes=app.match(/data-html-safe-order-block="[^"\n]*" data-html-safe-order-pdf="[^"\n]*" onclick="[^"\n]*"/)[0];
 for(const id of payloads){
  const client=`Madeira d'água');window.__injected=1;// <img src=x onerror=alert(1)>`;
  Object.assign(w,{o:{id,cliente:client},esc:escape});let received;w.gerarPdfBloco=(block,title)=>{received={block,title};};
  vm.runInContext('globalThis.testMarkup=`<article id="orcGuardado_${esc(o.id)}"><button '+attributes+'>PDF</button></article>`;',ctx);
  const host=w.document.createElement('div');host.innerHTML=w.testMarkup;const button=host.querySelector('button');
  new w.Function('event',button.getAttribute('onclick')).call(button,new w.Event('click'));
  assert.equal(host.firstElementChild.id,'orcGuardado_'+id);assert.equal(received.block,host.firstElementChild.id);
  assert.equal(received.title,'Orçamento - '+client);assert.equal(w.__injected,undefined);assert.equal(host.querySelector('img,script,[onerror]'),null);
 }
 dom.window.close();
});
