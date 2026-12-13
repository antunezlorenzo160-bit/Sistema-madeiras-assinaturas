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
