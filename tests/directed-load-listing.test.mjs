import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {employeeLoadWriteAllowed} from '../public/load-access.mjs';
const raw=readFileSync(new URL('../public/index.html',import.meta.url),'utf8'),app=JSON.parse(raw.match(/const TEMPLATE\s*=\s*("(?:\\.|[^"\\])*")/)[1]);
const slice=(a,b)=>{const start=app.indexOf(a);assert(start>=0,a);const end=app.indexOf(b,start);assert(end>start,b);return app.slice(start,end);};
function setup(){
 const fields={nomeOrigemDestino:{value:''}},queue=new Map(),disk=new Map(),alerts=[],calls={renders:0},order={id:'order',cliente:'Cliente do pedido'};
 const c={console,Date,Map,JSON,String,Number,Array,empresaV456:'tenant-A',crypto:{randomUUID:()=> 'next-group'},document:{getElementById:id=>fields[id]},orcamentosGuardados:[order],nomeClientePedido:o=>o?.cliente||'',sessaoCargaAtual:'group',carregamentos:[],lancamentos:[],producaoCalcPendente:{pedidoId:'order',itemIndex:0,linhaIndex:0,clientePedido:order.cliente},adicionarReferenciaPesoV420:x=>x,employeeLoadActor:()=>({uid:'employee',name:'Vendedor'}),attachPriceV710:x=>x,priceLoadServices:x=>x,repriceLoadsV710(){},STORAGE:{lancamentos:'summary'},COL:{cargas:'tenant-A/loads'},enfileirarOffline:(collection,id,obj,mode)=>queue.set(collection+'|'+id,{collection,id,obj,mode}),agendarSyncLancamentoV902(){},save(){disk.set('loads',JSON.stringify(c.carregamentos));disk.set('summary',JSON.stringify(c.lancamentos));},sincronizarOfflineOps:async()=>{},window:{statusEfetivoCargaV589:row=>row.cargaStatus,__v456Local:{setItem:(k,v)=>disk.set(k,v)},renderCarregamentosV392:()=>calls.renders++},salvarContador(){},atualizarPainelPacotes(){},calcPreview(){},renderLancamentosV387(){},atualizarFluxoCargaV388(){},pcAtualizarPlanilhaDirecionada(){},alert:x=>alerts.push(x)};
 vm.createContext(c);vm.runInContext(slice('function itensGrupoCargaV388(', '  async function salvarPreCargaSemBaixaV388(')+slice('// DIRECTED_LOAD_LISTING_V926','function prepararMaterialProducaoNaCalculadora(')+slice('async function salvarPreCargaSemBaixaV388(','  salvarCargaComBaixa=async function(')+slice('function guardarCarregamentoMontagemV594(','  async function fecharCarregamentoV388(')+slice('function gruposCarregamentoV392(','  function chaveLinhaV392(')+slice('function dadosClienteV407(','  function clientePendenteV407('),c);c.camposClienteV407=[['nome']];return {c,fields,queue,disk,alerts,calls,order};
}
test('directed order fills an empty load destination, preserves an existing load and falls back to its order offline',()=>{
 const s=setup();s.c.prepararDestinoPedidoCargaV926(s.order);assert.equal(s.fields.nomeOrigemDestino.value,s.order.cliente);
 s.c.carregamentos.push({id:'other',grupoCargaId:'group',cargaFluxoV388:true});s.fields.nomeOrigemDestino.value='Destino escolhido';s.c.prepararDestinoPedidoCargaV926({cliente:'Outro cliente'});assert.equal(s.fields.nomeOrigemDestino.value,'Destino escolhido');
 assert.equal(s.c.nomeClienteCargaV407([{producaoPendenteV388:{pedidoId:'order'}}]),s.order.cliente);assert.equal(s.c.clientePedidoCargaV926({producaoPendenteV388:{pedidoId:'other-tenant-order'}}),'');
 s.c.orcamentosGuardados=[];assert.equal(s.c.clientePedidoCargaV926({producaoPendenteV388:{pedidoId:'order',clientePedido:s.order.cliente}}),s.order.cliente);
});
test('launch then save preserves the same physical rows, lists the saved order first and keeps stock untouched offline',async()=>{
 const s=setup();s.c.carregamentos.push({id:'old',grupoCargaId:'old-group',atualizadoEm:1000});
 await s.c.salvarPreCargaSemBaixaV388({id:'piece',quantidade:3,volume:.18,compradorDestino:'',destino:'carga'},'estoque1');
 const launched=s.c.carregamentos[1];assert.equal(launched.compradorDestino,s.order.cliente);assert.equal(launched.producaoPendenteV388.pedidoId,'order');assert.equal(launched.cargaStatus,'montagem');
 // Re-saving an older assembly must bring it back to the beginning of the list.
 launched.atualizadoEm=1;const before=structuredClone(launched);assert.equal(s.c.guardarCarregamentoMontagemV594(),true);
 const saved=s.c.carregamentos[1];assert(saved.atualizadoEm>1000);assert.equal(saved.cargaBaixadaEm,null);assert.equal(saved.cargaFechadaEm,null);assert.equal(saved.volume,.18);assert.equal(saved.quantidade,3);assert.equal(saved.id,'piece');assert.equal(s.c.carregamentos.length,2);assert.equal(s.c.lancamentos.length,0);assert.equal(s.c.sessaoCargaAtual,'next-group');assert.equal(s.c.gruposCarregamentoV392()[0][0],'group');assert.equal(s.calls.renders,1);
 assert.equal(s.queue.size,1);assert.equal(s.queue.get('tenant-A/loads|piece').obj.atualizadoEm,saved.atualizadoEm);assert.equal(s.queue.get('tenant-A/loads|piece').mode,'set');assert(employeeLoadWriteAllowed(before,saved,{uid:'employee',name:'Vendedor'}));
 const reloaded=JSON.parse(s.disk.get('loads'));assert.equal(reloaded.length,2);assert.equal(reloaded[1].producaoPendenteV388.pedidoId,'order');assert.equal(s.c.guardarCarregamentoMontagemV594({avisar:false}),false);assert.equal(s.queue.size,1);assert.equal(s.c.carregamentos.length,2);
});
test('explicit operational destination is preserved when launching an order line',async()=>{const s=setup();await s.c.salvarPreCargaSemBaixaV388({id:'piece',compradorDestino:'Obra norte'},'estoque1');assert.equal(s.c.carregamentos[0].compradorDestino,'Obra norte');});
test('real Direct to calculator action prepares the customer without creating a load before pieces are launched',()=>{
 const s=setup();s.order.producaoFinalizadaEm=1;let destination='';s.c.document.querySelector=()=>({checked:false,dispatchEvent:()=>destination='carga'});s.c.Event=class{};s.c.fecharTelaProducao=()=>{};s.c.pcAtivarAba=()=>{};s.c.setTimeout=fn=>fn();vm.runInContext(slice('function direcionarPedidoProducaoPC(','function fecharProducaoDirecionadaPC('),s.c);s.c.direcionarPedidoProducaoPC('order');assert.equal(s.fields.nomeOrigemDestino.value,s.order.cliente);assert.equal(destination,'carga');assert.equal(s.c.carregamentos.length,0);assert.equal(s.queue.size,0);
});
test('actual closed-order piece launch and guard persist only physical load rows and source, without material-used writes',async()=>{
 const s=setup();s.order.status='confirmado';s.order.itens=[{madeiraId:'wood',tipoMedida:'m3',vendaFechadaM3:true,volume:5}];s.c.parent={__smEmployeeCan:()=>true};s.c.pedidoProducaoDados=o=>o;s.c.producaoCalcPendente=null;s.c.window.__v456Local.getItem=k=>s.disk.get(k);
 s.disk.set('pedido_carga_contexto_v930',JSON.stringify({companyId:'tenant-A',groupId:'group',pedidoId:'order',itemIndex:0}));
 await s.c.salvarPreCargaSemBaixaV388({id:'real-piece',madeiraId:'wood',tipoMedida:'m3',quantidade:3,volume:.1125,espessura:5,largura:15,comprimento:5},'estoque1');
 const row=s.c.carregamentos[0];assert.equal(row.pedidoOrigemCargaV930.pedidoId,'order');assert.equal(row.pedidoOrigemCargaV930.volumePedido,5);assert.equal(row.producaoPendenteV388,undefined);assert.equal(row.compradorDestino,'Cliente do pedido');assert.equal(s.order.materiaisUsadosProducao,undefined);
 s.c.guardarCarregamentoMontagemV594();assert.equal(s.queue.size,1);assert.equal([...s.queue.values()][0].collection,'tenant-A/loads');assert.equal(s.c.carregamentos[0].cargaBaixadaEm,null);assert.equal(JSON.parse(s.disk.get('loads'))[0].pedidoOrigemCargaV930.pedidoId,'order');
});
