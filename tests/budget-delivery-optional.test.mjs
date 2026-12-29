import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';import {crmDate} from '../public/crm.mjs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8'),raw=read('public/index.html'),app=JSON.parse(raw.match(/const TEMPLATE\s*=\s*("(?:\\.|[^"\\])*")/)[1]),ui=read('ui/crm.js');
function delivery(date=''){const a=ui.indexOf('  budgetDeliveryDate('),b=ui.indexOf(',\n  renderBudgetDelivery',a),c={store:{snapshot:()=>({draft:{opportunityId:'op'}})},rowFor:()=>({deliveryDate:date}),crmDate};vm.createContext(c);vm.runInContext('globalThis.bridge={'+ui.slice(a,b)+'};',c);return c.bridge;}
function budget(date='',prepareCredit=async()=>{}){
 const fields=Object.fromEntries(['orcCliente','orcTelefone','orcDesconto','orcReservaAte'].map(id=>[id,{value:''}]));fields.orcCliente.value='Cliente';fields.orcDesconto.value='0';const queue=[],alerts=[],disk=new Map(),row={id:'piece',madeiraId:'wood',madeira:'Garapeira',tipoMedida:'m3',espessura:5,largura:20,comprimento:3,quantidade:2,volume:.06,valor:150};
 // Credit lookup is an external boundary here; its behavior is covered by credit tests.
 const c={creditPrepareSharedDocumentV1003:prepareCredit,budgetExtraSnapshotV950:()=>({}),clearBudgetExtrasV950(){},customerIdForBudgetV938:()=>null,console,Date,JSON,crypto:{randomUUID:()=> 'new-budget'},parent:{__smEmployeeCan:()=>true},window:{__smCRM:{...delivery(date),onBudgetSaved(){}},__v456Session:{getItem:()=>null},__v456Local:{setItem:(k,v)=>disk.set(k,v)}},$:id=>fields[id],orcamento:[row],orcamentosGuardados:[],orcamentoGuardadoEmEdicao:null,normalizarDataReservaV380:()=>'',agruparItensMedida:x=>x,aplicarCobrancaOrcamento:x=>x,validarControleVendaLargurasV353:()=>({ok:true}),validarControleVendaComprimentosV370:()=>({ok:true}),renderOrcamentosGuardados(){},limparAvisosRegraV375(){},save(){},renderOrcamento(){},renderLancamentos(){},enfileirarOffline:(...args)=>queue.push(args),sincronizarOfflineOps:async()=>{},empresaV456:'tenant',STORAGE:{orcamentosGuardados:'orders',cliente:'customer'},COL:{orcamentosGuardados:'orders',orcamento:'draft'},alert:text=>alerts.push(text)};vm.createContext(c);vm.runInContext(read('ui/budget-price-guard.js'),c);c.avisoOrcamentoV1043=text=>alerts.push(text);const a=app.indexOf('async function guardarOrcamentoAtual(){'),b=app.indexOf('async function abrirOrcamentoGuardado(',a);vm.runInContext(app.slice(a,b),c);return {c,queue,alerts,disk};
}
test('delivery helper permits a blank date even for legacy callers and preserves explicit valid dates',()=>{assert.equal(delivery().budgetDeliveryDate(true),'');assert.equal(delivery('2026-12-16').budgetDeliveryDate(),'2026-12-16');assert.throws(()=>delivery('not-a-date').budgetDeliveryDate(),/Confira/);});
test('real budget save queues a quote without requiring or inventing a delivery date',async()=>{const s=budget();await s.c.guardarOrcamentoAtual();assert.equal(s.c.orcamentosGuardados.length,1);const saved=s.c.orcamentosGuardados[0];assert.equal(saved.status,'pendente');assert.equal(saved.dataEntrega,undefined);assert.equal(saved.itens[0].valor,150);assert.equal(s.queue[0][0],'orders');assert.equal(s.queue[0][2].dataEntrega,undefined);assert.equal(s.queue.length,2);assert(!s.alerts.some(x=>/previsão de entrega/.test(x)));});
test('CRM delivery date follows the build context and sale rules still block invalid budgets',async()=>{
 const enabled=app.includes('// CRM_V913');
 assert.equal(app.includes('crmDeliveryDate=window.__smCRM?.budgetDeliveryDate?.()'),enabled);
 const s=budget('2026-12-16');await s.c.guardarOrcamentoAtual();
 // The production build does not include the CRM date bridge. Its simulated
 // window object must not imply that this absent integration has been enabled.
 assert.equal(s.queue[0][2].dataEntrega,enabled?'2026-12-16':undefined);
 const blocked=budget();blocked.c.validarControleVendaLargurasV353=()=>({ok:false,mensagem:'width rule'});
 await blocked.c.guardarOrcamentoAtual();assert.equal(blocked.queue.length,0);assert.equal(blocked.c.orcamento.length,1);
});
test('credit preflight failure preserves the draft when credit integration is enabled',async()=>{
 const enabled=app.includes('// CUSTOMER_CREDIT_V978');
 assert.equal(app.includes('await creditPrepareSharedDocumentV1003({dataset:{shareDocument:"orcamento"}})'),enabled);
 let lookups=0;
 const s=budget('',async()=>{lookups++;throw Error('Saldo não confirmado.');});
 await s.c.guardarOrcamentoAtual();
 if(enabled){
  assert.equal(lookups,1);assert.equal(s.queue.length,0);assert.equal(s.disk.size,0);
  assert.equal(s.c.orcamentosGuardados.length,0);assert.equal(s.c.orcamento.length,1);
  assert(s.alerts.includes('Saldo não confirmado.'));
 }else{
  assert.equal(lookups,0);assert.equal(s.c.orcamentosGuardados.length,1);
  assert.equal(s.c.orcamentosGuardados[0].dataEntrega,undefined);
 }
});

