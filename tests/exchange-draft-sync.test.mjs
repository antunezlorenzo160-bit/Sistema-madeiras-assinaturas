import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../ui/material-exchanges.js',import.meta.url),'utf8'),meta={returnIds:['return1'],kind:'order',sourceId:'original',customerId:'client1',creditLimitCents:2700},items=[{id:'piece1',madeiraId:'wood',quantidade:1,volume:.036,valor:108},{id:'piece2',madeiraId:'wood',quantidade:1,volume:.01,valor:30}];
const copy=v=>JSON.parse(JSON.stringify(v));
function device(rows=copy(items)){
 const nodes=new Map(),writes=[],storage=new Map(),requests=[],restored=[];let scheduled=0;const field=id=>{if(!nodes.has(id))nodes.set(id,{value:'',dataset:{}});return nodes.get(id);};
 const c={empresaV456:'tenant',authV456:{currentUser:{uid:'owner'}},orcamento:rows,orcamentoGuardadoEmEdicao:null,orcamentosGuardados:[],document:{getElementById:field},window:{__v456Local:{setItem:(k,v)=>storage.set(k,v)}},$:field,STORAGE:{orcamento:'budget',cliente:'client'},COL:{orcamento:'empresas/tenant/dados/sm2_orcamento/registros'},finOwnerV722:()=>true,customerIdForBudgetV938:()=>field('orcCliente').dataset.customerIdV938||null,creditBudgetTotalV978:()=>13800,creditRestoreV978:(o,only)=>restored.push(copy(o)),budgetExtraSnapshotV950:()=>({clienteIdV938:field('orcCliente').dataset.customerIdV938,exchangeV990:c.exchangeSnapshotV990(false)}),enfileirarOffline:(col,id,obj,mode)=>writes.push({col,id,obj:copy(obj),mode}),agendarSyncLancamentoV902:()=>scheduled++,creditRequestV978:async input=>{requests.push(input);return {availableCents:2700};}};
 vm.createContext(c);vm.runInContext(source,c);vm.runInContext('exchangeRenderV990=()=>{}',c);
 return {c,field,writes,storage,requests,restored,scheduled:()=>scheduled,set:(k,v)=>vm.runInContext(k+'='+JSON.stringify(v),c)};
}
test('PC publishes actual exchange reference with shared lines; mobile restores same customer and original credit without new money writes',async()=>{
 const pc=device(),physical=copy(pc.c.orcamento);pc.set('exchangeDraftV990',meta);pc.set('exchangeSessionV990','tenant:owner');pc.field('orcCliente').dataset.customerIdV938='client1';pc.field('orcCliente').value='Cliente da troca';pc.field('orcTelefone').value='49999991234';pc.c.exchangePublishDraftV1006();
 assert.equal(pc.writes.length,2);assert(pc.writes.every(w=>w.mode==='merge'&&w.col.includes('sm2_orcamento')&&Object.keys(w.obj).length===2));assert.equal(pc.scheduled(),1);
 pc.c.exchangePublishDraftV1006();assert.equal(pc.writes.length,2);for(let i=0;i<physical.length;i++){const {exchangeDraftV1006,...rest}=pc.c.orcamento[i];assert.deepEqual(rest,physical[i]);}
 const mobile=device(copy(pc.c.orcamento));mobile.field('orcCliente').value='Outro nome digitado';mobile.c.exchangeHydrateDraftV1006();await new Promise(resolve=>setImmediate(resolve));
 assert.equal(mobile.field('orcCliente').dataset.customerIdV938,'client1');assert.equal(mobile.field('orcCliente').value,'Cliente da troca');assert.equal(mobile.restored[0].clienteIdV938,'client1');assert.equal(mobile.restored[0].creditIntentV978.amountCents,2700);assert.equal(mobile.requests[0].kind,'order');assert.equal(mobile.requests[0].sourceId,'original');assert.equal(mobile.writes.length,0);assert.equal(mobile.c.exchangeSnapshotV990().customerId,'client1');assert.equal(mobile.field('creditBudgetAmountV978').value,'27,00');
 mobile.c.exchangeHydrateDraftV1006();assert.equal(mobile.requests.length,1);
});
test('identical wood and customer text without explicit reference never invent exchange or credit',()=>{
 const s=device();s.field('orcCliente').value='Cliente da troca';s.c.exchangeHydrateDraftV1006();assert.equal(s.c.exchangeSnapshotV990(false),null);assert.equal(s.requests.length,0);assert.equal(s.writes.length,0);
});
test('foreign, mixed and incomplete references reject before applying customer or publishing any line',()=>{
 const envelope={version:1006,companyId:'tenant',exchange:meta,client:{id:'client1',nome:'Cliente',telefone:'123'}};
 for(const contexts of [[envelope,{...envelope,companyId:'other'}],[envelope,{...envelope,exchange:{...meta,sourceId:'other'}}],[envelope,null]]){const s=device(items.map((row,i)=>({...row,...(contexts[i]?{exchangeDraftV1006:copy(contexts[i])}:{})})));assert.throws(()=>s.c.exchangeHydrateDraftV1006(),/referência|diferentes/);assert.equal(s.field('orcCliente').value,'');assert.equal(s.requests.length,0);assert.equal(s.writes.length,0);}
 const s=device([{...items[0]},{...items[1],exchangeDraftV1006:{...envelope,exchange:{...meta,sourceId:'other'}}}]);s.set('exchangeDraftV990',meta);s.set('exchangeSessionV990','tenant:owner');s.field('orcCliente').dataset.customerIdV938='client1';assert.throws(()=>s.c.exchangePublishDraftV1006(),/outra troca/);assert.equal(s.writes.length,0);
});

test('Firestore key ordering and harmless contact formatting do not queue unchanged exchange context again',()=>{
 const s=device();s.set('exchangeDraftV990',meta);s.set('exchangeSessionV990','tenant:owner');s.field('orcCliente').dataset.customerIdV938='client1';s.field('orcCliente').value='Cliente da troca';s.field('orcTelefone').value='49999991234';s.c.exchangePublishDraftV1006();assert.equal(s.writes.length,2);
 const server=v=>Array.isArray(v)?v.map(server):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,server(v[k])])):v;
 for(let i=0;i<4;i++){s.c.orcamento=server(copy(s.c.orcamento));s.c.exchangePublishDraftV1006();}assert.equal(s.writes.length,2);assert.equal(s.scheduled(),1);
 s.field('orcTelefone').value='(49) 99999-1234';s.c.exchangePublishDraftV1006();assert.equal(s.writes.length,2);
 s.c.orcamento.push({id:'new-piece',quantidade:1,valor:20});s.c.exchangePublishDraftV1006();assert.equal(s.writes.length,3);assert.equal(s.writes.at(-1).id,'new-piece');assert.equal(s.scheduled(),2);
 s.c.orcamento=server(copy(s.c.orcamento));s.c.exchangePublishDraftV1006();assert.equal(s.writes.length,3);
});
