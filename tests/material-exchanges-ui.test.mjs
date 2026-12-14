import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../ui/material-exchanges.js',import.meta.url),'utf8');
function setup(){
 const nodes=new Map([['creditBudgetAmountV978',{value:''}]]),calls=[];let customer='client1',total=15000,balance=10000;
 const c={empresaV456:'tenant',authV456:{currentUser:{uid:'owner'}},window:{},document:{getElementById:id=>nodes.get(id)||null},finOwnerV722:()=>true,customerIdForBudgetV938:()=>customer,creditBudgetTotalV978:()=>total,creditMoneyLabelV978:n=>String(n),creditRequestV978:async input=>{calls.push(input);return {availableCents:balance};}};
 vm.createContext(c);vm.runInContext(source,c);const set=(key,value)=>vm.runInContext(key+'='+JSON.stringify(value),c);
 set('exchangeDraftV990',{returnIds:['return1'],kind:'order',sourceId:'original',customerId:'client1',creditLimitCents:10000});set('exchangeSessionV990','tenant:owner');set('exchangeBalanceV990',10000);
 return {c,calls,nodes,set,setCustomer:v=>customer=v,setTotal:v=>total=v,setBalance:v=>balance=v};
}
test('exchange snapshot limits planned credit to replacement total, selected returned material and actual original balance',()=>{
 const s=setup();assert.equal(s.c.exchangeSnapshotV990().returnIds[0],'return1');assert.equal(s.nodes.get('creditBudgetAmountV978').value,'100,00');
 s.setTotal(6000);s.c.exchangeSnapshotV990();assert.equal(s.nodes.get('creditBudgetAmountV978').value,'60,00');
 s.set('exchangeBalanceV990',2000);s.c.exchangeSnapshotV990();assert.equal(s.nodes.get('creditBudgetAmountV978').value,'20,00');
 s.set('exchangeBalanceV990',0);s.c.exchangeSnapshotV990();assert.equal(s.nodes.get('creditBudgetAmountV978').value,'');assert.equal(s.calls.length,0);
});
test('unverified credit, changed customer and changed company cannot save an exchange intent',()=>{
 const s=setup();s.set('exchangeBalanceV990',null);assert.throws(()=>s.c.exchangeSnapshotV990(),/saldo/);s.set('exchangeBalanceV990',10000);s.setCustomer('other');assert.throws(()=>s.c.exchangeSnapshotV990(),/cliente/);s.setCustomer('client1');s.c.empresaV456='other';assert.throws(()=>s.c.exchangeSnapshotV990(),/responsável/);
});
test('exchange balance queries only its original delivery, never unrelated client credit; draft restore can be cleared',async()=>{
 const s=setup();await s.c.exchangeRefreshV990();assert.deepEqual(JSON.parse(JSON.stringify(s.calls)),[{action:'balance',kind:'order',sourceId:'original'}]);s.c.exchangeRestoreV990({});assert.equal(s.c.exchangeSnapshotV990(),null);
});

function receiptActionSetup(){
 const s=setup();s.set('exchangeDraftV990',null);Object.assign(s.c,{orcamento:[],orcamentoGuardadoEmEdicao:null,listaClientesV492:()=>[{id:'client1',nome:'Cliente cadastrado'}]});
 class Node{constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.value='';this.textContent='';this.listeners={};}append(n){this.children.push(n);}add(n){this.append(n);}setAttribute(){}addEventListener(k,f){this.listeners[k]=f;}showModal(){this.open=true;}scrollIntoView(){this.scrolled=true;}}
 const body=new Node('body'),actions=new Node('div');Object.assign(s.c.document,{body,createElement:t=>new Node(t)});s.c.Option=class extends Node{constructor(text,value){super('option');this.textContent=text;this.value=value;}};
 const receipt={id:'r1',kind:'order',sourceId:'original',customer:{clientId:null},creditCents:2700};
 const button=s.c.mountReceiptExchangeActionV1000(actions,receipt);return {...s,actions,body,button};
}
test('receipt exchange button exposes blocking budget beside the action without discarding or writing anything',async()=>{
 const s=receiptActionSetup();s.c.orcamento.push({madeira:'Peça existente'});await s.button.onclick();
 const message=s.actions.children[1];assert.equal(message.hidden,false);assert.match(message.textContent,/Guarde o orçamento em andamento/);assert.equal(message.scrolled,true);assert.equal(s.button.disabled,false);assert.equal(s.c.orcamento.length,1);assert.equal(s.calls.length,0);assert.equal(s.body.children.length,0);
 s.c.orcamento=[];await s.button.onclick();assert.equal(s.body.children.length,1);assert.equal(s.body.children[0].open,true);assert.equal(message.hidden,true);assert.equal(s.calls.length,0);
});
test('receipt exchange authorization failure stays visible and never starts a replacement',async()=>{
 const s=receiptActionSetup();s.c.finOwnerV722=()=>false;await s.button.onclick();assert.match(s.actions.children[1].textContent,/responsável/);assert.equal(s.body.children.length,0);assert.equal(s.calls.length,0);assert.equal(s.button.disabled,false);
});

test('exchange draft may autosave before balance is ready, but confirmation still requires verified balance',()=>{
 const s=setup();s.set('exchangeBalanceV990',null);const before=JSON.stringify(s.c.exchangeSnapshotV990(false));assert.match(before,/return1/);assert.throws(()=>s.c.exchangeSnapshotV990(),/saldo/);assert.equal(s.calls.length,0);s.c.empresaV456='other';assert.equal(s.c.exchangeSnapshotV990(false),null);
});


test('linked return customer starts replacement preparation automatically and persists the same registered client',async()=>{
 const s=receiptActionSetup(),nodes=new Map(),saved=[];
 const field=id=>{if(!nodes.has(id))nodes.set(id,{value:'',dataset:{}});return nodes.get(id);};
 Object.assign(s.c,{$:field,fillBudgetExtrasV950(){},creditRefreshV978:async()=>{},budgetExtraSnapshotV950:()=>({clienteIdV938:field('orcCliente').dataset.customerIdV938}),renderOrcamento(){},abrirInicioDestinoV492:route=>saved.push(route),STORAGE:{cliente:'client'}});
 s.c.document.querySelector=()=>null;s.c.window.__v456Local={setItem:(key,value)=>saved.push(JSON.parse(value))};
 // Supply native dialog close behavior used when automatic preparation succeeds.
 const create=s.c.document.createElement;s.c.document.createElement=tag=>{const n=create(tag);n.close=()=>{n.open=false;};return n;};
 await s.c.beginExchangeV990([{id:'r1',kind:'order',sourceId:'original',customer:{clientId:'client1'},creditCents:2700}]);
 assert.equal(field('orcCliente').dataset.customerIdV938,'client1');assert.equal(field('orcCliente').value,'Cliente cadastrado');assert.equal(saved[0].clienteIdV938,'client1');assert.equal(saved.at(-1),'calculadora');assert.equal(s.body.children[0].open,false);assert.equal(s.calls.length,1);assert.equal(s.calls[0].action,'balance');
});
