import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
function setup(){
 const fields=Object.fromEntries(['calcMadeira','espessura','comprimento','largura','quantidade','nomeOrigemDestino','chkEndireitamento','chkAplainamento','lastroChooseV826'].map(id=>[id,{value:'old',checked:true,focus(){}}]));fields.calcMadeira.options=[{value:'wood'}];
 const item={id:'line',tipoMedida:'m3',vendaFechadaM3:true,madeiraId:'wood',madeira:'Garapeira',volume:5,espessura:5,comprimento:5},order={id:'order',empresaId:'tenant',cliente:'Cliente',status:'confirmado',itens:[item]},disk=new Map(),events=[],permissions=new Set(['crm','orders','calculator','loads']),c={window:{__v456Local:{getItem:k=>disk.get(k),setItem:(k,v)=>disk.set(k,v)}},parent:{__smEmployeeCan:key=>permissions.has(key),__smEmployeeMember:()=>({nome:'Vendedor'})},authV456:{currentUser:{uid:'user'}},empresaV456:'tenant',orcamentosGuardados:[order],pedidoProducaoDados:o=>o,nomeClientePedido:o=>o?.cliente||'',sessaoCargaAtual:'group',carregamentos:[],madeiras:[{id:'wood',tipoCadastro:'m3'}],document:{getElementById:id=>fields[id],querySelector:()=>({checked:false,dispatchEvent:()=>events.push('carga')})},$:id=>fields[id],modoMedida:'m3fechado',producaoCalcPendente:{pedidoId:'old'},lotePacotesEmCurso:false,aplicarModoMedida:()=>events.push('m3'),preencherSelects(){},atualizarPrecoBitolaCalculadora(){},abrirInicioDestinoV492:tab=>events.push(tab),calcPreview(){},requestAnimationFrame:fn=>fn(),Event:class{},destinoSelecionado:()=> 'carga'};
 vm.createContext(c);vm.runInContext(read('ui/closed-order-load.js')+'\n'+read('ui/crm-core.js'),c);return {c,fields,item,order,disk,events,permissions};
}
test('prepare a confirmed closed-volume order sets actual-piece calculator fields without writes or material used',()=>{
 const s=setup(),before=structuredClone(s.order);s.c.atualizarPrecoBitolaCalculadora=()=>{assert.equal(s.fields.espessura.value,5);assert.equal(s.fields.comprimento.value,5);};s.c.prepareClosedOrderLoadV930('order',0);
 assert.equal(s.c.modoMedida,'m3');assert.equal(s.fields.calcMadeira.value,'wood');assert.equal(s.fields.espessura.value,5);assert.equal(s.fields.comprimento.value,5);assert.equal(s.fields.largura.value,'');assert.equal(s.fields.quantidade.value,1);assert.equal(s.fields.lastroChooseV826.value,'pieces');assert.equal(s.fields.nomeOrigemDestino.value,'Cliente');assert.equal(s.fields.chkEndireitamento.checked,false);assert.equal(s.c.producaoCalcPendente,null);assert.deepEqual(s.order,before);assert.equal(s.c.carregamentos.length,0);assert.deepEqual(s.events,['m3','carga','calculadora']);
 const piece={tipoMedida:'m3',madeiraId:'wood',espessura:5,largura:15,comprimento:5,quantidade:3};assert.equal(s.c.closedOrderLoadMetaV930(piece).pedidoId,'order');assert.equal(s.c.closedOrderLoadMetaV930(piece).volumePedido,5);
 assert.equal(s.c.closedOrderLoadMetaV930(piece).itemIndex,0);assert.throws(()=>s.c.closedOrderLoadMetaV930({...piece,madeiraId:'other'}),/madeira do pedido/);assert.throws(()=>s.c.closedOrderLoadMetaV930({...piece,vendaFechadaM3:true}),/Lance peças/);
});
test('selection is company- and session-scoped and resumes from the stored physical load rows',()=>{
 const s=setup();s.c.prepareClosedOrderLoadV930('order',0);const piece={tipoMedida:'m3',madeiraId:'wood'},meta=s.c.closedOrderLoadMetaV930(piece);
 s.c.sessaoCargaAtual='new';assert.equal(s.c.closedOrderLoadMetaV930(piece),null);
 s.c.sessaoCargaAtual='group';s.disk.clear();s.c.carregamentos=[{grupoCargaId:'group',cargaStatus:'montagem',pedidoOrigemCargaV930:meta}];assert.equal(s.c.closedOrderLoadMetaV930(piece).pedidoId,'order');
 s.c.empresaV456='other';assert.throws(()=>s.c.closedOrderLoadMetaV930(piece),/desta empresa/);
});
test('unconfirmed, delivered, foreign, excluded, missing wood, absent permissions and unfinished other loads do not prepare',()=>{
 for(const change of [s=>s.order.status='pendente',s=>s.order.status='entregue',s=>s.order.empresaId='foreign',s=>s.order.excluido=true,s=>s.c.madeiras=[],s=>s.permissions.delete('loads'),s=>s.permissions.delete('calculator'),s=>s.permissions.delete('orders'),s=>s.c.carregamentos=[{cargaFluxoV388:true,grupoCargaId:'group',cargaStatus:'montagem'}],s=>s.c.window.__smLoadRecoveryNeedsReload=true]){
 const s=setup();change(s);assert.throws(()=>s.c.prepareClosedOrderLoadV930('order',0));assert.equal(s.disk.size,0);assert.equal(s.events.length,0);
 }
});
test('CRM offers only actual confirmed linked-order closed lines and rechecks source on click',()=>{
 const s=setup(),core=s.c.window.__smCrmCoreV913,row={companyId:'tenant',status:'aberta',document:{id:'order'},publicQuote:{items:[{madeira:'Stale public snapshot'}]}};
 assert.equal(core.closedLoadItems(row)[0].name,'Garapeira');core.prepareLoad(row,0);assert.equal(s.fields.calcMadeira.value,'wood');s.order.status='pendente';assert.equal(core.closedLoadItems(row).length,0);assert.throws(()=>core.prepareLoad(row,0),/pedido confirmado/);
 s.order.status='confirmado';assert.equal(core.closedLoadItems({...row,companyId:'foreign'}).length,0);s.permissions.delete('crm');assert.equal(core.closedLoadItems(row).length,0);
});
