import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {applyProductionCalculator} from '../scripts/production-calculator-build.mjs';
const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');const start=html.indexOf('const TEMPLATE=')+15;let end=start+1;for(;end<html.length;end++){if(html[end]==='\\'){end++;continue;}if(html[end]==='"'){end++;break;}}
const app=applyProductionCalculator(JSON.parse(html.slice(start,end))),begin=app.indexOf('function prepararMaterialProducaoNaCalculadora('),finish=app.indexOf('window.prepararMaterialProducaoNaCalculadora=',begin),fn=app.slice(begin,finish);
test('reapplying calculator preparation never duplicates charged-length metadata after preview decoration',()=>{
 const original=JSON.parse(html.slice(start,end));assert.equal(app,original);assert.equal(applyProductionCalculator(app),app);
 const fields='cmdpPedido:item.compensarPerda===true,comprimentoCobradoPedido:Number(item.comprimentoCobrado||0),';
 assert.equal(fn.split(fields).length-1,1);
});
function setup(id){const fields=Object.fromEntries(['calcMadeira','precoM3','quantidade','espessura','largura','comprimento','chkEndireitamento','chkAplainamento'].map(key=>[key,{value:'',focus(){},scrollIntoView(){}}]));fields.calcMadeira.options=[{value:'',textContent:'Selecione'},{value:'pin',textContent:'Pinheiro - PIN001'}];const alerts=[],writes=[],state={fullscreen:true},used=new Map();const usageKey=(id,item,line)=>[id,item,line].join(':');const c={window:{__v456Session:{setItem:(key,value)=>used.set(key,value)}},chaveUsoProducaoCalc:usageKey,linhaProducaoCalcJaUsada:(...args)=>used.get(usageKey(...args))==='1',orcamentosGuardados:[{id:'o',itens:[{madeiraId:id,madeira:'Pinheiro',quantidade:12,espessura:2.5,largura:30,comprimento:5}],materiaisUsadosProducao:{}}],nomeClientePedido:o=>o?.cliente||'',pedidoProducaoDados:o=>o,baixaCalculadaMaterial:()=>({linhas:[{quantidade:12,espessura:2.5,largura:30,comprimento:5,equiv:12,origem:'restante'}]}),modoMedida:'m3',aplicarModoMedida(){},preencherSelects(){},$:id=>fields[id],madeiras:[{id:'pin',preco:10}],atualizarPrecoBitolaCalculadora(){fields.largura.value=0;},document:{getElementById:id=>id==='pcSplitWorkspace'?{classList:{remove:()=>state.fullscreen=false}}:id==='pcAbrirDestinoCompleto'?{}:null,querySelector:()=>({checked:false,dispatchEvent:()=>writes.push('destination')})},Event:class{},calcPreview(){},producaoCalcPendente:null,requestAnimationFrame:fn=>fn(),alert:x=>alerts.push(x),numeroProd:Number};vm.createContext(c);vm.runInContext(readFileSync(new URL('../ui/load-production-delivery.js',import.meta.url),'utf8')+fn,c);return {c,fields,alerts,writes,state};}
for(const id of [undefined,'missing','pin'])test('Use selects actual species and restores material measures with ID '+id,()=>{const s=setup(id);s.c.prepararMaterialProducaoNaCalculadora('o',0,0);assert.equal(s.fields.calcMadeira.value,'pin');assert.equal(s.fields.quantidade.value,12);assert.equal(s.fields.espessura.value,2.5);assert.equal(s.fields.largura.value,30);assert.equal(s.fields.comprimento.value,5);assert.equal(s.c.producaoCalcPendente.pedidoId,'o');assert.equal(s.alerts.length,0);assert.equal(s.state.fullscreen,false);assert.deepEqual(s.writes,['destination']);});
test('missing species reports a problem without preparing a stock operation',()=>{const s=setup();s.fields.calcMadeira.options=[{value:'',textContent:'Selecione'}];s.c.prepararMaterialProducaoNaCalculadora('o',0,0);assert.equal(s.c.producaoCalcPendente,null);assert(s.alerts[0].includes('não localizada'));assert.equal(s.writes.length,0);});

test('Use prepares fields without marking deduction and can be retried before launch',()=>{
 const s=setup('pin');s.c.prepararMaterialProducaoNaCalculadora('o',0,0);assert(!s.c.linhaProducaoCalcJaUsada('o',0,0));s.fields.quantidade.value=1;s.c.prepararMaterialProducaoNaCalculadora('o',0,0);assert.equal(s.fields.quantidade.value,12);assert.deepEqual(s.writes,['destination','destination']);assert.equal(s.c.producaoCalcPendente.pedidoId,'o');
});
test('actual deduction state ignores legacy session check marks and distinguishes queued load from physical deduction',()=>{
 const c={orcamentosGuardados:[{id:'o'}],carregamentos:[],baixaLinhaRegistradaV362:()=>false,window:{__v456Session:{getItem:()=> '1'}}};
 vm.createContext(c);const a=app.indexOf('function estadoLinhaProducaoV774('),b=app.indexOf('let producaoCalcPendente=',a);vm.runInContext(app.slice(a,b),c);
 assert.equal(c.estadoLinhaProducaoV774('o',0,0),'pendente');assert(!c.linhaProducaoCalcJaUsada('o',0,0));
 c.carregamentos.push({cargaStatus:'montagem',producaoPendenteV388:{pedidoId:'o',itemIndex:0,linhaIndex:0}});
 assert.equal(c.estadoLinhaProducaoV774('o',0,0),'na_carga');assert(c.linhaProducaoCalcJaUsada('o',0,0));assert(!c.linhaProducaoCalcJaUsada('o',1,0));
 c.carregamentos[0].cargaStatus='aguardando_conferencia';assert.equal(c.estadoLinhaProducaoV774('o',0,0),'na_carga');
 c.carregamentos[0].cargaBaixadaEm=100;assert.equal(c.estadoLinhaProducaoV774('o',0,0),'baixado');
 c.carregamentos[0].cargaArquivadaInconsistenteEm=200;assert.equal(c.estadoLinhaProducaoV774('o',0,0),'pendente');
 c.baixaLinhaRegistradaV362=()=>true;assert.equal(c.estadoLinhaProducaoV774('o',0,0),'baixado');
 assert(app.includes("?'Baixado':'Na carga'"));assert(app.includes('A saída aparece em Movimentações após fechar a carga'));
});

test('order preparation takes CMDP stock length and resets service flags for every selected line',()=>{
 const s=setup('pin'),item=s.c.orcamentosGuardados[0].itens[0];
 item.comprimento=3.25;item.comprimentoCobrado=3.5;item.compensarPerda=true;item.aplainamento=true;item.endireitamento=false;
 s.c.baixaCalculadaMaterial=()=>({linhas:[{quantidade:2,espessura:8,largura:12,comprimento:3.25,equiv:2,origem:'restante'}]});
 s.fields.chkEndireitamento.checked=true;s.c.prepararMaterialProducaoNaCalculadora('o',0,0);
 assert.equal(s.fields.comprimento.value,3.5);assert.equal(s.c.producaoCalcPendente.comprimentoMaterial,3.5);assert.equal(s.fields.chkEndireitamento.checked,false);assert.equal(s.fields.chkAplainamento.checked,true);
 item.endireitamento=true;item.aplainamento=false;s.c.prepararMaterialProducaoNaCalculadora('o',0,0);assert.equal(s.fields.chkEndireitamento.checked,true);assert.equal(s.fields.chkAplainamento.checked,false);
 item.compensarPerda=false;s.c.prepararMaterialProducaoNaCalculadora('o',0,0);assert.equal(s.fields.comprimento.value,3.25);
 item.compensarPerda=true;s.c.baixaCalculadaMaterial=()=>({linhas:[{quantidade:1,espessura:8,largura:30,comprimento:4,equiv:2,origem:'informado'}]});s.c.prepararMaterialProducaoNaCalculadora('o',0,0);assert.equal(s.fields.comprimento.value,4);
});

test('ready planed production prepares actual source length and warehouse without substituting ordered dimensions',()=>{
 const s=setup('pin');s.c.orcamentosGuardados[0].itens[0].comprimento=4.5;s.c.baixaCalculadaMaterial=()=>({erros:[],linhas:[{quantidade:1,espessura:5,largura:15,comprimento:5,equiv:1,origem:'informado',acabamentoV992:'aplainado',estoqueOrigem:'estoque2'}]});const stock={checked:false,dispatchEvent(){}};s.c.document.querySelector=selector=>selector.includes('estoqueCarga')?stock:{checked:false,dispatchEvent(){}};
 s.c.prepararMaterialProducaoNaCalculadora('o',0,0);assert.equal(s.fields.comprimento.value,5);assert.equal(s.fields.quantidade.value,1);assert.equal(stock.checked,true);assert.equal(s.c.producaoCalcPendente.acabamentoV992,'aplainado');assert.equal(s.c.producaoCalcPendente.estoqueOrigem,'estoque2');assert.equal(s.c.orcamentosGuardados[0].itens[0].comprimento,4.5);
});
