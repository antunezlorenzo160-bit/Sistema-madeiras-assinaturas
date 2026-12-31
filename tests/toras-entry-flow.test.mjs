import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';import {randomUUID} from 'node:crypto';import {JSDOM} from 'jsdom';
import {iniciarCubagemToras,volumeToras,chaveEspecieToras,instalarAtalhosToras,prepararProximaToraV1048} from '../public/toras.mjs';
import {normalizeLogPurchaseV756,groupLogPurchaseLinesV756} from '../public/log-purchase.mjs';import {financeCents} from '../public/company-finance.mjs';import {normalizePurchasePaymentV757,purchasePaymentCentsV758,purchasePaidCentsV757} from '../public/purchase-payments.mjs';
const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8'),tick=()=>new Promise(setImmediate);
function fixture(purchase=false,mobile=false){
 const dom=new JSDOM('<body><button id="btnCubagemToras">Cubagem</button></body>',{url:'https://test.invalid/'}),doc=dom.window.document,store=new Map([['cubagem_toras_precos_v1',JSON.stringify({base:100,especies:[]})]]),network=[],sync=[];
 dom.window.matchMedia=q=>({matches:q.includes('pointer')?mobile:!mobile});dom.window.innerWidth=mobile?390:1200;dom.window.HTMLDialogElement.prototype.showModal=function(){this.open=true;};dom.window.HTMLDialogElement.prototype.close=function(){this.open=false;};
 let failStore=false;const storage={durable:true,getItem:k=>store.get(k)||null,setItem:(k,v)=>{if(failStore)throw Error('Sem espaço');store.set(k,String(v));}};dom.window.__v456Local=storage;
 const c=vm.createContext({document:doc,window:dom.window,parent:{__smEmployeeMember:()=>({papel:'admin'})},empresaV456:'tenant',crypto:{randomUUID},Date,URLSearchParams,AbortSignal,navigator:{onLine:false},normalizePurchasePaymentV757,purchasePaymentCentsV758,purchasePaidCentsV757,financeCents,normalizeLogPurchaseV756,groupLogPurchaseLinesV756,volumeToras,chaveEspecieToras,instalarAtalhosToras,prepararProximaToraV1048,esc:x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),num4:n=>Number(n).toFixed(4),finMoneyV722:n=>(n/100).toFixed(2),fetch:async(...args)=>{network.push(args);throw Error('No network in fixture');},authV456:{currentUser:null},confirm:()=>true});
 vm.runInContext(read('ui/purchase-payments.js').split('let purchaseAccountsStateV757')[0]+'\n'+read('ui/log-purchase.js'),c);
 iniciarCubagemToras({document:doc,storage,gravarLinha:(id,row)=>sync.push({id,row}),montarCompras:purchase?c.mountLogPurchaseV756:undefined});doc.getElementById('btnCubagemToras').click();if(purchase)doc.getElementById('lpShowV756').click();
 const ids=purchase?{species:'lpSpeciesV756',diameter:'lpDiameterV756',length:'lpLengthV756',quantity:'lpQuantityV756',formula:'lpFormulaV786',price:'lpUnitV756',form:'lpFormV756'}:{species:'toraEspecie',diameter:'toraDiametro',length:'toraComprimento',quantity:'toraQuantidade',formula:'toraFormulaV786',form:'formToras'};
 const el=key=>doc.getElementById(ids[key]||key);el('species').value='Madeira fictícia';el('diameter').value='30';el('length').value='4';el('quantity').value='7';el('formula').value='diametro_quadrado';if(purchase)el('price').value='1000';else el('toraCobrar').checked=true;
 const launch=()=>el('form').querySelector('button[type="submit"]').click();
 const press=(key,button)=>{el(key).focus();el(key).dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:button,bubbles:true,cancelable:true}));};
 const rows=()=>purchase?JSON.parse(store.get('log_purchase_v756:tenant')||'{"lines":[]}').lines:JSON.parse(store.get('cubagem_toras_ponta_fina_v1')||'[]');
 return {dom,doc,c,store,el,launch,press,rows,network,sync,failStore:()=>failStore=true};
}
for(const purchase of [false,true])for(const mobile of [false,true])test((purchase?'purchase':'cubage/labour')+' repeated launches reset diameter/quantity and preserve measures, method and price on '+(mobile?'mobile':'desktop'),async()=>{
 const s=fixture(purchase,mobile);try{
  s.el('diameter').focus();s.launch();await tick();assert.equal(s.rows()[0].quantidade,7);assert.equal(s.el('diameter').value,'');assert.equal(s.el('quantity').value,'1');assert.equal(s.doc.activeElement,s.el('diameter'));assert.equal(s.el('species').value,'Madeira fictícia');assert.equal(s.el('length').value,'4');assert.equal(s.el('formula').value,'diametro_quadrado');if(purchase)assert.equal(s.el('price').value,'1000');else assert.equal(s.rows()[0].precoMaoObra,100);
  s.el('diameter').value='30';s.launch();await tick();assert.equal(s.rows().reduce((n,row)=>n+row.quantidade,0),8);assert.equal(s.network.length,0);assert.equal(s.el('quantity').value,'1');assert.equal(s.doc.activeElement,s.el('diameter'));
 }finally{s.dom.window.close();}
});
for(const purchase of [false,true])test((purchase?'purchase':'cubage/labour')+' mobile Enter advances but never adds or confirms; invalid input is kept',async()=>{
 const s=fixture(purchase,true);try{if(purchase){s.press('price','Enter');assert.equal(s.doc.activeElement,s.el('diameter'));}s.press('diameter','Enter');assert.equal(s.doc.activeElement,s.el('length'));s.press('length','Enter');assert.equal(s.doc.activeElement,s.el('quantity'));s.press('quantity','Enter');assert.equal(s.doc.activeElement,s.el('diameter'));assert.equal(s.rows().length,0);s.el('quantity').value='0';s.launch();await tick();assert.equal(s.rows().length,0);assert.equal(s.el('diameter').value,'30');assert.equal(s.el('quantity').value,'0');assert.equal(s.network.length,0);}finally{s.dom.window.close();}
});
for(const purchase of [false,true])test((purchase?'purchase':'cubage/labour')+' desktop Enter adds only one row through the real form; repeat is ignored',async()=>{
 const s=fixture(purchase);try{s.press('diameter','Enter');await tick();assert.equal(s.rows().reduce((n,row)=>n+row.quantidade,0),7);s.el('diameter').value='25';s.el('diameter').dispatchEvent(new s.dom.window.KeyboardEvent('keydown',{key:'Enter',repeat:true,bubbles:true,cancelable:true}));assert.equal(s.rows().reduce((n,row)=>n+row.quantidade,0),7);assert.equal(s.network.length,0);}finally{s.dom.window.close();}
});
test('purchase storage failure or pending/confirmed purchase cannot clear a measure or create a financial request',async()=>{
 for(const reason of ['storage','pending','confirmed']){const s=fixture(true);try{
  if(reason==='storage')s.failStore();else vm.runInContext(reason==='pending'?"logPurchaseDraftV756.pending={id:'pending'};logRenderV756();":"logPurchaseDraftV756.confirmed=true;logRenderV756();",s.c);
  s.c.logAddV756();await tick();assert.equal(s.rows().length,0);assert.equal(s.el('diameter').value,'30');assert.equal(s.el('quantity').value,'7');assert.equal(s.network.length,0);
 }finally{s.dom.window.close();}}
});
test('cubage missing labour rate preserves the measured row instead of clearing it',async()=>{
 const s=fixture();try{s.el('toraPrecoBase').value='';s.el('toraCobrar').checked=true;/* Existing loaded price is authoritative; replace it through a fresh fixture with no cached rate. */
 s.doc.getElementById('cubagemToras').remove();s.store.delete('cubagem_toras_precos_v1');iniciarCubagemToras({document:s.doc,storage:s.dom.window.__v456Local});s.doc.getElementById('btnCubagemToras').click();s.el('diameter').value='30';s.el('length').value='4';s.el('quantity').value='7';s.el('toraCobrar').checked=true;s.launch();await tick();assert.equal(s.rows().length,0);assert.equal(s.el('diameter').value,'30');assert.equal(s.el('quantity').value,'7');assert.match(s.el('toraPreview').textContent,/Cadastre o preço/);
 }finally{s.dom.window.close();}
});
