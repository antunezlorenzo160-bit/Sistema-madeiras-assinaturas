import * as returnPresentation from '../public/return-presentation.mjs';
import {returnProofV980} from '../Netlify/Funtions/lib/return-proof.mjs';
import test from 'node:test';
import {seedReturnPayment} from './fixtures/return-finance.mjs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {fakeCrmDb,fixtureCrmSeed} from './fixtures/crm-db.mjs';
import {readReturnDocumentSummaryV991,confirmReturnV970,readReturnSourceV970,listReturnOriginsV970,readReturnReceiptV970,returnPathV970} from '../Netlify/Funtions/lib/material-returns.mjs';
import {materialReturnV970,returnPiecesV971,returnCalculatorEntryV973,returnAllEntriesV974,returnRemainingTotalsV974} from '../public/material-returns.mjs';
const now=Date.UTC(2026,11,12,12),owner={uid:'owner',emailVerified:true},orderPath='empresas/tenant/dados/sm2_orcamentos_guardados/registros/order';
const line={madeiraId:'wood',madeira:'Cedrinho',tipoMedida:'m3',espessura:4,largura:0,comprimento:5,quantidade:1,vendaFechadaM3:true,volume:.5,volumeReal:.5,valor:2000,valorMaterial:2000,estoqueOrigem:'estoque2'};
function setup({lost=false,unknown=false,store=new Map(),dbState=null,items=null,payment='full'}={}){
 const s=dbState||fakeCrmDb(fixtureCrmSeed());
 if(!dbState){
  s.records.set('empresas/tenant/dados/sm2_madeiras/registros/wood',{nome:'Cedrinho',tipoCadastro:'m3'});
  s.records.set(orderPath,{clienteIdV938:'client1',cliente:'Cliente Teste',telefone:'49999991234',empresaId:'tenant',status:'entregue',entregueEm:now-86400000,itens:items||[{...line,...(unknown?{estoqueOrigem:null}:{})}],desconto:10});
  for(const item of items||[])s.records.set('empresas/tenant/dados/sm2_madeiras/registros/'+item.madeiraId,{nome:item.madeira,tipoCadastro:item.tipoMedida,qualidade:item.qualidade});
 }
 seedReturnPayment(s,'order','order',now,payment);
 class Element{
  constructor(tag,id=''){this.attributes=[];this.tagName=tag;this.id=id;this.children=[];this.value='';this.textContent='';this.dataset={};this.listeners={};this.checked=false;this.disabled=false;this.hidden=false;const classes=new Set();this.classList={add:v=>classes.add(v),remove:v=>classes.delete(v),contains:v=>classes.has(v)};}
  append(n){n.parent=this;this.children.push(n);}
  prepend(n){n.parent=this;this.children.unshift(n);}
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(n=>n!==this);}
  replaceChildren(){this.children=[];this.textContent='';}
  add(n){this.append(n);if(!this.value)this.value=n.value;}
  setAttribute(name,value){this.attributes=this.attributes.filter(attr=>attr.name!==name);this.attributes.push({name,value});}
  removeAttribute(name){this.attributes=this.attributes.filter(attr=>attr.name!==name);}
  showModal(){this.open=true;}
  close(){this.open=false;this.onclose?.();}
  addEventListener(t,fn){this.listeners[t]=fn;}
  querySelectorAll(selector){const tags=selector.split(',').map(x=>x.toLowerCase());return this.children.flatMap(n=>[...(tags.includes('*')||tags.includes(n.tagName.toLowerCase())||tags.some(tag=>tag.startsWith('.')&&String(n.className||'').split(' ').includes(tag.slice(1)))?[n]:[]),...n.querySelectorAll(selector)]);}
  get innerText(){return [this.textContent,...this.children.map(n=>n.innerText)].join('\n');}
 }
 const ids=['materialReturnsV970','returnKindV970','returnSearchV970','returnFindV970','returnHistoryV970','returnStatusV970','returnOriginsV970','returnMoreV970','returnDetailV970','calculadora','calcMadeira','espessura','largura','comprimento','quantidade','volumeFechadoV387','volumeGranelV384','precoM3','calcTipoM3V829','lastroChooseV826','unitThicknessV962','unitWidthV962','unitLengthV962','unitSpeciesV962','unitProductV962','chkEndireitamento','chkAplainamento','chkVerdeFechado','previewVolume','previewTotal','previewValor','labelPreview1','labelPreview2','precoBitolaAoLado','unitPriceV967','sumVolumeTopo','btnLancar'];
 const nodes=Object.fromEntries(ids.map(id=>[id,new Element('div',id)])),body=new Element('body');
 nodes.returnKindV970.value='order';nodes.calcMadeira.value='previous';nodes.largura.value='22';nodes.quantidade.value='7';
 const walk=n=>[n,...n.children.flatMap(walk)],get=id=>nodes[id]||walk(nodes.calculadora).find(n=>n.id===id)||walk(body).find(n=>n.id===id);
 let confirmations=0;const requests=[],routes=[],opened=[],radios=[{checked:true,value:'carga'},{checked:false,value:'orcamento'}],local=new Map([['modo_medida_v1','linear'],['destino_lancamento_v1','carga']]);
 const c={...returnPresentation,console,Intl,Date,Number,Object,String,Map,Set,JSON,Promise,crypto:{randomUUID},navigator:{onLine:true},AbortSignal:{timeout(){}},authV456:{currentUser:{uid:'owner',getIdToken:async()=> 'token'}},empresaV456:'tenant',crmToday:()=> '2026-12-12',crmDate:v=>/^\d{4}-\d{2}-\d{2}$/.test(v),materialReturnV970,returnPiecesV971,returnCalculatorEntryV973,returnAllEntriesV974,returnRemainingTotalsV974,parent:{__smEmployeeMember:()=>({papel:'admin'})},window:{__smCrmCoreV913:{openDocument:id=>opened.push(id)},sessionStorage:{setItem:(k,v)=>store.set(k,v),getItem:k=>store.get(k)||null,removeItem:k=>store.delete(k)},__v456Local:{setItem:(k,v)=>local.set(k,v),getItem:k=>local.get(k)||null,removeItem:k=>local.delete(k)},addEventListener(){}},document:{body,getElementById:get,createElement:tag=>new Element(tag),querySelectorAll:()=>radios},Option:class extends Element{constructor(text,value){super('option');this.textContent=text;this.value=value;}},MutationObserver:class{observe(){}disconnect(){}},setTimeout:fn=>fn(),openReturnDocumentV974:source=>opened.push(source.id),modoMedida:'linear',destinoAtual:'carga',cancelarCalculoEntradaV904(){},abrirInicioDestinoV492:tab=>routes.push(tab),calcPreview:()=>{},aplicarModoMedida:()=>{if(['granel','m3fechado'].includes(c.modoMedida)){c.destinoAtual='orcamento';radios[0].checked=false;radios[1].checked=true;}},fetch:async(url,options)=>{
  const input=JSON.parse(options.body);requests.push(input);
  let result;
  if(input.action==='document-returns')result=await readReturnDocumentSummaryV991(s.db,owner,input,now);
  else if(input.action==='origins')result=await listReturnOriginsV970(s.db,owner,input,now);
  else if(input.action==='source')result=await readReturnSourceV970(s.db,owner,input,now);
  else if(input.action==='confirm'){confirmations++;result=await confirmReturnV970(s.db,owner,input,now);if(lost){lost=false;const error=Error('Lost acknowledgement');error.name='TimeoutError';throw error;}}
  else if(input.action==='settlement'||input.action==='proof-link')result=await returnProofV980(s.db,owner,input,now);
  else if(input.action==='receipt')result=await readReturnReceiptV970(s.db,owner,input,now);
  return {ok:true,status:200,json:async()=>result};
 }};
 vm.createContext(c);
 for(const path of ['ui/return-proof.js','ui/material-return-calculator.js','ui/material-returns.js'])vm.runInContext(readFileSync(new URL('../'+path,import.meta.url),'utf8'),c);
 const findButton=(root,label)=>walk(root).find(n=>n.tagName==='button'&&n.textContent===label);
 return {s,c,nodes,body,get,walk,findButton,store,local,requests,routes,opened,radios,confirmations:()=>confirmations,
  async open(){await nodes.returnFindV970.onclick();await findButton(nodes.returnOriginsV970,'Selecionar entrega').onclick();},
  start(){findButton(nodes.returnDetailV970,'Devolver').onclick();},
  async launch(){await c.window.__smReturnCalcV973.launch();}
 };
}
test('document selection stays compact and native return calculator defaults to closed volume with automatic original stock',async()=>{
 const t=setup(),before=JSON.stringify([...t.s.records]);await t.open();
 assert(t.findButton(t.nodes.returnDetailV970,'Devolver'));assert(!t.nodes.returnDetailV970.innerText.includes('Quantidade devolvida'));
 t.findButton(t.nodes.returnDetailV970,'Abrir documento').onclick();assert.deepEqual(t.opened,['order']);
 t.start();assert.equal(t.c.modoMedida,'m3fechado');assert.equal(t.nodes.volumeFechadoV387.value,'0.5');assert.equal(t.get('returnCalcPanelV973').open,false);
 assert.equal(t.nodes.previewValor.textContent,'R$ 1.800,00');assert.equal(JSON.stringify([...t.s.records]),before);
 const selects=t.get('returnCalcPanelV973').querySelectorAll('select');assert.equal(selects[1].value,'estoque2');assert.equal(selects[1].disabled,false);
 await t.launch();assert.equal(t.confirmations(),1);assert.equal(t.store.size,0);
 const stock=[...t.s.records.entries()].find(([path])=>path.includes('/sm2_estoque2/'))[1];assert.equal(stock.volume,.5);assert.equal(stock.quantidade,0);
 assert.equal(t.s.records.get(orderPath).itens[0].volume,.5);
 assert.match(t.get('returnCalcRegisteredV973').innerText,/1.800,00/);
 assert.equal(t.nodes.volumeFechadoV387.value,'');
 t.c.window.__smReturnCalcV973.stop();
 assert.equal(t.c.modoMedida,'linear');assert.equal(t.c.destinoAtual,'carga');assert.equal(t.nodes.calcMadeira.value,'previous');assert.equal(t.nodes.largura.value,'22');assert.equal(t.nodes.quantidade.value,'7');assert.equal(t.nodes.calcMadeira.disabled,false);assert.equal(t.radios[0].checked,true);assert.equal(t.local.get('modo_medida_v1'),'linear');
});
test('switching native mode to pieces registers only the partial quantity, uses original discounted price and resets the next width',async()=>{
 const t=setup();await t.open();t.start();t.c.modoMedida='m3';Object.assign(t.nodes.espessura,{value:'4'});t.nodes.largura.value='10';t.nodes.comprimento.value='5';t.nodes.quantidade.value='2';
 t.c.window.__smReturnCalcV973.preview();assert.equal(t.nodes.previewValor.textContent,'R$ 144,00');
 await t.launch();assert.equal(t.confirmations(),1);assert.equal(t.nodes.largura.value,'');
 const stock=[...t.s.records.entries()].find(([path])=>path.includes('/sm2_estoque2/'))[1];assert.equal(stock.quantidade,2);assert.equal(stock.volume,.04);
 assert.match(t.get('returnCalcRegisteredV973').innerText,/2 pç/);
 t.nodes.largura.value='0';t.c.window.__smReturnCalcV973.preview();assert.equal(t.nodes.previewValor.textContent,'R$ 0,00');
 await t.launch();assert.equal(t.confirmations(),1);assert.equal(t.get('returnCalcPanelV973').open,true);
});
test('legacy source requires explicit stock choice, uncertain acknowledgement freezes launches and recovers the same receipt',async()=>{
 const t=setup({lost:true,unknown:true});await t.open();t.start();
 const selects=t.get('returnCalcPanelV973').querySelectorAll('select');assert.equal(selects[1].value,'');assert.equal(selects[1].disabled,false);
 await t.launch();assert.equal(t.confirmations(),0);assert.match(t.get('returnCalcPanelV973').innerText,/Escolha o destino da devolução: Estoque 1 ou Estoque 2/);
 selects[1].value='estoque1';t.nodes.volumeFechadoV387.value='.2';
 await t.launch();assert.equal(t.confirmations(),1);assert.equal(t.store.size,1);assert.equal(t.nodes.btnLancar.disabled,true);
 await t.launch();assert.equal(t.confirmations(),1);
 await t.findButton(t.get('returnCalcPanelV973'),'Conferir lançamento pendente').onclick();
 assert.equal(t.store.size,0);assert.equal(t.confirmations(),1);assert.equal(t.nodes.btnLancar.disabled,false);
 assert.match(t.get('returnCalcRegisteredV973').innerText,/720,00/);
 assert.equal([...t.s.records.keys()].filter(path=>path.includes('/sm2_estoque1/')).length,1);
});
test('pending command survives reload, blocks new source queries and recovers without sending another confirmation',async()=>{
 const t=setup({lost:true});await t.open();t.start();await t.launch();assert.equal(t.store.size,1);
 const next=setup({store:t.store,dbState:t.s});next.nodes.materialReturnsV970.classList.add('active');vm.runInContext('mountMaterialReturnsV970()',next.c);
 await next.nodes.returnFindV970.onclick();assert.equal(next.requests.length,0);
 const recover=next.findButton(next.nodes.returnDetailV970,'Consultar resultado da confirmação anterior')||next.findButton(next.nodes.returnDetailV970,'Consultar resultado desta confirmação');assert(recover);await recover.onclick();
 assert.match(next.nodes.returnDetailV970.innerText,/Comprovante de devolução/);assert.equal(next.confirmations(),0);assert.equal(next.store.size,0);
});

test('storage failure and changed company never fall through to normal launches or leave source controls active',async()=>{
 const t=setup();await t.open();t.start();t.c.window.sessionStorage.setItem=()=>{throw Error('Full');};
 await t.launch();assert.equal(t.confirmations(),0);assert.equal(t.store.size,0);assert.match(t.get('returnCalcPanelV973').innerText,/Não foi possível guardar/);
 t.c.empresaV456='other';await t.launch();assert.equal(t.confirmations(),0);assert.equal(t.c.window.__smReturnCalcV973.active(),false);assert.equal(t.nodes.calcMadeira.disabled,false);
});
test('two rapid native launches register once while the immutable command is in flight',async()=>{
 const t=setup();await t.open();t.start();await Promise.all([t.launch(),t.launch()]);
 assert.equal(t.confirmations(),1);assert.equal([...t.s.records.keys()].filter(path=>path.includes('/sm2_estoque2/')).length,1);
});
test('generated native launch, packet shortcut and all preview hooks return before ordinary calculator side effects',async()=>{
 const raw=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
 const app=JSON.parse(raw.match(/const TEMPLATE\s*=\s*("(?:\\.|[^"\\])*")/)[1]);
 let launches=0,previews=0;
 const c={window:{__smReturnCalcV973:{active:()=>true,launch:async()=>{launches++;return 'return-only';},preview:()=>{previews++;return true;}}}};
 vm.createContext(c);
 const launchStart=app.indexOf('async function lancar(){'),launchEnd=app.indexOf('// O número digitado',launchStart);
 vm.runInContext(app.slice(launchStart,launchEnd),c);
 const shortcut=app.slice(app.indexOf('function lancarComPacotesDigitados(){')).split('\n')[0];vm.runInContext(shortcut,c);
 assert.equal(await c.lancar(),'return-only');assert.equal(await c.lancarComPacotesDigitados(),'return-only');assert.equal(launches,2);
 const calc=app.slice(app.indexOf('function calcPreview(){')).split('\n')[0];vm.runInContext(calc,c);c.calcPreview();
 const baseStart=app.indexOf('function calcPreviewBaseV710(){'),baseEnd=app.indexOf('// Converter o separador móvel',baseStart);vm.runInContext(app.slice(baseStart,baseEnd),c);c.calcPreviewBaseV710();
 const unitStart=app.indexOf('function unitCalcPreviewV912(){'),unitEnd=app.indexOf('function unitResetV912(',unitStart);vm.runInContext(app.slice(unitStart,unitEnd),c);c.unitCalcPreviewV912();
 assert.equal(previews,3);
});


test('document-wide totals are visible immediately; select all returns every remaining species and size once to its own stock',async()=>{
 const items=[
  {...line},
  {madeiraId:'second',madeira:'Garapeira',tipoMedida:'m3',espessura:5,largura:10,comprimento:2,quantidade:3,volume:.03,valor:300,valorMaterial:300,estoqueOrigem:'estoque1'},
  {madeiraId:'unit',madeira:'Trama',tipoMedida:'unidade',bitolaUnidadeV910:'5x5x2',qualidade:'1ª',quantidade:2,volume:2,valor:20,valorMaterial:20,estoqueOrigem:'estoque2'}
 ];
 const t=setup({items});await t.open();t.start();
 assert.match(t.nodes.sumVolumeTopo.textContent,/0,5300 m³/);assert.match(t.nodes.sumVolumeTopo.textContent,/2 un\./);
 t.nodes.volumeFechadoV387.value='.1';await t.launch();
 assert.match(t.nodes.sumVolumeTopo.textContent,/0,4300 m³/);
 t.c.window.__smReturnCalcV973.selectAll();assert.equal(t.body.classList.contains('return-all-v974'),true);
 assert.equal(t.get('returnAllActionV974').hidden,false);assert.match(t.nodes.previewTotal.textContent,/0,4300 m³/);
 await t.launch();assert.equal(t.confirmations(),2);
 const full=[...t.s.records.values()].find(row=>row.fullReturn===true);
 assert(full);assert.equal(full.lines.length,3);assert.equal(full.lines[0].quantity,.4);assert.equal(full.lines[1].quantity,3);assert.equal(full.lines[2].quantity,2);
 assert.deepEqual(full.lines.map(row=>row.stock),['estoque2','estoque1','estoque2']);
 assert.equal([...t.s.records.keys()].filter(path=>/sm2_estoque[12]\//.test(path)).length,4);
 assert.equal(t.nodes.sumVolumeTopo.textContent,'0,0000 m³');
 await t.launch();assert.equal(t.confirmations(),2,'there is no balance left to return twice');
 t.c.window.__smReturnCalcV973.stop();assert.equal(t.body.classList.contains('return-all-v974'),false);
});
test('open document renders only the chosen original in a read-only dialog without routing to the list',async()=>{
 const t=setup();await t.open();t.start();
 t.c.orcamentosGuardados=[{...t.s.records.get(orderPath),id:'order'},{id:'unrelated',cliente:'Other customer',empresaId:'tenant'}];
 const rendered=[];
 t.c.htmlPlanilhaOrcamentoGuardado=record=>{rendered.push(record.id);return '<p>Document '+record.id+'</p>';};
 vm.runInContext(readFileSync(new URL('../ui/material-return-document.js',import.meta.url),'utf8'),t.c);
 const source={kind:'order',id:'order',customer:{name:'Cliente Teste'}},routes=t.routes.length;
 const dialog=t.c.openReturnDocumentV974(source);assert.equal(dialog.open,true);assert.equal(rendered.join(','),'order');
 assert.equal(dialog.children[1].innerHTML,'<p>Document order</p>');assert.equal(t.routes.length,routes);assert.equal(t.c.window.__smReturnCalcV973.active(),true);
 dialog.close();assert(!t.body.children.includes(dialog));
 assert.throws(()=>t.c.openReturnDocumentV974({...source,id:'missing'}),/não está disponível/);
 const content=t.c.document.createElement('div'),action=t.c.document.createElement('button'),row=t.c.document.createElement('tr');row.setAttribute('onclick','edit()');row.setAttribute('id','duplicate');
 content.append(action);content.append(row);
 t.c.window.__smReturnLoadDocumentV974=id=>{assert.equal(id,'load-one');return content;};
 const load=t.c.openReturnDocumentV974({kind:'load',id:'load-one',customer:{name:'Cliente Teste'}});
 assert.equal(load.children[1],content);assert.equal(content.children.includes(action),false);assert.equal(row.attributes.length,0);assert.equal(t.routes.length,routes);
});

test('paid, unpaid and partially paid documents show separate expected credit and debt abatement before launch',async()=>{
 for(const payment of ['full',0,50000]){
  const t=setup({payment});await t.open();t.start();
  const expected=payment==='full'?180000:payment,creditLabel=(expected/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
  assert.equal(t.nodes.previewValor.textContent,creditLabel);assert.match(t.get('returnCreditPreviewV976').innerText,/Crédito previsto:/);assert.match(t.get('returnCreditPreviewV976').innerText,/Abatimento previsto:/);
  assert.equal(t.confirmations(),0);
  await t.launch();const receipt=[...t.s.records.values()].find(row=>row.financialPolicy===976);
  assert.equal(receipt.creditCents,expected);assert.equal(receipt.debtReductionCents,180000-expected);
  assert.match(t.get('returnCalcRegisteredV973').innerText,/Crédito registrado/);
 }
});
test('partial unpaid returns update financial state for the next launch without creating credit',async()=>{
 const t=setup({payment:0});await t.open();t.start();t.nodes.volumeFechadoV387.value='.2';await t.launch();
 t.nodes.volumeFechadoV387.value='.3';await t.launch();assert.equal(t.confirmations(),2);
 assert.equal([...t.s.records.values()].filter(row=>row.financialPolicy===976).reduce((sum,row)=>sum+row.creditCents,0),0);
 assert.match(t.get('returnCalcRegisteredV973').innerText,/Abatimento da dívida registrado: R\$ 1.800,00/);
});

test('original delivery annotates fresh partial and total returns without rewriting sale, signature, stock or finance',async()=>{
 const t=setup();await t.open();const original=structuredClone(t.s.records.get(orderPath)),input={companyId:'tenant',kind:'order',sourceId:'order'};
 assert.equal((await readReturnDocumentSummaryV991(t.s.db,owner,input,now)).status,'none');
 t.start();t.nodes.volumeFechadoV387.value='.2';await t.launch();
 const before=JSON.stringify([...t.s.records]),partial=await readReturnDocumentSummaryV991(t.s.db,owner,input,now);
 assert.equal(partial.status,'partial');assert.equal(partial.lines[0].returned,.2);assert.equal(partial.lines[0].remaining,.3);assert.match(partial.lines[0].measures,/largura mista/);assert.match(partial.lines[0].measures,/5 m/);assert.equal(JSON.stringify([...t.s.records]),before);
 t.c.orcamentosGuardados=[{...original,id:'order'}];t.c.htmlPlanilhaOrcamentoGuardado=()=>'<p>Original assinado</p>';
 vm.runInContext(readFileSync(new URL('../ui/material-return-document.js',import.meta.url),'utf8'),t.c);
 const dialog=t.c.openReturnDocumentV974({kind:'order',id:'order',customer:{name:'Cliente Teste'}});await new Promise(setImmediate);
 assert.match(dialog.children[1].innerText,/Devolução parcial registrada/);assert.match(dialog.children[1].innerText,/Devolvido: 0,2 m³/);assert.match(dialog.children[1].innerText,/Permanece com o cliente: 0,3 m³/);assert.equal(dialog.children[1].innerHTML,'<p>Original assinado</p>');dialog.close();
 t.nodes.volumeFechadoV387.value='.3';await t.launch();const total=await readReturnDocumentSummaryV991(t.s.db,owner,input,now);assert.equal(total.status,'total');assert.equal(total.lines[0].remaining,0);assert.deepEqual(t.s.records.get(orderPath),original);
 const n=t.s.writes.length;await assert.rejects(readReturnDocumentSummaryV991(t.s.db,owner,{...input,companyId:'other'},now),/empresa/);await assert.rejects(readReturnDocumentSummaryV991(t.s.db,{uid:'seller',emailVerified:true},input,now),/exclusivo/);assert.equal(t.s.writes.length,n);
});

test('planed return control offers both original services only for eligible timber and persists the confirmed option',async()=>{
 const item={...line,vendaFechadaM3:false,quantidade:10,largura:10,volume:.2,volumeReal:.2,valor:100,valorMaterial:100,aplainamento:true,precoAplainamento:20,endireitamento:true,precoEndireitamento:10};const t=setup({items:[item]});await t.open();t.start();
 const control=t.walk(t.get('returnCalcPanelV973')).find(n=>n.tagName==='label'&&n.textContent.startsWith('Devolver aplainamento'));assert(control);assert.equal(control.hidden,false);const checkbox=control.children[0];assert.equal(checkbox.checked,false);
 t.nodes.quantidade.value='2';checkbox.checked=true;checkbox.onchange();assert.equal(t.nodes.previewValor.textContent,'R$ 23,40');await t.launch();const input=t.requests.find(r=>r.action==='confirm');assert.equal(input.refundProcessingV992,true);assert.match(input.processingSignature,/^[a-f0-9]{64}$/);const receipt=[...t.s.records.entries()].find(([path])=>path.includes('DevolucoesV970/')&&!path.includes('Origens'))[1];assert.equal(receipt.servicesCents,540);const stock=[...t.s.records.entries()].find(([path])=>path.includes('/sm2_estoque2/'))[1];assert.equal(stock.acabamentoV992,'aplainado');
});

test('origin is read-only while destination may differ; approved returns use chosen destination and preserve original delivery',async()=>{
 const t=setup();await t.open();const original=structuredClone(t.s.records.get(orderPath));t.start();const panel=t.get('returnCalcPanelV973'),origin=t.walk(panel).find(n=>n.tagName==='label'&&n.textContent==='Origem registrada no documento').children[0];assert.equal(origin.readOnly,true);assert.equal(origin.value,'Estoque 2');
 const dest=panel.querySelectorAll('select')[1];assert.equal(dest.disabled,false);dest.value='estoque1';await t.launch();const cmd=t.requests.find(r=>r.action==='confirm');assert.equal(cmd.destinationV993,true);assert.equal(cmd.stock,'estoque1');assert.equal(cmd.lines[0].stock,'estoque1');const stock=[...t.s.records.entries()].filter(([path])=>path.includes('/sm2_estoque1/'));assert.equal(stock.length,1);assert(![...t.s.records.keys()].some(path=>path.includes('/sm2_estoque2/')));assert.deepEqual(t.s.records.get(orderPath),original);
 const receipt=[...t.s.records.entries()].find(([path])=>path.includes('DevolucoesV970/')&&!path.includes('Origens'))[1];assert.equal(receipt.lines[0].stock,'estoque1');assert.equal(receipt.lines[0].originStockV993,'estoque2');
});
test('total mixed return can use one destination for raw, benefited and planed materials without changing origin or finishing',async()=>{
 const items=[{...line,volume:.5,estoqueOrigem:'estoque2'}, {...line,madeiraId:'area',madeira:'Forro',tipoMedida:'m2',vendaFechadaM3:false,quantidade:10,largura:10,comprimento:2,volume:2,valor:100,estoqueOrigem:'estoque2'}, {...line,vendaFechadaM3:false,quantidade:10,largura:10,comprimento:2,volume:.08,valor:100,aplainamento:true,precoAplainamento:10,estoqueOrigem:'estoque1'}];const t=setup({items});await t.open();t.start();t.findButton(t.get('returnCalcPanelV973'),'Selecionar tudo').onclick();const dest=t.get('returnCalcPanelV973').querySelectorAll('select')[1];assert.equal(dest.disabled,false);dest.value='estoque1';await t.launch();assert.equal(t.confirmations(),1);const receipt=[...t.s.records.entries()].find(([path])=>path.includes('DevolucoesV970/')&&!path.includes('Origens'))[1];assert.deepEqual(receipt.lines.map(l=>l.stock),['estoque1','estoque1','estoque1']);assert.deepEqual(receipt.lines.map(l=>l.originStockV993),['estoque2','estoque2','estoque1']);const rows=[...t.s.records.entries()].filter(([path])=>path.includes('/sm2_estoque1/')).map(([,r])=>r);assert.equal(rows.length,3);assert(rows.some(row=>row.tipoMedida==='m2'));assert(rows.some(row=>row.acabamentoV992==='aplainado'));assert(![...t.s.records.keys()].some(path=>path.includes('/sm2_estoque2/')));
});

test('finishing is visible and read-only for every selected line, independently of condition and service refund',async()=>{
 const base={...line,vendaFechadaM3:false,quantidade:1,largura:12,espessura:2.5,comprimento:3,volume:.009,valor:22.5};const t=setup({items:[{...base,aplainamento:true,precoAplainamento:10},{...base,endireitamento:true,precoEndireitamento:10},{...base}]});await t.open();const before=JSON.stringify([...t.s.records]);t.start();
 const panel=t.get('returnCalcPanelV973'),finish=t.walk(panel).find(n=>n.tagName==='label'&&n.textContent==='Acabamento do item — conforme documento').children[0],select=panel.querySelectorAll('select')[0],condition=panel.querySelectorAll('select')[2];
 assert.equal(finish.readOnly,true);assert.equal(finish.value,'Aplainado');assert.match(panel.innerText,/Se aprovado: Aplainados/);assert(select.children.some(option=>option.textContent.includes('Sem aplainamento')));
 select.value='1';select.onchange();assert.equal(finish.value,'Endireitado · Sem aplainamento');assert.match(panel.innerText,/Se aprovado: Madeira normal/);
 condition.value='damaged';condition.oninput();assert.match(panel.innerText,/Material danificado: fica fora do estoque disponível/);assert.equal(finish.value,'Endireitado · Sem aplainamento');
 select.value='2';select.onchange();assert.equal(finish.value,'Sem aplainamento');condition.value='available';condition.oninput();select.value='__all__';select.onchange();assert.match(finish.value,/Aplainado/);assert.match(finish.value,/Sem aplainamento/);assert.match(panel.innerText,/Cada material aprovado seguirá/);assert.equal(t.confirmations(),0);assert.equal(JSON.stringify([...t.s.records]),before);
});

test('missing destination stays visible outside the disclosure across previews; damaged return never enters available stock',async()=>{
 const t=setup({unknown:true});await t.open();t.start();
 const panel=t.get('returnCalcPanelV973'),selects=panel.querySelectorAll('select'),destination=selects[1],condition=selects[2];
 condition.value='damaged';condition.oninput();
 const status=t.get('returnLaunchStatusV999');assert.equal(status.hidden,false);assert.match(status.textContent,/Escolha o destino/);assert.match(status.textContent,/fora do estoque disponível/);
 await t.launch();assert.equal(t.confirmations(),0);assert.match(status.textContent,/não entra no estoque disponível/);
 panel.open=false;t.c.window.__smReturnCalcV973.preview();assert.equal(status.hidden,false);assert.match(status.textContent,/não entra no estoque disponível/);
 destination.value='estoque2';destination.oninput();await t.launch();assert.equal(t.confirmations(),1);
 const cmd=t.requests.find(row=>row.action==='confirm');assert.equal(cmd.stock,'estoque2');assert.equal(cmd.lines[0].condition,'damaged');
 assert(![...t.s.records.keys()].some(path=>/\/sm2_(estoque1|estoque2|movimentos)\//.test(path)));
 assert.match(t.get('returnCalcRegisteredV973').innerText,/Danificado/);
 t.c.window.__smReturnCalcV973.stop();assert.equal(t.get('returnLaunchStatusV999'),undefined);
});

test('uncertain confirmation remains visible near calculator without a second transaction',async()=>{
 const t=setup({lost:true});await t.open();t.start();await t.launch();
 const status=t.get('returnLaunchStatusV999');assert.equal(status.hidden,false);assert(status.textContent.length>0);
 t.get('returnCalcPanelV973').open=false;t.c.window.__smReturnCalcV973.preview();assert.equal(status.hidden,false);assert.equal(t.nodes.btnLancar.disabled,true);
 await t.launch();assert.equal(t.confirmations(),1);assert.equal(t.store.size,1);
});
