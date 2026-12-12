import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {fakeCrmDb,fixtureCrmSeed} from './fixtures/crm-db.mjs';
import {confirmReturnV970,readReturnSourceV970,listReturnOriginsV970,returnPathV970} from '../Netlify/Funtions/lib/material-returns.mjs';
import {materialReturnV970,returnPiecesV971,returnCalculatorEntryV973} from '../public/material-returns.mjs';
const now=Date.UTC(2026,11,12,12),owner={uid:'owner',emailVerified:true},orderPath='empresas/tenant/dados/sm2_orcamentos_guardados/registros/order';
const line={madeiraId:'wood',madeira:'Cedrinho',tipoMedida:'m3',espessura:4,largura:0,comprimento:5,quantidade:1,vendaFechadaM3:true,volume:.5,volumeReal:.5,valor:2000,valorMaterial:2000,estoqueOrigem:'estoque2'};
function setup({lost=false,unknown=false,store=new Map(),dbState=null}={}){
 const s=dbState||fakeCrmDb(fixtureCrmSeed());
 if(!dbState){
  s.records.set('empresas/tenant/dados/sm2_madeiras/registros/wood',{nome:'Cedrinho',tipoCadastro:'m3'});
  s.records.set(orderPath,{clienteIdV938:'client1',cliente:'Cliente Teste',telefone:'49999991234',empresaId:'tenant',status:'entregue',entregueEm:now-86400000,itens:[{...line,...(unknown?{estoqueOrigem:null}:{})}],desconto:10});
 }
 class Element{
  constructor(tag,id=''){this.tagName=tag;this.id=id;this.children=[];this.value='';this.textContent='';this.dataset={};this.listeners={};this.checked=false;this.disabled=false;this.hidden=false;const classes=new Set();this.classList={add:v=>classes.add(v),remove:v=>classes.delete(v),contains:v=>classes.has(v)};}
  append(n){n.parent=this;this.children.push(n);}
  prepend(n){n.parent=this;this.children.unshift(n);}
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(n=>n!==this);}
  replaceChildren(){this.children=[];this.textContent='';}
  add(n){this.append(n);if(!this.value)this.value=n.value;}
  setAttribute(){}
  addEventListener(t,fn){this.listeners[t]=fn;}
  querySelectorAll(selector){const tags=selector.split(',').map(x=>x.toLowerCase());return this.children.flatMap(n=>[...(tags.includes(n.tagName.toLowerCase())?[n]:[]),...n.querySelectorAll(selector)]);}
  get innerText(){return [this.textContent,...this.children.map(n=>n.innerText)].join('\n');}
 }
 const ids=['materialReturnsV970','returnKindV970','returnSearchV970','returnFindV970','returnHistoryV970','returnStatusV970','returnOriginsV970','returnMoreV970','returnDetailV970','calculadora','calcMadeira','espessura','largura','comprimento','quantidade','volumeFechadoV387','volumeGranelV384','precoM3','calcTipoM3V829','lastroChooseV826','unitThicknessV962','unitWidthV962','unitLengthV962','unitSpeciesV962','unitProductV962','chkEndireitamento','chkAplainamento','chkVerdeFechado','previewVolume','previewTotal','previewValor','labelPreview1','labelPreview2','precoBitolaAoLado','unitPriceV967','sumVolumeTopo','btnLancar'];
 const nodes=Object.fromEntries(ids.map(id=>[id,new Element('div',id)])),body=new Element('body');
 nodes.returnKindV970.value='order';nodes.calcMadeira.value='previous';nodes.largura.value='22';nodes.quantidade.value='7';
 const walk=n=>[n,...n.children.flatMap(walk)],get=id=>nodes[id]||walk(nodes.calculadora).find(n=>n.id===id);
 let confirmations=0;const requests=[],routes=[],opened=[],radios=[{checked:true,value:'carga'},{checked:false,value:'orcamento'}],local=new Map([['modo_medida_v1','linear'],['destino_lancamento_v1','carga']]);
 const c={console,Intl,Date,Number,Object,String,Map,Set,JSON,Promise,crypto:{randomUUID},navigator:{onLine:true},AbortSignal:{timeout(){}},authV456:{currentUser:{uid:'owner',getIdToken:async()=> 'token'}},empresaV456:'tenant',crmToday:()=> '2026-12-12',crmDate:v=>/^\d{4}-\d{2}-\d{2}$/.test(v),materialReturnV970,returnPiecesV971,returnCalculatorEntryV973,parent:{__smEmployeeMember:()=>({papel:'admin'})},window:{__smCrmCoreV913:{openDocument:id=>opened.push(id)},sessionStorage:{setItem:(k,v)=>store.set(k,v),getItem:k=>store.get(k)||null,removeItem:k=>store.delete(k)},__v456Local:{setItem:(k,v)=>local.set(k,v),getItem:k=>local.get(k)||null,removeItem:k=>local.delete(k)},addEventListener(){}},document:{body,getElementById:get,createElement:tag=>new Element(tag),querySelectorAll:()=>radios},Option:class extends Element{constructor(text,value){super('option');this.textContent=text;this.value=value;}},MutationObserver:class{observe(){}disconnect(){}},setTimeout:fn=>fn(),modoMedida:'linear',destinoAtual:'carga',cancelarCalculoEntradaV904(){},abrirInicioDestinoV492:tab=>routes.push(tab),calcPreview:()=>{},aplicarModoMedida:()=>{if(['granel','m3fechado'].includes(c.modoMedida)){c.destinoAtual='orcamento';radios[0].checked=false;radios[1].checked=true;}},fetch:async(url,options)=>{
  const input=JSON.parse(options.body);requests.push(input);
  let result;
  if(input.action==='origins')result=await listReturnOriginsV970(s.db,owner,input,now);
  else if(input.action==='source')result=await readReturnSourceV970(s.db,owner,input,now);
  else if(input.action==='confirm'){confirmations++;result=await confirmReturnV970(s.db,owner,input,now);if(lost){lost=false;const error=Error('Lost acknowledgement');error.name='TimeoutError';throw error;}}
  else if(input.action==='receipt')result={companyId:'tenant',receipt:s.records.get(returnPathV970('tenant')+'/'+input.id)||null};
  return {ok:true,status:200,json:async()=>result};
 }};
 vm.createContext(c);
 for(const path of ['ui/material-return-calculator.js','ui/material-returns.js'])vm.runInContext(readFileSync(new URL('../'+path,import.meta.url),'utf8'),c);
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
 const selects=t.get('returnCalcPanelV973').querySelectorAll('select');assert.equal(selects[1].value,'estoque2');assert.equal(selects[1].disabled,true);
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
 await t.launch();assert.equal(t.confirmations(),0);assert.match(t.get('returnCalcPanelV973').innerText,/Escolha Estoque 1 ou Estoque 2/);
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
