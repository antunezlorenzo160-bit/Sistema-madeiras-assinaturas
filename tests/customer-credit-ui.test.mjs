import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';import {randomUUID,webcrypto} from 'node:crypto';
import {creditMoneyV978,creditOrderSnapshotV978} from '../public/customer-credit.mjs';
const src=readFileSync(new URL('../ui/customer-credit.js',import.meta.url),'utf8');
function setup(storage=new Map()){
 const nodes=new Map(),calls=[];let clientId='client1',send=async()=>({availableCents:12000,companyId:'tenant'});
 const node=id=>{if(!nodes.has(id))nodes.set(id,{value:'',textContent:'',hidden:false});return nodes.get(id);};
 const c={crypto:{randomUUID,subtle:webcrypto.subtle},TextEncoder,Date,JSON,AbortSignal,Event:class{constructor(type){this.type=type;}},creditMoneyV978,creditOrderSnapshotV978,navigator:{onLine:true},empresaV456:'tenant',authV456:{currentUser:{uid:'owner',getIdToken:async()=> 'token'}},document:{getElementById:node},window:{dispatchEvent(){},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},__v456Local:{setItem(){}}},customerIdForBudgetV938:()=>clientId,setTimeout(){},orcamentosGuardados:[],STORAGE:{orcamentosGuardados:'orders'},renderOrcamentosGuardados(){},fetch:async(url,options)=>{const input=JSON.parse(options.body);calls.push(input);const result=await send(input);return {ok:true,json:async()=>result};}};
 vm.createContext(c);vm.runInContext(src,c);return {c,node,storage,calls,setClient:id=>clientId=id,setSend:fn=>send=fn};
}
test('budget notice uses registered ID; intended credit neither submits nor consumes and changing customer clears it',async()=>{
 const s=setup();await s.c.creditRefreshV978(true);assert.equal(s.calls[0].clientId,'client1');assert.match(s.node('creditBudgetStatusV978').textContent,/120,00/);
 s.node('creditBudgetAmountV978').value='50,00';assert.deepEqual(JSON.parse(JSON.stringify(s.c.creditIntentV978())),{customerId:'client1',amountCents:5000});assert.equal(s.calls.length,1);
 s.setClient('client2');await s.c.creditRefreshV978();assert.equal(s.node('creditBudgetAmountV978').value,'');s.node('creditBudgetAmountV978').value='121';assert.throws(()=>s.c.creditIntentV978(),/ultrapassa/);
 s.setClient(null);await s.c.creditRefreshV978();assert.equal(s.node('creditBudgetV978').hidden,true);
});
test('unknown response preserves immutable payout command across reload; retry never creates a second UUID',async()=>{
 const s=setup(),cmd={action:'refund',id:randomUUID(),clientId:'client1',amountCents:5000,date:'2026-12-12',method:'pix',reference:'test',acknowledged:true};s.setSend(async()=>{throw Error('lost');});
 await assert.rejects(s.c.creditSendV978(cmd),/conferir o resultado/);assert.deepEqual(JSON.parse(s.storage.get('customer_credit_pending_v978:tenant:owner')),cmd);
 await assert.rejects(s.c.creditSendV978({...cmd,id:randomUUID()}),/acerto pendente/);assert.equal(s.calls.length,1);
 const reload=setup(s.storage);reload.setSend(async input=>({companyId:'tenant',...input,availableCents:7000}));await reload.c.creditSendV978(reload.c.creditPendingV978());assert.equal(reload.calls[0].id,cmd.id);assert.equal(s.storage.has('customer_credit_pending_v978:tenant:owner'),false);
});
test('late response after company switch keeps original command for recovery and cannot update new company',async()=>{
 const s=setup(),cmd={action:'refund',id:randomUUID(),amountCents:1};let done;s.setSend(()=>new Promise(r=>done=r));const task=s.c.creditSendV978(cmd);for(let i=0;i<8&&!done;i++)await Promise.resolve();s.c.empresaV456='other';done({companyId:'tenant'});await assert.rejects(task,/sessão mudou/);assert(s.storage.has('customer_credit_pending_v978:tenant:owner'));assert(!s.storage.has('customer_credit_pending_v978:other:owner'));
});
test('in-app final confirmation precedes server credit consumption and retains normal write path',()=>{
 const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8'),app=JSON.parse(html.match(/const TEMPLATE\s*=\s*("(?:\\.|[^"\\])*")/)[1]),start=app.indexOf('async function confirmarCompraOrcamento(id){'),end=app.indexOf('\nasync function ',start+1),native=app.slice(start,end);
 assert(native.indexOf('await pedirConfirmacaoPedidoV1039(o)')>=0);assert(native.indexOf('if(!escolha)return;')<native.indexOf('await creditConfirmOrderV978(o,atualizado)'));assert.match(native,/else\{await gravarDoc\(COL.orcamentosGuardados,id,atualizado\)\}/);assert.match(app,/creditIntentV978:creditIntentV978\(validateCredit\)/);assert.match(app,/Crédito \/ devolver dinheiro/);assert.match(app,/Créditos de clientes/);
});

test('restoring and autosaving a pending credit draft does not require balance; explicit save remains guarded',()=>{
 const s=setup(),draft={creditIntentV978:{customerId:'client1',amountCents:2700},exchangeV990:{customerId:'client1'}};
 s.c.creditRestoreV978(draft,false);assert.equal(s.node('creditBudgetAmountV978').value,'27,00');
 assert.deepEqual(JSON.parse(JSON.stringify(s.c.creditIntentV978(false))),draft.creditIntentV978);assert.throws(()=>s.c.creditIntentV978(),/Confira o saldo/);assert.equal(s.calls.length,0);
});
test('sharing current budget waits for balance while a saved document does not query or consume credit',async()=>{
 const s=setup();await s.c.creditRefreshV978(true);s.node('creditBudgetAmountV978').value='27,00';let done;s.setSend(()=>new Promise(resolve=>done=resolve));
 const task=s.c.creditPrepareSharedDocumentV1003({dataset:{shareDocument:'orcamento'}});for(let i=0;i<10&&!done;i++)await Promise.resolve();assert(done);assert.throws(()=>s.c.creditIntentV978(),/Confira o saldo/);
 done({companyId:'tenant',availableCents:2700});await task;assert.equal(s.c.creditIntentV978().amountCents,2700);const count=s.calls.length;await s.c.creditPrepareSharedDocumentV1003({dataset:{shareDocument:'pedido'}});assert.equal(s.calls.length,count);assert(s.calls.every(c=>c.action==='balance'));
});
test('failed balance during share is recoverable and preserves typed credit and local pending command',async()=>{
 const s=setup();await s.c.creditRefreshV978(true);s.node('creditBudgetAmountV978').value='27,00';s.setSend(async()=>{throw Error('Offline');});
 await assert.rejects(s.c.creditPrepareSharedDocumentV1003({dataset:{shareDocument:'orcamento'}}),/Atualizar saldo/);assert.equal(s.node('creditBudgetAmountV978').value,'27,00');assert.equal(s.c.creditIntentV978(false).amountCents,2700);assert.equal(s.storage.size,0);
});

test('choosing the same registered exchange customer preserves credit and saves its explicit ID without a ready balance',async()=>{
 const s=setup(),client={id:'client1',nome:'Cliente correto',telefone:'49999991234'};s.c.exchangeDraftV990={customerId:'client1'};
 const alerts=[];s.c.alert=text=>alerts.push(text);s.node('orcCliente').dataset={};s.node('creditBudgetAmountV978').value='27,00';
 const raw=readFileSync(new URL('../public/index.html',import.meta.url),'utf8'),app=JSON.parse(raw.match(/const TEMPLATE\s*=\s*("(?:\\.|[^"\\])*")/)[1]);
 const choose=app.split('\n').find(line=>line.startsWith('function usarClienteV492(c){')),snapshot=app.split('\n').find(line=>line.startsWith('function budgetExtraSnapshotV950('));
 let saved,opened=0;s.c.document.querySelector=()=>({click(){opened++;}});s.c.fillBudgetExtrasV950=(o,only)=>s.c.creditRestoreV978(o,only);s.c.budgetContactV950=()=>({nome:s.node('orcCliente').value,telefone:s.node('orcTelefone').value});s.c.budgetSurchargeInputV950=()=>({centavos:0});s.c.exchangeSnapshotV990=()=>s.c.exchangeDraftV990;
 s.node('orcCliente').dispatchEvent=()=>{saved=s.c.budgetExtraSnapshotV950(false);};vm.runInContext(snapshot+'\n'+choose,s.c);
 s.c.usarClienteV492(client);assert.equal(alerts.length,0);assert.equal(opened,1);assert.equal(saved.clienteIdV938,'client1');assert.equal(saved.creditIntentV978.amountCents,2700);assert.equal(saved.exchangeV990.customerId,'client1');
 s.setSend(async()=>({companyId:'tenant',availableCents:2700}));await s.c.creditRefreshV978(true);assert.equal(s.node('creditBudgetAmountV978').value,'27,00');assert.equal(s.c.creditIntentV978().amountCents,2700);
 s.c.usarClienteV492({id:'other',nome:'Outra pessoa'});assert.match(alerts[0],/cadastro original/);assert.equal(s.node('orcCliente').dataset.customerIdV938,'client1');assert.equal(s.node('creditBudgetAmountV978').value,'27,00');
});

test('unexpected customer selection failure is shown locally instead of becoming a global interface error',()=>{
 const s=setup(),alerts=[];s.c.alert=text=>alerts.push(text);assert.doesNotThrow(()=>s.c.creditSelectCustomerV1004({id:'client1'},()=>{throw Error('Falha de seleção');}));assert.equal(alerts[0],'Falha de seleção');assert.equal(s.node('creditBudgetStatusV978').textContent,'Falha de seleção');
});
