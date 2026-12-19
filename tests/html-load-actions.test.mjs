import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';import {createRequire} from 'node:module';
import {applyHtmlLoadActionsV1022} from '../scripts/html-load-actions-build.mjs';
const require=createRequire(import.meta.url),JSDOM=process.env.SM_SELECT_JSDOM?require(process.env.SM_SELECT_JSDOM).JSDOM:null;
const raw=readFileSync(new URL('../public/index.html',import.meta.url),'utf8'),app=JSON.parse(raw.match(/const TEMPLATE\s*=\s*("(?:\\.|[^"\\])*")/)[1]);
const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const actions=[...app.matchAll(/((?:data-html-(?:click|change|input)-arg\d="[^"\n]*"\s+)+)(onclick|onchange|oninput)="([^"\n]*)"/g)];
test('40 actions are connected, idempotent, and old quoted interpolations are gone',()=>{
 assert.equal(actions.length,40);assert.equal(applyHtmlLoadActionsV1022(app),app);
 assert(!/\b(?:onclick|onchange|oninput)="[^"\n]*\\?'\$\{[^}]+\}\\?'/.test(app));
 assert.throws(()=>applyHtmlLoadActionsV1022('<html></html>'),/anchors changed/);
});
for(const payload of ["load');window.__injected=1;//",`load" autofocus onfocus="window.__injected=1`,`</button><img src=x onerror="window.__injected=1">`,`ação & ' " \\ /`])test('all load actions use literal identifiers: '+payload,{skip:!JSDOM},()=>{
 const dom=new JSDOM('',{runScripts:'outside-only'}),w=dom.window,ctx=dom.getInternalVMContext();
 const ids=[payload,'second'].join(',');Object.assign(w,{esc:escape,escProd:escape,x:{_ids:[payload,'second']},g:{ids:[payload,'second'],_ids:[payload,'second']},lote:{ids:[payload,'second']},o:{id:payload},ids,id:payload,pid:payload,gid:payload,gj:'WRONG_JS_ALIAS',gidjs:'WRONG_JS_ALIAS',prefix:'est1',estoquePlanilhaAtivo:'estoque1',campo:'aplainamento',tipo:'original',idx:3,n:2,k:1,primeiroPendente:2,ativo:true,cmdpLigado:true,indLigado:true,aplLigado:true});
 for(const [attributes,,event,handler] of actions){
  const fn=handler.replace(/^event\.stopPropagation\(\);/,'').match(/^(\w+)\(/)?.[1];assert(fn,handler);
  let received;w[fn]=(...args)=>{received=args;};
  vm.runInContext('globalThis.testMarkup=`<button '+attributes+'>Ação</button>`;',ctx);
  const host=w.document.createElement('div');host.innerHTML=w.testMarkup;assert.equal(host.children.length,1);
  const button=host.firstElementChild;assert.equal(host.querySelector('img,script,[onerror],[onfocus],[autofocus]'),null);
  new w.Function('event',button.getAttribute(event)).call(button,new w.Event('click'));
  assert(received,fn);assert.equal(w.__injected,undefined);assert(!received.includes('WRONG_JS_ALIAS'));
  if(fn==='abrirPecasLinhaV224')assert.equal(received[2],ids);
  if(fn==='alternarOpcaoOrc'){assert.equal(received[0],ids);assert.equal(received[2],false);}
  if(fn==='removerDoEstoqueLanc'){assert.equal(received[0],'est1');assert.equal(received[1],ids);}
  if(fn==='confirmarMadeiraSecaGrupo'){assert.equal(received[0],ids);assert.equal(received[1],'estoque1');}
  if(fn==='prepararMaterialProducaoNaCalculadora'){assert.equal(received[0],payload);assert.equal(received[1],2);}
  if(/Carga|Carregamento|Romaneio|Copia|salvarCliente|salvarTransporte|salvarAjustes/.test(fn)&&!['confirmarMadeiraSecaGrupo'].includes(fn))assert.equal(received[0],payload,fn);
 }
 dom.window.close();
});
test('commercial copy reindex updates data targets without changing static click code',{skip:!JSDOM},()=>{
 const dom=new JSDOM('<section id="v408-detalhe"><div class="v392-carga-card" data-v399-grupo="load"><div class="v400-copia-box" id="copiaFormV400_4"></div></div></section>',{runScripts:'outside-only'}),w=dom.window;
 Object.assign(w,{estadoCargasV408:{gid:'load',copia:true},romaneioSignatureV834:()=>1,orderDocCopyViewSignatureV837:()=>1,idCopiaPainelV400:i=>'copiaComercialCargaV400_'+i,mostrarCopiaV408(){},gerarCopiaComercialV400(){},pdfCopiaComercialV400(){}});
 w.eval(readFileSync(new URL('../ui/commercial-copy-stability.js',import.meta.url),'utf8'));
 const node=w.document.createElement('div');node.id='copiaComercialCargaV400_0';node.innerHTML='<button data-html-click-arg0="copiaComercialCargaV400_0" onclick="pdfCopiaComercialV400(this.dataset.htmlClickArg0)">PDF</button>';
 w.restoreCommercialCopyV837({gid:'load',signature:w.commercialCopySignatureV837('load'),node});
 const button=node.firstElementChild;assert.equal(node.id,'copiaComercialCargaV400_4');assert.equal(button.dataset.htmlClickArg0,node.id);assert.equal(button.getAttribute('onclick'),'pdfCopiaComercialV400(this.dataset.htmlClickArg0)');
 let received;w.pdfCopiaComercialV400=id=>{received=id;};new w.Function('event',button.getAttribute('onclick')).call(button,new w.Event('click'));assert.equal(received,node.id);dom.window.close();
});

test('financial form input and change handlers use original load data, never a generated JS fragment',{skip:!JSDOM},()=>{
 const dom=new JSDOM('',{runScripts:'outside-only'}),w=dom.window,ctx=dom.getInternalVMContext();
 Object.assign(w,{esc:escape,obterAjusteV403:()=>({desconto:0,tipoDesconto:'percentual',frete:0,outras:0}),subtotalDocumentoV403:()=>100,calcularFinanceiroV403:()=>({valido:true,subtotal:100,total:100}),idFormFinanceiroV403:(i,t)=>'finance-'+t+'-'+i,gidJsV392:()=> 'WRONG_JS_ALIAS',moeda:String});
 const start=app.indexOf('function formularioFinanceiroHtmlV403('),end=app.indexOf('async function salvarAjustesFinanceirosV403(',start);assert(start>=0&&end>start);
 vm.runInContext(app.slice(start,end),ctx);
 for(const gid of ["load');window.__injected=1;//",`load" onmouseover="window.__injected=1`,`load & <img src=x onerror=alert(1)>`])for(const tipo of ['original','copia']){
  const host=w.document.createElement('div');host.innerHTML=w.formularioFinanceiroHtmlV403(gid,3,tipo,[]);
  assert.equal(host.querySelector('img,script,[onmouseover],[onerror]'),null);
  const controls=host.querySelectorAll('input[oninput],select[onchange]');assert.equal(controls.length,4);
  for(const control of controls){
   let received;w.atualizarPreviewV403=(...args)=>{received=args;};
   new w.Function('event',control.getAttribute(control.tagName==='SELECT'?'onchange':'oninput')).call(control,new w.Event('input'));
   assert.deepEqual(received,[gid,3,tipo]);assert.equal(w.__injected,undefined);
  }
 }
 dom.window.close();
});
