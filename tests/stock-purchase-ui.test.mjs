import {isLastroM3V825} from '../public/linear-total.mjs';
import {JSDOM} from 'jsdom';
import {templateOf,functionsOf} from '../scripts/lib/html-security-audit.mjs';
import {financeDbV804} from './fixtures/finance-db.mjs';
import {confirmStockPurchase} from '../Netlify/Funtions/lib/stock-purchase.mjs';
import {platformFailure} from '../Netlify/Funtions/lib/platform.mjs';
import {normalizeInitialStockV811} from '../public/initial-stock.mjs';
import {normalizePurchasePaymentV757,purchasePaymentCentsV758,purchasePaidCentsV757} from '../public/purchase-payments.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';import {randomUUID} from 'node:crypto';
import {normalizeStockPurchase,groupStockPurchaseLinesV754,purchasePhysicalQuantityV755,purchasePacketCountV755} from '../public/stock-purchase.mjs';import {financeCents} from '../public/company-finance.mjs';
function setup(storage=new Map()){
 const nodes={},inputs=[];for(const [,id] of readFileSync(new URL('../ui/stock-purchase.html',import.meta.url),'utf8').matchAll(/id="([^"]+)"/g))nodes[id]={id,dataset:{},value:'',checked:false,hidden:false,disabled:false,textContent:'',innerHTML:'',handlers:{},addEventListener(k,fn){this.handlers[k]=fn;},querySelectorAll:()=>inputs};
 const inputIds=['purchaseEnabledV728','purchaseSupplierV728','purchaseDateV728','purchaseReferenceV728','purchaseUnitV728','purchaseFreightV728','purchaseOtherV728','purchaseFreightIncludedV728','purchaseOtherIncludedV728'];inputs.push(...inputIds.map(id=>nodes[id]));
 const calls=[],timers=[],member={papel:'admin'};let send=async()=>{throw Error('Sem resposta');};
 const c={atualizarVolumeAntesLancamento:()=>{if(nodes.sumVolumeTopo)nodes.sumVolumeTopo.textContent="normal";},num2:n=>Number(n).toFixed(2),normalizeInitialStockV811,normalizePurchasePaymentV757,purchasePaymentCentsV758,purchasePaidCentsV757,console,Date,AbortSignal,normalizeStockPurchase,groupStockPurchaseLinesV754,purchasePhysicalQuantityV755,financeCents,finMoneyV722:cents=>(cents/100).toFixed(2),num4:n=>Number(n).toFixed(4),esc:String,crypto:{randomUUID},empresaV456:'tenant',parent:{__smEmployeeMember:()=>member},navigator:{onLine:true},authV456:{currentUser:{getIdToken:async()=> 'token'}},window:{__v456Local:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)}},document:{getElementById:id=>nodes[id],addEventListener(){}},destinoSelecionado:()=> 'estoque1',modoMedida:'m3',$:()=>({checked:false}),prepararProximoLancamentoM3(){},calcPreview(){},setTimeout:fn=>timers.push(fn),confirm:()=>true,fetch:async(url,options)=>{calls.push({url,options});return send(url,options);},sincronizarOfflineOps:async()=>{},waitForPendingWrites:async()=>{},temOperacoesPendentesV428:()=>false,COL:{estoque1:'stock1',estoque2:'stock2',movimentos:'moves'},db:{},doc:()=>{},getDocFromServer:async()=>({exists:()=>false}),estoque1Lancamentos:[],estoque2Lancamentos:[],lancamentos:[],movimentos:[],save(){},renderEstoque(){},renderLancamentos(){},renderPlanilhasM3Especies(){}};
 vm.createContext(c);vm.runInContext(readFileSync(new URL('../ui/purchase-payments.js',import.meta.url),'utf8').split('let purchaseAccountsStateV757')[0],c);vm.runInContext(readFileSync(new URL('../ui/stock-purchase.js',import.meta.url),'utf8'),c);timers.forEach(fn=>fn());nodes.purchasePayModeV757.value='credit';nodes.purchasePayDueV757.value=nodes.purchaseDateV728.value;nodes.purchaseEnabledV728.checked=true;nodes.purchaseSupplierV728.value='Fornecedor';nodes.purchaseUnitV728.value='1000,00';
 return {c,nodes,calls,member,storage,setSend:fn=>send=fn};
}
const item=()=>({id:randomUUID(),madeiraId:'wood',madeira:'Garapeira',tipoMedida:'m3',largura:100,espessura:100,comprimento:1,quantidade:1,volume:1,preco:3000,valor:3000});
const response=receipt=>({ok:true,json:async()=>({receipt})});
test('a confirmed cart explains the blocked launch beside the calculator without clearing or adding another measure',async()=>{
 const s=setup(),dom=new JSDOM('<div class="largura-lancar-row"><input id="largura" value="12"><button id="btnLancar">Lançar</button></div>');
 try{
  const doc=dom.window.document;s.c.document.getElementById=id=>doc.getElementById(id)||s.nodes[id];s.c.document.createElement=tag=>doc.createElement(tag);
  let resets=0;s.c.prepararProximoLancamentoM3=()=>{resets++;};s.c.stockPurchaseCaptureV728(item(),'estoque1');
  s.setSend(async()=>response({totalCents:100000,stock:'estoque1',lines:[]}));await s.c.purchaseConfirmV728();
  const saved=s.storage.get('stock_purchase_v728:tenant'),calls=s.calls.length;resets=0;s.c.stockPurchaseCaptureV728(item(),'estoque1');
  const status=doc.getElementById('purchaseLaunchStatusV1045');assert.equal(status.previousElementSibling.className,'largura-lancar-row');assert.equal(status.hidden,false);assert.match(status.textContent,/Medida não adicionada.*já foi confirmada.*Novo descarregamento/);
  assert.equal(resets,0);assert.equal(doc.getElementById('largura').value,'12');assert.equal(s.storage.get('stock_purchase_v728:tenant'),saved);assert.equal(s.calls.length,calls);
  s.c.purchaseLaunchNoticeV1045('<img src=x>');assert.equal(status.querySelector('img'),null);s.nodes.purchaseNewV728.onclick();assert.equal(status.hidden,true);assert.equal(doc.querySelectorAll('#purchaseLaunchStatusV1045').length,1);
 }finally{dom.window.close();}
});
test('purchase draft uses the compact summary table and preserves original removal indexes without stock writes',()=>{
 const s=setup();s.c.stockPurchaseCaptureV728({...item(),largura:50,volume:.5},'estoque1');s.c.stockPurchaseCaptureV728(item(),'estoque1');
 const before=s.storage.get('stock_purchase_v728:tenant');s.c.purchaseRenderV728();assert.equal(s.storage.get('stock_purchase_v728:tenant'),before);
 const dom=new JSDOM(s.nodes.purchaseLinesV728.innerHTML);try{
  const doc=dom.window.document;assert.equal(doc.querySelectorAll('table').length,1);assert.equal(doc.querySelectorAll('thead th').length,6);assert.equal(doc.querySelectorAll('.purchase-line-v728').length,0);
  assert.equal(doc.querySelectorAll('.purchase-species-v1044').length,1);assert.deepEqual([...doc.querySelectorAll('[data-purchase-remove]')].map(b=>b.dataset.purchaseRemove),['0','1']);
  assert.equal(doc.querySelectorAll('tbody tr:not(.purchase-species-v1044)').length,2);assert.match(doc.body.textContent,/Garapeira/);assert.match(doc.body.textContent,/Preço de entrada/);
  assert.equal(s.calls.length,0);assert.equal(s.c.estoque1Lancamentos.length,0);
 }finally{dom.window.close();}
});
test('confirmed purchase keeps the table and disables its real remove buttons',async()=>{
 const s=setup(),dom=new JSDOM('<details id="stockPurchaseV728"><div id="purchaseLinesV728"></div></details>');
 try{
  s.nodes.stockPurchaseV728=dom.window.document.getElementById('stockPurchaseV728');s.nodes.purchaseLinesV728=dom.window.document.getElementById('purchaseLinesV728');
  s.c.stockPurchaseCaptureV728(item(),'estoque1');assert.equal(s.nodes.purchaseLinesV728.querySelector('button').disabled,false);
  s.setSend(async()=>response({totalCents:100000,stock:'estoque1',lines:[]}));await s.c.purchaseConfirmV728();
  assert(s.nodes.purchaseLinesV728.querySelector('table'));assert.equal(s.nodes.purchaseLinesV728.querySelector('button').disabled,true);
 }finally{dom.window.close();}
});
test('table labels use the real application escaping for untrusted wood and subtype text',()=>{
 const s=setup(),app=templateOf(readFileSync(new URL('../public/index.html',import.meta.url),'utf8'));vm.runInContext(functionsOf(app).get('esc'),s.c);
 const name='<img src=x onerror=alert(1)>',html=s.c.purchaseTableHtmlV1044([{...item(),madeira:name,tipoBitolaV829:'"><svg onload=alert(1)>',unitCents:10000}]);
 const dom=new JSDOM(html);try{assert.equal(dom.window.document.querySelectorAll('img,svg,script').length,0);assert.match(dom.window.document.body.textContent,/<img src=x/);assert.equal(dom.window.document.querySelector('button').getAttribute('aria-label'),'Retirar medida de '+name);}finally{dom.window.close();}
});
test('catalog rejection reaches the real status DOM as text, preserves both draft lines and retries without duplication',async()=>{
 const s=setup(),dom=new JSDOM('<p id="status"></p>'),status=dom.window.document.getElementById('status');
 s.nodes.purchaseStatusV728=status;
 const catalogPath='empresas/tenant/dados/sm2_madeiras/registros/wood';
 const backend=financeDbV804([[catalogPath,{nome:'Teste <img src=x onerror=alert(1)>',tipoCadastro:'m3',tiposGeraisM3:['Tábua','Forro <svg onload=alert(1)>']}]]);
 s.setSend(async(url,options)=>{
  assert.match(url,/company-stock-purchase$/);
  try{return response((await confirmStockPurchase(backend.db,backend.identity,JSON.parse(options.body),Date.now())).receipt);}
  catch(error){return {ok:false,status:error.status,json:async()=>platformFailure(error).body};}
 });
 try{
  s.c.stockPurchaseCaptureV728({...item(),tipoBitolaV829:'Tábua'},'estoque1');
  s.c.stockPurchaseCaptureV728({...item(),tipoBitolaV829:'Prancha'},'estoque1');
  const key='stock_purchase_v728:tenant',before=JSON.parse(s.storage.get(key));
  await s.c.purchaseConfirmV728();
  const after=JSON.parse(s.storage.get(key));assert.deepEqual(after.lines,before.lines);assert.equal(after.id,before.id);assert.equal(after.pending,null);assert.equal(after.confirmed,false);assert.equal(backend.writes.length,0);
  assert.match(status.textContent,/Item 2/);assert.match(status.textContent,/Tipo no item: “Prancha”/);assert.match(status.textContent,/Cadastro atual: “Tábua”, “Forro <svg/);assert.match(status.textContent,/rascunho foi preservado/);
  assert.equal(status.querySelectorAll('img,svg,script').length,0,'server catalog labels must remain literal text');
  await s.c.purchaseConfirmV728();assert.equal(backend.writes.length,0);assert.equal(s.calls.length,2);
  const commands=s.calls.map(call=>JSON.parse(call.options.body));assert.deepEqual(commands[1],commands[0]);
  // Simulate an authorized catalog correction, keeping the same draft and command IDs.
  backend.records.get(catalogPath).tiposGeraisM3.push('Prancha');
  await s.c.purchaseConfirmV728();assert.equal(s.calls.length,3);assert.equal(backend.writes.length,7);assert(JSON.parse(s.storage.get(key)).confirmed);
  await s.c.purchaseConfirmV728();assert.equal(s.calls.length,3);assert.equal(backend.writes.length,7);
 }finally{dom.window.close();}
});
test('adding purchase items keeps stock untouched, saves a draft and uses purchase rather than selling price',()=>{
 const s=setup();assert.equal(s.c.stockPurchaseCaptureV728(item(),'estoque1'),true);assert.equal(s.c.estoque1Lancamentos.length,0);assert.equal(s.calls.length,0);const d=JSON.parse(s.storage.get('stock_purchase_v728:tenant'));assert.equal(d.lines[0].unitCents,100000);assert.equal(d.lines[0].preco,undefined);assert.equal(d.lines.length,1);assert.match(s.nodes.purchaseStatusV728.textContent,/ainda não foi alterado/);
 s.nodes.purchaseUnitV728.value='1200,00';s.c.stockPurchaseCaptureV728(item(),'estoque1');assert.equal(JSON.parse(s.storage.get('stock_purchase_v728:tenant')).lines[1].unitCents,120000);
});
test('uncertain response retains immutable request, blocks fresh id and retries exactly the same purchase after reload',async()=>{
 const s=setup();s.c.stockPurchaseCaptureV728(item(),'estoque1');await s.c.purchaseConfirmV728();assert.equal(s.calls.length,1);const original=JSON.parse(s.calls[0].options.body),saved=JSON.parse(s.storage.get('stock_purchase_v728:tenant'));assert(saved.pending);assert(s.nodes.purchaseNewV728.disabled);assert.equal(s.c.estoque1Lancamentos.length,0);
 const resumed=setup(s.storage);resumed.nodes.purchaseUnitV728.value='99999';resumed.setSend(async(url,options)=>{assert.match(url,/company-stock-purchase$/);assert.deepEqual(JSON.parse(options.body),original);return response({totalCents:100000,stock:'estoque1',lines:[]});});await resumed.c.purchaseConfirmV728();const confirmed=JSON.parse(s.storage.get('stock_purchase_v728:tenant'));assert(confirmed.confirmed);assert.equal(confirmed.pending,null);assert.match(resumed.nodes.purchaseStatusV728.textContent,/confirmado/);await resumed.c.purchaseConfirmV728();assert.equal(resumed.calls.length,1);
});
test('offline confirmation preserves draft; employee cannot capture or confirm financial purchase',async()=>{
 const s=setup();s.c.stockPurchaseCaptureV728(item(),'estoque1');s.c.navigator.onLine=false;await s.c.purchaseConfirmV728();assert.equal(s.calls.length,0);assert.equal(JSON.parse(s.storage.get('stock_purchase_v728:tenant')).pending,null);assert.match(s.nodes.purchaseStatusV728.textContent,/internet/);
 s.c.navigator.onLine=true;s.member.papel='employee';assert.equal(s.c.stockPurchaseCaptureV728(item(),'estoque1'),false);await s.c.purchaseConfirmV728();assert.equal(s.calls.length,0);
});
test('invalid price or changed stock cannot silently enter the old stock flow; unsupported unit keeps old flow',()=>{
 const s=setup();s.nodes.purchaseUnitV728.value='';assert(s.c.stockPurchaseCaptureV728(item(),'estoque1'));assert.equal(s.c.estoque1Lancamentos.length,0);assert(!s.storage.has('stock_purchase_v728:tenant'));
 s.nodes.purchaseUnitV728.value='1000';s.c.stockPurchaseCaptureV728(item(),'estoque1');assert(s.c.stockPurchaseCaptureV728(item(),'estoque2'));assert.equal(JSON.parse(s.storage.get('stock_purchase_v728:tenant')).lines.length,1);assert.match(s.nodes.purchaseStatusV728.textContent,/estoque escolhido/);assert.equal(s.c.stockPurchaseCaptureV728({...item(),tipoMedida:'invalid'},'estoque1'),false);
});
test('a browser using temporary memory cannot submit a purchase that may lose its retry identity',async()=>{
 const s=setup();s.c.stockPurchaseCaptureV728(item(),'estoque1');s.c.window.__v456Local.durable=false;await s.c.purchaseConfirmV728();assert.equal(s.calls.length,0);assert.match(s.nodes.purchaseStatusV728.textContent,/não está preservando/);
});

test('editing purchase fields preserves remove-button DOM until the click removes only the selected draft line',()=>{
 const s=setup();s.c.stockPurchaseCaptureV728(item(),'estoque1');s.nodes.purchaseUnitV728.value='1200';s.c.stockPurchaseCaptureV728(item(),'estoque1');
 const lines=s.nodes.purchaseLinesV728;let html=lines.innerHTML,replacements=0;
 Object.defineProperty(lines,'innerHTML',{get:()=>html,set:value=>{html=value;replacements++;}});
 s.nodes.purchaseSupplierV728.value='Fornecedor corrigido';s.c.purchaseInputV728();
 assert.equal(replacements,0,'blur/change must not replace the button before its click');
 s.nodes.purchaseLinesV728.handlers.click({target:{closest:()=>({dataset:{purchaseRemove:'0'}})}});
 const draft=JSON.parse(s.storage.get('stock_purchase_v728:tenant'));assert.equal(draft.lines.length,1);assert.equal(draft.supplier,'Fornecedor corrigido');assert.equal(s.calls.length,0);assert.equal(s.c.estoque1Lancamentos.length,0);assert.equal(replacements,1);
});

test('remove stays blocked for uncertain or confirmed purchases and storage failure preserves draft',async()=>{
 const s=setup();s.c.stockPurchaseCaptureV728(item(),'estoque1');const click=()=>s.nodes.purchaseLinesV728.handlers.click({target:{closest:()=>({dataset:{purchaseRemove:'0'}})}});
 await s.c.purchaseConfirmV728();assert(JSON.parse(s.storage.get('stock_purchase_v728:tenant')).pending);click();assert.equal(JSON.parse(s.storage.get('stock_purchase_v728:tenant')).lines.length,1);
 const fresh=setup();fresh.c.stockPurchaseCaptureV728(item(),'estoque1');fresh.c.window.__v456Local.setItem=()=>{throw Error('Sem espaço');};fresh.nodes.purchaseLinesV728.handlers.click({target:{closest:()=>({dataset:{purchaseRemove:'0'}})}});assert.equal(JSON.parse(fresh.storage.get('stock_purchase_v728:tenant')).lines.length,1);assert.match(fresh.nodes.purchaseStatusV728.textContent,/Sem espaço/);
 const confirmed=setup();confirmed.c.stockPurchaseCaptureV728(item(),'estoque1');confirmed.setSend(async()=>response({totalCents:100000,stock:'estoque1',lines:[]}));await confirmed.c.purchaseConfirmV728();confirmed.nodes.purchaseLinesV728.handlers.click({target:{closest:()=>({dataset:{purchaseRemove:'0'}})}});assert.equal(JSON.parse(confirmed.storage.get('stock_purchase_v728:tenant')).lines.length,1);
});

test('201 launches of the same measure occupy one draft line; reload and confirmation preserve totals',async()=>{
 const s=setup();for(let i=0;i<201;i++)s.c.stockPurchaseCaptureV728(item(),'estoque1');
 const d=JSON.parse(s.storage.get('stock_purchase_v728:tenant'));assert.equal(d.lines.length,1);assert.equal(d.lines[0].quantidade,201);assert.equal(d.lines[0].volume,201);assert.equal(s.c.estoque1Lancamentos.length,0);assert.match(s.nodes.purchaseStatusV728.textContent,/agrupada/);
 const resumed=setup(s.storage);await resumed.c.purchaseConfirmV728();const payload=JSON.parse(resumed.calls[0].options.body);assert.equal(payload.lines.length,1);assert.equal(payload.lines[0].quantidade,201);assert.equal(payload.lines[0].volume,201);
});
test('existing unconfirmed draft groups on opening, while pending and confirmed requests remain immutable',()=>{
 const s=setup();s.c.stockPurchaseCaptureV728(item(),'estoque1');const key='stock_purchase_v728:tenant',draft=JSON.parse(s.storage.get(key));draft.lines.push({...draft.lines[0],id:randomUUID()});
 s.storage.set(key,JSON.stringify(draft));setup(s.storage);assert.equal(JSON.parse(s.storage.get(key)).lines.length,1);assert.equal(JSON.parse(s.storage.get(key)).lines[0].quantidade,2);
 for(const locked of [{pending:{original:'immutable'}},{confirmed:true}]){
  const original={...draft,...locked},raw=JSON.stringify(original);s.storage.set(key,raw);setup(s.storage);assert.equal(s.storage.get(key),raw);
 }
});

test('purchase captures m² packets and linear total with unit labels and no physical write',()=>{
 const s=setup();s.c.modoMedida='m2';s.c.stockPurchaseVisibilityV728();assert.equal(s.nodes.stockPurchaseV728.hidden,false);assert.match(s.nodes.purchaseUnitLabelV755.textContent,/m²/);assert.equal(s.nodes.purchaseUnitV728.value,'');s.nodes.purchaseUnitV728.value='25';
 const area={...item(),tipoMedida:'m2',largura:20,espessura:0,comprimento:3,quantidade:10,volume:6,contadoComoPacote:true};
 s.c.stockPurchaseCaptureV728(area,'estoque1');s.c.stockPurchaseCaptureV728({...area,id:randomUUID()},'estoque1');
 let draft=JSON.parse(s.storage.get('stock_purchase_v728:tenant'));assert(Math.abs(draft.lines[0].volume-12)<1e-8);assert.equal(draft.lines[0].quantidade,20);assert.equal(draft.lines[0].purchasePacketsV755,2);assert.match(s.nodes.purchaseLinesV728.innerHTML,/m²/);
 s.c.modoMedida='linear';s.c.stockPurchaseVisibilityV728();assert.equal(s.nodes.purchaseUnitV728.value,'');s.nodes.purchaseUnitV728.value='8';
 const total={...item(),tipoMedida:'linear',produto:'Ripa',codigoProduto:'R1',largura:0,espessura:0,comprimento:0,quantidade:0,volume:70,volumeReal:70,linearTotalV744:true};s.c.stockPurchaseCaptureV728(total,'estoque1');
 draft=JSON.parse(s.storage.get('stock_purchase_v728:tenant'));assert.equal(draft.lines.length,2);assert.equal(draft.lines[1].volume,70);assert.equal(draft.lines[1].quantidade,0);assert.match(s.nodes.purchaseLinesV728.innerHTML,/Metragem total/);assert.equal(s.c.estoque1Lancamentos.length,0);
});

test('generated summary and stock sheet show grouped purchase packet counts and total pieces accurately',()=>{
 const raw=readFileSync(new URL('../public/index.html',import.meta.url),'utf8'),app=JSON.parse(raw.match(/const TEMPLATE\s*=\s*("(?:\\.|[^"\\])*")/)[1]);
 const row={tipoMedida:'m2',madeiraId:'wood',largura:20,comprimento:3,quantidade:20,volume:12,contadoComoPacote:true,purchasePacketsV755:2,purchasePiecesPerPacketV755:10};
 const c={isLastroM3V825,purchasePacketCountV755,chaveAgrupamentoItem:()=> 'same',filtrados:[row]};vm.createContext(c);
 const start=app.indexOf('function agruparItensResumoCalculadora('),end=app.indexOf('function fonteResumoAtual()',start);vm.runInContext(app.slice(start,end),c);
 const group=c.agruparItensResumoCalculadora([row])[0];assert.equal(group.pacotes,2);assert.equal(group.pecasPacote,10);assert.equal(group.quantidade,20);
 const pos=app.indexOf('g.pecasTotal+=Number(x.quantidade||0);'),a=app.lastIndexOf('const grupos=new Map();',pos),b=app.indexOf('const linhas=[...grupos.values()];',pos);assert(a>=0&&b>a);vm.runInContext(app.slice(a,b)+';globalThis.stockRows=[...grupos.values()];',c);assert.equal(c.stockRows[0].pecasPacote,10);assert.equal(c.stockRows[0].pacotes,2);assert.equal(c.stockRows[0].pecasTotal,20);
});
test('all-unit purchase confirmation requires a selected condition and preserves partial payment evidence',async()=>{
 const s=setup();s.c.stockPurchaseCaptureV728(item(),'estoque1');s.nodes.purchasePayModeV757.value='';await s.c.purchaseConfirmV728();assert.equal(s.calls.length,0);assert.match(s.nodes.purchaseStatusV728.textContent,/condição/);
 s.nodes.purchasePayModeV757.value='partial';s.nodes.purchasePayAmountV757.value='400,00';s.nodes.purchasePayDueV757.value=s.nodes.purchaseDateV728.value;await s.c.purchaseConfirmV728();const raw=JSON.parse(s.calls[0].options.body);assert.equal(raw.payment.mode,'partial');assert.equal(raw.payment.paidCents,40000);assert.equal(raw.lines[0].unitCents,100000);assert(JSON.parse(s.storage.get('stock_purchase_v728:tenant')).pending);
});

test('initial inventory keeps unknown price, requires acknowledgement and retries the same receipt without payment fields',async()=>{
 const s=setup();s.nodes.purchaseOperationV811.value='opening';s.nodes.purchaseUnitV728.value='';s.nodes.purchaseSupplierV728.value='';s.c.stockPurchaseCaptureV728(item(),'estoque1');let saved=JSON.parse(s.storage.get('stock_purchase_v728:tenant'));assert.equal(saved.operation,'opening');assert.equal(saved.lines[0].unitCents,null);assert.match(s.nodes.purchaseLinesV728.innerHTML,/Custo não informado/);assert.equal(s.c.estoque1Lancamentos.length,0);await s.c.purchaseConfirmV728();assert.equal(s.calls.length,0);assert.match(s.nodes.purchaseStatusV728.textContent,/Confirme/);
 s.nodes.purchaseOpeningAckV811.checked=true;await s.c.purchaseConfirmV728();assert.equal(s.calls.length,1);const payload=JSON.parse(s.calls[0].options.body);assert.match(s.calls[0].url,/company-initial-stock$/);assert.equal(payload.operation,'opening');assert.equal(payload.acknowledged,true);assert.equal(payload.lines[0].unitCents,null);assert.equal(payload.payment,undefined);assert.equal(payload.supplier,undefined);
 const resumed=setup(s.storage);resumed.setSend(async(url,options)=>{assert.deepEqual(JSON.parse(options.body),payload);return response({kind:'opening-stock',stock:'estoque1',lines:[],totalCents:0});});await resumed.c.purchaseConfirmV728();saved=JSON.parse(s.storage.get('stock_purchase_v728:tenant'));assert(saved.confirmed);assert.equal(saved.pending,null);assert.match(resumed.nodes.purchaseStatusV728.textContent,/sem compra/);
});

test('purchase volume in the calculator tracks added and removed draft pieces without entering physical stock',()=>{
 const s=setup();s.nodes.sumVolumeTopo={textContent:'',dataset:{volumeLancado:'99,0000 m³'}};const first={...item(),largura:10,espessura:5,comprimento:12,quantidade:1,volume:0.06},second={...item(),largura:20,espessura:5,comprimento:12,quantidade:1,volume:0.12};s.c.stockPurchaseCaptureV728(first,'estoque1');assert.equal(s.nodes.sumVolumeTopo.textContent,'0.0600 m³');s.c.stockPurchaseCaptureV728(second,'estoque1');assert.equal(s.nodes.sumVolumeTopo.textContent,'0.1800 m³');s.c.atualizarVolumeAntesLancamento();assert.equal(s.nodes.sumVolumeTopo.textContent,'0.1800 m³');assert.equal(s.c.estoque1Lancamentos.length,0);assert.equal(s.calls.length,0);
 s.nodes.purchaseLinesV728.handlers.click({target:{closest:()=>({dataset:{purchaseRemove:'0'}})}});assert.equal(s.nodes.sumVolumeTopo.textContent,'0.1200 m³');s.nodes.purchaseEnabledV728.checked=false;s.c.purchaseInputV728();assert.equal(s.nodes.sumVolumeTopo.textContent,'normal');
});
test('draft volume respects the active measurement unit and does not leak to other destinations',()=>{
 const s=setup();s.nodes.sumVolumeTopo={textContent:'',dataset:{}};s.c.stockPurchaseCaptureV728(item(),'estoque1');s.c.modoMedida='m2';s.c.atualizarVolumeAntesLancamento();assert.equal(s.nodes.sumVolumeTopo.textContent,'0.00 m²');s.nodes.purchaseUnitV728.value='500';s.c.stockPurchaseCaptureV728({...item(),tipoMedida:'m2',largura:10,espessura:0,comprimento:3,quantidade:6,volume:1.8},'estoque1');assert.equal(s.nodes.sumVolumeTopo.textContent,'1.80 m²');s.c.destinoSelecionado=()=> 'carga';s.c.atualizarVolumeAntesLancamento();assert.equal(s.nodes.sumVolumeTopo.textContent,'normal');
});

test('purchase date follows local today across midnight until manually chosen; locked receipts keep original date',()=>{
 const s=setup(),key='stock_purchase_v728:tenant';
 class Clock extends Date {constructor(...args){super(...(args.length?args:['2026-11-22T12:00:00']));}}
 s.c.Date=Clock;
 s.c.stockPurchaseVisibilityV728();assert.equal(s.nodes.purchaseDateV728.value,'2026-11-22');
 s.c.stockPurchaseCaptureV728(item(),'estoque1');assert.equal(JSON.parse(s.storage.get(key)).date,'2026-11-22');
 s.nodes.purchaseDateV728.value='2026-11-20';s.nodes.purchaseDateV728.handlers.change();
 s.c.stockPurchaseVisibilityV728();assert.equal(s.nodes.purchaseDateV728.value,'2026-11-20');assert.equal(JSON.parse(s.storage.get(key)).dateManualV819,true);
 s.nodes.purchaseNewV728.onclick();assert.equal(s.nodes.purchaseDateV728.value,'2026-11-22');
 const draft={...JSON.parse(s.storage.get(key)),date:'2026-11-20',dateManualV819:false};
 for(const lock of [{confirmed:true},{pending:{date:'2026-11-20'}}]){s.storage.set(key,JSON.stringify({...draft,...lock}));const resumed=setup(s.storage);resumed.c.Date=Clock;resumed.c.stockPurchaseVisibilityV728();assert.equal(resumed.nodes.purchaseDateV728.value,'2026-11-20');}
 s.storage.set(key,JSON.stringify({...draft,dateManualV819:true}));assert.equal(setup(s.storage).nodes.purchaseDateV728.value,'2026-11-20');
 s.storage.set(key,JSON.stringify({...draft,operation:'opening'}));assert.equal(setup(s.storage).nodes.purchaseDateV728.value,'2026-11-20');
});

test('closed entry captures volume without pieces, clears its own field, and cannot fall through when entry is disabled',()=>{
 const s=setup();s.c.modoMedida='m3fechado';let resets=0;s.c.prepararProximoLancamentoFechadoV387=()=>resets++;
 s.c.stockPurchaseCaptureV728({...item(),vendaFechadaM3:true,volumeFechado:2,volume:2,espessura:2.5,comprimento:3,largura:99,quantidade:1},'estoque1');
 const draft=JSON.parse(s.storage.get('stock_purchase_v728:tenant'));assert.equal(draft.lines[0].closedVolumeM3V1046,true);assert.equal(draft.lines[0].volume,2);assert.equal(draft.lines[0].largura,0);assert.equal(draft.lines[0].quantidade,0);assert.equal(resets,1);assert.equal(s.calls.length,0);assert.equal(s.c.estoque1Lancamentos.length,0);
 s.nodes.purchaseEnabledV728.checked=false;assert.equal(s.c.stockPurchaseCaptureV728({...item(),vendaFechadaM3:true},'estoque1'),true);assert.equal(s.storage.get('stock_purchase_v728:tenant'),JSON.stringify(draft));assert.equal(resets,1);
});
