import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import * as history from '../public/customer-history.mjs';
import {CRM_STAGES} from '../public/crm.mjs';
import {readCustomerHistoryV938,linkCustomerHistoryV938} from '../Netlify/Funtions/lib/customer-history.mjs';
import {orderReceiptAction} from '../Netlify/Funtions/lib/order-receipts.mjs';
import {customerHistoryDb} from './fixtures/customer-history-db.mjs';
class Element{
 constructor(tag='div'){this.tag=tag;this.children=[];this.dataset={};this.className='';this.value='';this.ownText='';this.attributes={};this.open=false;this.classList={contains:c=>this.className.split(' ').includes(c),add:c=>{this.className+=' '+c;}};}
 set textContent(v){this.ownText=String(v);this.children=[];}get textContent(){return this.ownText+this.children.map(c=>c.textContent).join('');}
 append(...nodes){this.children.push(...nodes);}replaceChildren(...nodes){this.ownText='';this.children=[...nodes];}
 setAttribute(k,v){this.attributes[k]=v;}add(option){this.append(option);}scrollIntoView(){this.scrolled=true;}
}
const walk=node=>[node,...node.children.flatMap(walk)];
async function setup({readonly=false}={}){
 const fixture=customerHistoryDb();
 const client={nome:'Cliente de teste pago',telefone:'5548999990002'},document={numeroPedido:'24680',snapshot:{cliente:{nome:client.nome,telefone:'5511999990001'},total:250000},vencimento:'2026-12-30',parcelas:[{numero:1,centavos:250000,vencimento:'2026-12-30'}]};
 fixture.records.set('empresas/tenant/dados/sm2_clientes/registros/client1',client);
 fixture.records.set('empresas/tenant/dados/sm2_orcamentos_guardados/registros/paid-order',{cliente:client.nome,telefone:'5511999990001',status:'confirmado',itens:[{tipoMedida:'unidade',quantidade:1,valor:2500}]});
 fixture.records.set('promissoriasAssinaturaPrevia/paid-note',{empresaId:'tenant',orderId:'paid-order',status:'signed',document});
 const owner={uid:'owner',emailVerified:true};await orderReceiptAction(fixture.db,owner,{action:'order-paid',orderId:'paid-order',parcela:1,amountCents:250000,date:'2026-12-06',acknowledged:true},Date.UTC(2026,11,6,15),async()=>document);
 fixture.records.set('empresas/tenant/crmPreviaV913/only-funnel',{companyId:'tenant',contact:{name:client.nome,phone:'5511999990001'},document:{id:'paid-order'},interest:'Contato exclusivo do funil',notes:'Não listar na consulta'});
 fixture.writes.length=0;const original=structuredClone([...fixture.records]),nodes=new Map(),confirmations=[],identity=readonly?{uid:'seller',emailVerified:true}:owner;
 const node=id=>{if(!nodes.has(id))nodes.set(id,new Element());return nodes.get(id);};
 node('consultaClientesV938').className='tab active';
 const window={addEventListener(){}};
 const context={...history,CRM_STAGES,Date,Intl,JSON,Boolean,Map,Set,Number,String,AbortSignal,console,window,document:{getElementById:node,readyState:'complete',createElement:tag=>new Element(tag),body:new Element('body')},navigator:{onLine:true},parent:{__smEmployeeCan:()=>true,__smEmployeeMember:()=>({uid:identity.uid})},empresaV456:'tenant',authV456:{currentUser:{uid:identity.uid,getIdToken:async()=>identity.uid}},listaClientesV492:()=>[],MutationObserver:class{observe(){}},setInterval(){},Option:class extends Element{constructor(text,value){super('option');this.textContent=text;this.value=value;}},confirm:text=>{confirmations.push(text);return true;},fetch:async(url,options)=>{const input=JSON.parse(options.body);try{const result=await(input.action==='link'?linkCustomerHistoryV938:readCustomerHistoryV938)(fixture.db,identity,input);return {ok:true,json:async()=>result};}catch(error){return {ok:false,status:error.status||500,json:async()=>({error:error.message})};}}};
 vm.createContext(context);vm.runInContext(readFileSync(new URL('../ui/customer-history.js',import.meta.url),'utf8'),context);
 await window.__smCustomerHistoryV938.refresh();
 node('chSearchV938').value=client.nome;node('chSearchV938').oninput();
 const choose=walk(node('chResultsV938')).find(n=>n.tag==='button'&&n.className.includes('ch-result'));assert(choose);choose.onclick();
 return {...fixture,original,node,window,confirmations,get tree(){return walk(node('chCustomerV938'));}};
}
test('UI highlights unlinked paid history instead of four definitive zero balances; note confirmation reuses the payment',async()=>{
 const s=await setup(),stats=()=>s.tree.filter(n=>n.className==='ch-stat').map(n=>n.children.find(c=>c.tag==='strong').textContent);
 assert(!s.tree.some(n=>n.tag==='option'&&n.value==='crm'));assert(!s.tree.some(n=>n.tag==='strong'&&n.textContent==='Atendimentos'));assert(!s.node('chCustomerV938').textContent.includes('Não listar na consulta'));
 assert.deepEqual(stats(),['A conferir','A conferir','A conferir','A conferir']);
 const open=s.tree.find(n=>n.tag==='button'&&n.textContent==='Conferir histórico antigo (3)');assert(open);open.onclick();
 const review=s.tree.find(n=>n.tag==='details'&&n.children.some(c=>c.tag==='summary'&&c.textContent.startsWith('Registros para conferir')));assert(review.open);assert(review.scrolled);
 const note=walk(review).find(n=>n.tag==='article'&&n.children.some(c=>c.tag==='strong'&&c.textContent==='Promissórias'));assert(note);assert.match(note.textContent,/telefone diferente/);assert.match(note.textContent,/5511999990001/);
 await walk(note).find(n=>n.tag==='button'&&n.textContent==='Confirmar cliente deste registro').onclick();
 assert.deepEqual(stats(),['R$ 2.500,00','R$ 0,00','R$ 0,00','R$ 0,00']);
 assert(s.tree.some(n=>n.tag==='summary'&&n.textContent==='Pagamentos, parcelas e saldos (1)'));
 assert.match(s.confirmations[0],/5548999990002/);assert.match(s.confirmations[0],/5511999990001/);assert.match(s.confirmations[0],/não registra outra venda nem outro pagamento/);
 assert(s.writes.every(p=>p.includes('/consultaClientesPreviaV938/')));for(const [key,value]of s.original)assert.deepEqual(s.records.get(key),value);
});
test('read-only employee sees old history warning but no financial balances or binding action',async()=>{
 const s=await setup({readonly:true});assert(s.tree.some(n=>n.textContent==='Há registros antigos para conferir'));assert(!s.tree.some(n=>n.className==='ch-stat'));
 assert(!s.tree.some(n=>n.tag==='button'&&n.textContent==='Confirmar cliente deste registro'));assert.equal(s.writes.length,0);
});
