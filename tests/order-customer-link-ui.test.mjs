import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../ui/order-customer-link.js',import.meta.url),'utf8');
function setup(){
 class Node{constructor(tag){this.tag=tag;this.children=[];this.listeners={};this.textContent='';this.value='';}append(n){this.children.push(n);}add(n){this.append(n);}setAttribute(){}addEventListener(k,f){this.listeners[k]=f;}showModal(){this.open=true;}close(){this.open=false;this.listeners.close?.();}remove(){this.removed=true;}}
 const body=new Node('body'),walk=n=>[n,...n.children.flatMap(walk)],calls=[];let linked=false,confirmed=true,reloads=0;
 const c={finOwnerV722:()=>true,document:{body,createElement:t=>new Node(t),getElementById:id=>walk(body).find(n=>n.id===id&&!n.removed)},Option:class extends Node{constructor(text,value){super('option');this.textContent=text;this.value=value;}},listaClientesV492:()=>[{id:'client1',nome:'Cliente cadastrado',telefone:'49999991234'}],confirm:()=>confirmed,alert(){},exchangeRefreshV990:async()=>reloads++,creditRefreshV978:async()=>reloads++};vm.createContext(c);vm.runInContext(source,c);
 c.orderCustomerLinkRequestV1007=async input=>{calls.push(input);if(input.action==='link'){linked=true;return {row:{}};}return {companyId:'tenant',recordId:'signed-order',clientId:linked?'client1':null,revision:linked?1:0,status:'entregue',canLink:true};};
 return {c,body,calls,walk,setConfirm:v=>confirmed=v,reloads:()=>reloads};
}
test('delivered order link explicitly confirms selected ID, uses revision and refreshes actual credit without editing source',async()=>{
 const s=setup();await s.c.openOrderCustomerLinkV1007('signed-order');const all=s.walk(s.body),select=all.find(n=>n.tag==='select'),save=all.find(n=>n.textContent==='Confirmar vínculo do pedido');assert.equal(save.disabled,false);select.value='client1';await save.onclick();
 assert.deepEqual(JSON.parse(JSON.stringify(s.calls[1])),{action:'link',source:'orders',recordId:'signed-order',clientId:'client1',revision:0,active:true});assert.equal(s.calls.filter(c=>c.action==='link').length,1);assert.equal(s.reloads(),2);assert(all.some(n=>n.textContent.includes('assinatura foram preservados')));
});
test('cancelled confirmation does not link and keeps selection available',async()=>{
 const s=setup();s.setConfirm(false);await s.c.openOrderCustomerLinkV1007('signed-order');const all=s.walk(s.body);all.find(n=>n.tag==='select').value='client1';const save=all.find(n=>n.textContent==='Confirmar vínculo do pedido');await save.onclick();assert.equal(s.calls.length,1);assert.equal(save.disabled,false);assert.equal(s.reloads(),0);
});
test('revision conflict is displayed in dialog without rewriting or retrying the link',async()=>{
 const s=setup();await s.c.openOrderCustomerLinkV1007('signed-order');const all=s.walk(s.body);all.find(n=>n.tag==='select').value='client1';const save=all.find(n=>n.textContent==='Confirmar vínculo do pedido');s.c.orderCustomerLinkRequestV1007=async()=>{throw Error('O vínculo mudou. Atualize a consulta.');};await save.onclick();assert(all.some(n=>n.textContent.includes('O vínculo mudou')));assert.equal(s.reloads(),0);
});
