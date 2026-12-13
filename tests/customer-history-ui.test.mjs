import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import * as history from '../public/customer-history.mjs';
import * as caching from '../public/customer-history-cache.mjs';
import {CRM_STAGES,crmToday} from '../public/crm.mjs';
import {readCustomerHistoryV938,linkCustomerHistoryV938} from '../Netlify/Funtions/lib/customer-history.mjs';
import {signHistoryCheckpointV941} from '../Netlify/Funtions/lib/customer-history-sync.mjs';
import {orderReceiptAction} from '../Netlify/Funtions/lib/order-receipts.mjs';
import {customerHistoryDb} from './fixtures/customer-history-db.mjs';
import {customerHistoryWatchFixture} from './fixtures/customer-history-watch.mjs';
class Element{
 constructor(tag='div'){this.tag=tag;this.style={};this.children=[];this.dataset={};this.className='';this.value='';this.ownText='';this.attributes={};this.open=false;this.classList={contains:c=>this.className.split(' ').includes(c),add:c=>{this.className+=' '+c;}};}
 set textContent(v){this.ownText=String(v);this.children=[];}get textContent(){return this.ownText+this.children.map(c=>c.textContent).join('');}
 append(...nodes){this.children.push(...nodes);}replaceChildren(...nodes){this.ownText='';this.children=[...nodes];}
 showModal(){this.open=true;}close(){this.open=false;}remove(){}setAttribute(k,v){this.attributes[k]=v;}add(option){this.append(option);}scrollIntoView(){this.scrolled=true;}
}
const walk=node=>[node,...node.children.flatMap(walk)];
async function setup({readonly=false,cacheMap=null,autoRefresh=true,select=autoRefresh,backend=null,linked=false,storageFail=false,streamFailsInitially=false,localClients=null,clientName='Cliente de teste pago'}={}){
 const fixture=backend?.fixture||customerHistoryDb(),owner={uid:'owner',emailVerified:true};
 const client={nome:clientName,telefone:'5548999990002'},document={numeroPedido:'24680',snapshot:{cliente:{nome:client.nome,telefone:'5511999990001'},total:250000},vencimento:'2026-12-30',parcelas:[{numero:1,centavos:250000,vencimento:'2026-12-30'}]};
 if(!backend){
 fixture.records.set('empresas/tenant/dados/sm2_clientes/registros/client1',client);
 fixture.records.set('empresas/tenant/dados/sm2_orcamentos_guardados/registros/paid-order',{...(linked?{clienteIdV938:'client1'}:{}),cliente:client.nome,telefone:'5511999990001',status:'confirmado',itens:[{tipoMedida:'unidade',quantidade:1,valor:2500}]});
 fixture.records.set('promissoriasAssinaturaPrevia/paid-note',{empresaId:'tenant',orderId:'paid-order',status:'signed',document});
 await orderReceiptAction(fixture.db,owner,{action:'order-paid',orderId:'paid-order',parcela:1,amountCents:250000,date:'2026-12-06',acknowledged:true},Date.UTC(2026,11,6,15),async()=>document);
 fixture.records.set('empresas/tenant/crmPreviaV913/only-funnel',{companyId:'tenant',contact:{...(linked?{clientId:'client1'}:{}),name:client.nome,phone:'5511999990001'},document:{id:'paid-order'},interest:'Contato exclusivo do funil',notes:'Não listar na consulta'});
 fixture.writes.length=0;
 }
 const watch=backend?.watch||(cacheMap?customerHistoryWatchFixture(fixture):null),serviceOptions=watch?{secret:'ui-cache-secret',streamFactory:watch.streamFactory}:{};
 if(streamFailsInitially)serviceOptions.streamFactory=async()=>{throw Error('Falha ao iniciar SDK');};
 const original=structuredClone([...fixture.records]),nodes=new Map(),confirmations=[],identity=readonly?{uid:'seller',emailVerified:true}:owner;
 const node=id=>{if(!nodes.has(id))nodes.set(id,new Element());return nodes.get(id);};
 node('consultaClientesV938').className='tab active';
 const window={addEventListener(){}};const searchTimers=new Map(),fetchCalls=[];let searchTimerId=0;
 const context={...history,...caching,...(cacheMap?{createChCacheStorageV941:()=>({get:async key=>structuredClone(cacheMap.get(key)),set:async(key,value)=>{if(storageFail)throw Error('Quota cheia');cacheMap.set(key,structuredClone(value));},delete:async key=>cacheMap.delete(key)})}:{}),CRM_STAGES,crmToday,Date,Intl,JSON,Boolean,Map,Set,Number,String,AbortSignal,console,window,document:{getElementById:node,readyState:'complete',createElement:tag=>new Element(tag),body:new Element('body')},navigator:{onLine:true},parent:{__smEmployeeCan:()=>true,__smEmployeeMember:()=>({uid:identity.uid})},empresaV456:'tenant',authV456:{currentUser:{uid:identity.uid,getIdToken:async()=>identity.uid}},listaClientesV492:()=>localClients??[{id:'client1',...client}],MutationObserver:class{observe(){}},setInterval(){},setTimeout:fn=>{searchTimers.set(++searchTimerId,fn);return searchTimerId;},clearTimeout:id=>searchTimers.delete(id),Option:class extends Element{constructor(text,value){super('option');this.textContent=text;this.value=value;}},confirm:text=>{confirmations.push(text);return true;},fetch:async(url,options)=>{const input=JSON.parse(options.body);fetchCalls.push(input);try{const result=await(input.action==='link'?linkCustomerHistoryV938:readCustomerHistoryV938)(fixture.db,identity,input,serviceOptions);return {ok:true,json:async()=>result};}catch(error){return {ok:false,status:error.status||500,json:async()=>({error:error.message})};}}};
 vm.createContext(context);vm.runInContext(readFileSync(new URL('../ui/customer-history.js',import.meta.url),'utf8'),context);
 if(autoRefresh)await window.__smCustomerHistoryV938.refresh();
 const choose=()=>{node('chSearchV938').value=client.nome;node('chSearchV938').oninput();
 const choose=walk(node('chResultsV938')).find(n=>n.tag==='button'&&n.className.includes('ch-result'));assert(choose);choose.onclick();};
 if(select)choose();
 return {...fixture,fixture,fetchCalls,searchTimers,async flushSearch(){const pending=[...searchTimers.values()];searchTimers.clear();for(const fn of pending)await fn();await settled({window});},backend:{fixture,watch},watch,serviceOptions,context,choose,original,node,window,confirmations,get tree(){return walk(node('chCustomerV938'));}};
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
const settled=async s=>{for(let n=0;n<1000&&s.window.__smCustomerHistoryV938.snapshot().running;n++)await new Promise(resolve=>setImmediate(resolve));assert.equal(s.window.__smCustomerHistoryV938.snapshot().running,false);};
test('opening the tab never scans company records; first selection prepares the copy and reload immediately uses it',async()=>{
 const cacheMap=new Map(),first=await setup({cacheMap,autoRefresh:false,linked:true});
 await first.window.__smCustomerHistoryV938.open();
 assert.equal(first.queryReads.length,0);assert.equal(first.watch.requests.length,0);assert.match(first.node('chStatusV938').textContent,/primeira consulta/);
 first.choose();await settled(first);assert.equal(cacheMap.size,1);assert.equal(first.window.__smCustomerHistoryV938.snapshot().freshness,'current');
 const reads=first.queryReads.length,second=await setup({cacheMap,autoRefresh:false,backend:first.backend});
 await second.window.__smCustomerHistoryV938.open();
 assert.equal(second.queryReads.length,reads);assert.equal(second.window.__smCustomerHistoryV938.snapshot().freshness,'cached');assert(second.window.__smCustomerHistoryV938.snapshot().rows.length>0);
 const watches=second.watch.requests.length;second.choose();await settled(second);
 assert.equal(second.queryReads.length,reads,'reopening must not reread source collections');
 assert(second.watch.requests.length>watches);assert(second.watch.requests.slice(watches).every(request=>request.addTarget.resumeToken));
 const received=second.tree.find(n=>n.className==='ch-stat').textContent;assert(received.includes('2.500,00'));
});
test('cached customer payment corrections and physical deletions update without a new company scan',async()=>{
 const cacheMap=new Map(),s=await setup({cacheMap,linked:true}),reads=s.queryReads.length;
 const receiptPath=[...s.records.keys()].find(path=>path.includes('VendasRecebimentos/')&&!path.split('VendasRecebimentos/')[1].includes('/'));
 const receipt=structuredClone(s.records.get(receiptPath));receipt.settlement.payments[0].voidedAt=Date.UTC(2026,11,7,15);s.watch.put(receiptPath,receipt);
 s.watch.remove('empresas/tenant/dados/sm2_orcamentos_guardados/registros/paid-order');
 await s.window.__smCustomerHistoryV938.refresh();
 assert.equal(s.queryReads.length,reads);
 const snapshot=s.window.__smCustomerHistoryV938.snapshot();assert(!snapshot.rows.some(r=>r.source==='orders'&&r.id==='paid-order'));
 const stats=s.tree.filter(n=>n.className==='ch-stat');assert(stats[0].textContent.includes('0,00'));assert(stats[1].textContent.includes('2.500,00'));
 assert.equal(snapshot.freshness,'current');assert(s.writes.length===0);
 const stored=[...cacheMap.values()][0];assert(!stored.rows.some(r=>r.source==='orders'&&r.id==='paid-order'));
});
test('a failed update keeps the last complete saved copy and labels displayed results as unverified',async()=>{
 const cacheMap=new Map(),s=await setup({cacheMap,linked:true}),before=structuredClone([...cacheMap]);
 s.watch.failOnce();await s.window.__smCustomerHistoryV938.refresh();
 assert.deepEqual([...cacheMap],before);assert.equal(s.window.__smCustomerHistoryV938.snapshot().freshness,'cached');assert.match(s.node('chStatusV938').textContent,/desatualizada/);
 assert(s.tree.some(n=>n.textContent==='Dados da última consulta, ainda não conferidos com o servidor.'));
});
test('permission revocation purges the active financial cache before it can be displayed again',async()=>{
 const cacheMap=new Map(),s=await setup({cacheMap,linked:true});assert.equal(cacheMap.size,1);
 s.records.set('membros/owner',{ativo:false,empresaId:'tenant'});await s.window.__smCustomerHistoryV938.refresh();
 assert.equal(s.window.__smCustomerHistoryV938.snapshot().rows.length,0);assert.equal(s.node('chCustomerV938').textContent,'');assert.equal(cacheMap.size,0);assert.equal(s.node('chRefreshV938').disabled,false);
});
test('expired native cursor rebuilds one source instead of discarding all cached company records',async()=>{
 const cacheMap=new Map(),s=await setup({cacheMap,linked:true}),reads=s.queryReads.length;
 s.watch.resetOnce();await s.window.__smCustomerHistoryV938.refresh();
 assert.equal(s.queryReads.length,reads+1);assert.equal(s.queryReads.at(-1).path,'empresas/tenant/dados/sm2_clientes/registros');assert.equal(s.window.__smCustomerHistoryV938.snapshot().freshness,'current');
});
test('storage quota failure does not erase the working consultation or report that persistence succeeded',async()=>{
 const cacheMap=new Map(),s=await setup({cacheMap,linked:true,storageFail:true});
 assert.equal(cacheMap.size,0);assert(s.window.__smCustomerHistoryV938.snapshot().rows.length>0);assert.match(s.node('chStatusV938').textContent,/Não foi possível guardar/);
});
test('pausing an update keeps the complete stored snapshot and lets the user continue later',async()=>{
 const cacheMap=new Map(),s=await setup({cacheMap,linked:true}),before=structuredClone([...cacheMap]);
 const updating=s.window.__smCustomerHistoryV938.refresh();s.node('chPauseV938').onclick();await updating;
 assert.deepEqual([...cacheMap],before);assert.match(s.node('chStatusV938').textContent,/pausada/);assert.equal(s.window.__smCustomerHistoryV938.snapshot().running,false);
 await s.window.__smCustomerHistoryV938.refresh();assert.equal(s.window.__smCustomerHistoryV938.snapshot().freshness,'current');
});
test('persistent financial data is never hydrated in a new session without online permission validation',async()=>{
 const cacheMap=new Map(),first=await setup({cacheMap,linked:true}),next=await setup({cacheMap,autoRefresh:false,backend:first.backend});
 next.context.navigator.onLine=false;await assert.rejects(next.window.__smCustomerHistoryV938.open(),/Conecte à internet/);
 assert.equal(next.window.__smCustomerHistoryV938.snapshot().rows.length,0);assert.equal(next.node('chCustomerV938').textContent,'');assert.equal(cacheMap.size,1);
});
test('initial sync failure shows loading balances rather than zero and retry recovers the existing payment without new writes',async()=>{
 const cacheMap=new Map(),s=await setup({cacheMap,linked:true,streamFailsInitially:true,select:false});s.choose();await settled(s);
 assert.equal(cacheMap.size,0);assert.equal(s.window.__smCustomerHistoryV938.snapshot().done.length,0);
 const stats=()=>s.tree.filter(n=>n.className==='ch-stat').map(n=>n.children.find(c=>c.tag==='strong').textContent);
 assert.deepEqual(stats(),['Carregando','Carregando','Carregando','Carregando']);
 assert(s.tree.some(n=>n.textContent==='A consulta ainda não terminou. Use Continuar consulta para tentar novamente.'));
 assert.equal(s.node('chRefreshV938').textContent,'Continuar consulta');assert(s.tree.some(n=>n.textContent==='Carregando histórico…'));assert(s.tree.some(n=>n.textContent==='Carregando pagamentos, parcelas e saldos…'));assert(!s.tree.some(n=>n.textContent==='Nenhum registro confirmado nesta consulta.'));
 const readBefore=s.queryReads.length;s.serviceOptions.streamFactory=s.watch.streamFactory;
 await s.window.__smCustomerHistoryV938.refresh();
 assert.deepEqual(stats(),['R$ 2.500,00','R$ 0,00','R$ 0,00','R$ 0,00']);assert.equal(cacheMap.size,1);assert.equal(s.writes.length,0);
 assert.equal(s.queryReads.filter(q=>q.path==='empresas/tenant/dados/sm2_clientes/registros').length,readBefore,'retry should continue the already loaded source rather than throw the first pages away');
});
test('balances remain marked as loading during a partial first copy even when one account is already available',async()=>{
 const s=await setup({cacheMap:new Map(),linked:true}),snapshot=s.window.__smCustomerHistoryV938.snapshot();
 delete snapshot.states.receipts;s.window.__smCustomerHistoryV938.render();
 const stats=s.tree.filter(n=>n.className==='ch-stat').map(n=>n.children.find(c=>c.tag==='strong').textContent);
 assert.deepEqual(stats,['Carregando','Carregando','Carregando','Carregando']);
 assert(s.tree.some(n=>n.textContent.startsWith('Consulta parcial:')));assert.equal(s.writes.length,0);
});
test('cards, details and installments use Portuguese labels and Brazilian dates while raw records stay intact',async()=>{
 const s=await setup({cacheMap:new Map(),linked:true});
 s.watch.put('empresas/tenant/dados/sm2_entrega_assinaturas/registros/comprovante1',{orderId:'paid-order',status:'signed',signedAt:Date.UTC(2026,11,6,15),signedName:'Cliente de teste pago'});
 await s.window.__smCustomerHistoryV938.refresh();
 const cards=s.tree.filter(n=>n.tag==='article'),delivery=cards.find(n=>n.children.some(c=>c.tag==='strong'&&c.textContent==='Comprovantes de entrega')),finance=cards.find(n=>n.children.some(c=>c.tag==='strong'&&c.textContent==='Financeiro'));
 assert(delivery.textContent.includes('Assinado'));assert(!delivery.textContent.includes('signed'));assert(finance.textContent.includes('Ativo'));assert(!finance.textContent.includes('active'));
 assert(finance.textContent.includes('06/12/2026'));assert(!finance.textContent.includes('2026-12-06'));
 walk(delivery).find(n=>n.tag==='button'&&n.textContent==='Ver detalhes').onclick();
 const dialog=s.context.document.body.children.at(-1);assert(dialog.textContent.includes('Situação: Assinado'));assert(!dialog.textContent.includes('signed'));assert(dialog.open);
 const account=s.tree.find(n=>n.tag==='details'&&n.children.some(c=>c.tag==='summary'&&c.textContent==='Pagamentos, parcelas e saldos (1)'));
 assert(account.textContent.includes('30/12/2026'));assert(account.textContent.includes('06/12/2026'));assert(!account.textContent.includes('2026-12-'));
 assert.equal(s.records.get('empresas/tenant/dados/sm2_entrega_assinaturas/registros/comprovante1').status,'signed');assert.equal(s.writes.length,0);
});
test('browser connection and timeout explanations are shown in Portuguese',async()=>{
 const s=await setup({linked:true});
 s.context.fetch=async()=>{throw Object.assign(Error('The operation was aborted due to timeout'),{name:'TimeoutError'});};
 await s.window.__smCustomerHistoryV938.refresh();assert.match(s.node('chStatusV938').textContent,/A consulta demorou para responder/);assert(!s.node('chStatusV938').textContent.includes('operation'));
 s.context.fetch=async()=>{throw Error('Failed to fetch');};await s.window.__smCustomerHistoryV938.refresh();
 assert.match(s.node('chStatusV938').textContent,/Não foi possível conectar ao servidor/);assert(!s.node('chStatusV938').textContent.includes('Failed'));
});

test('upgrade keeps old cached history and reads only the newly authorized collections',async()=>{
 const cacheMap=new Map(),first=await setup({cacheMap,linked:true});await settled(first);
 const [key,snapshot]=[...cacheMap][0],ctx=first.window.__smCustomerHistoryV938.snapshot().context,alias=ctx.cacheAliases[0];
 const legacy={...snapshot,fingerprint:alias.fingerprint,rows:snapshot.rows.filter(r=>alias.sources.includes(r.source)),states:Object.fromEntries(Object.entries(snapshot.states).filter(([source])=>alias.sources.includes(source)))};
 for(const [source,state]of Object.entries(legacy.states)){const payload=JSON.parse(Buffer.from(state.checkpoint.split('.')[0],'base64url'));state.checkpoint=signHistoryCheckpointV941({companyId:'tenant',uid:'owner',fingerprint:alias.fingerprint},source,{kind:payload.kind,resumeToken:payload.resumeToken},'ui-cache-secret');}
 cacheMap.clear();cacheMap.set(caching.chCacheKeyV941({uid:'owner',companyId:'tenant'},alias),legacy);
 first.queryReads.length=0;const second=await setup({cacheMap,autoRefresh:false,backend:first.backend});await second.window.__smCustomerHistoryV938.open();
 assert.equal(second.queryReads.length,0);assert(second.window.__smCustomerHistoryV938.snapshot().rows.some(r=>r.source==='receipts'));
 second.choose();await settled(second);assert.equal(second.window.__smCustomerHistoryV938.snapshot().freshness,'current');
 assert.deepEqual(second.queryReads.map(q=>q.path.split('/').at(-1)).sort(),['financeiroPreviaRegistrosComprasToras','financeiroPreviaRegistrosDevolucoesV970','financeiroPreviaRegistrosServicosToras'].sort());
 assert.match(second.node('chCustomerV938').textContent,/2.500,00/);
});
test('log purchase details display dimensions and outgoing payment independently from customer receipts',async()=>{
 const s=await setup({linked:true});
 const {confirmLogPurchase}=await import('../Netlify/Funtions/lib/log-purchase.mjs');
 const id='8a58eaf9-6084-4bb0-b68e-062fcf477f4b';
 await confirmLogPurchase(s.db,{uid:'owner',emailVerified:true},{companyId:'tenant',id,date:'2026-12-01',supplier:'Cliente de teste pago',reference:'Compra de Pinus',lines:[{id:'b28dedf2-646b-4981-b7ae-0de09b5ed6bd',especie:'Pinus',diametro:30,comprimento:6,quantidade:1,formula:'diametro_quadrado',unitCents:100000}],freightCents:1000,otherCents:0,freightIncluded:false,otherIncluded:false,payment:{mode:'partial',dueDate:'2026-12-30',paidDate:'2026-12-01',paidCents:10000}},Date.UTC(2026,11,6,16));
 await linkCustomerHistoryV938(s.db,{uid:'owner',emailVerified:true},{companyId:'tenant',source:'logPurchases',recordId:id,clientId:'client1',revision:0});
 await s.window.__smCustomerHistoryV938.refresh();
 const card=s.tree.find(n=>n.tag==='article'&&n.children.some(c=>c.tag==='strong'&&c.textContent==='Compras de toras'));assert(card);
 walk(card).find(n=>n.tag==='button'&&n.textContent==='Ver detalhes').onclick();
 const text=s.context.document.body.children.at(-1).textContent;assert.match(text,/Diâmetro 30 cm/);assert.match(text,/Comprimento 6 m/);assert.match(text,/0,54 m³/);assert.match(text,/Frete: R\$/);assert.match(text,/Acrescentado ao custo/);
 assert.match(s.node('chCustomerV938').textContent,/Pago registrado/);assert.match(s.node('chCustomerV938').textContent,/Pago: R\$/);
 const stats=s.tree.filter(n=>n.className==='ch-stat').map(n=>n.textContent);assert(stats.some(t=>t.includes('Recebido registrado')&&t.includes('2.500,00')));assert(stats.some(t=>t.includes('Pago registrado')&&t.includes('100,00')));
});
test('adding returns reuses the previous current cache and pages only the new returns collection',async()=>{
 const cacheMap=new Map(),first=await setup({cacheMap,linked:true});await settled(first);
 const [key,snapshot]=[...cacheMap][0],ctx=first.window.__smCustomerHistoryV938.snapshot().context,alias=ctx.cacheAliases.find(row=>row.sources.includes('logLabour')&&!row.sources.includes('returns'));assert(alias);
 const legacy={...snapshot,fingerprint:alias.fingerprint,rows:snapshot.rows.filter(row=>alias.sources.includes(row.source)),states:Object.fromEntries(Object.entries(snapshot.states).filter(([source])=>alias.sources.includes(source)))};
 for(const [source,state]of Object.entries(legacy.states)){const payload=JSON.parse(Buffer.from(state.checkpoint.split('.')[0],'base64url'));state.checkpoint=signHistoryCheckpointV941({companyId:'tenant',uid:'owner',fingerprint:alias.fingerprint},source,{kind:payload.kind,resumeToken:payload.resumeToken},'ui-cache-secret');}
 cacheMap.clear();cacheMap.set(caching.chCacheKeyV941({uid:'owner',companyId:'tenant'},alias),legacy);
 first.queryReads.length=0;const second=await setup({cacheMap,autoRefresh:false,backend:first.backend});await second.window.__smCustomerHistoryV938.open();
 assert.equal(second.queryReads.length,0);second.choose();await settled(second);assert.equal(second.window.__smCustomerHistoryV938.snapshot().freshness,'current');
 assert.deepEqual(second.queryReads.map(query=>query.path.split('/').at(-1)),['financeiroPreviaRegistrosDevolucoesV970']);
});

test('return detail separates material, debt abatement and credit and does not repeat the pre-financial wording',async()=>{
 for(const mode of ['paid','unpaid','legacy']){
  const s=await setup({linked:true}),id='8e4f2c12-4075-4397-ae52-6da7afaf4712';
  const row={companyId:'tenant',kind:'order',sourceId:'paid-order',customer:{clientId:'client1',name:'Cliente de teste pago',phone:'5511999990001'},status:'confirmed',creditStatus:mode==='unpaid'?'none':'reserved',date:'2026-12-06',reason:'Sobra',creditCents:mode==='unpaid'?0:250000,lines:[{description:'Garapeira',quantity:1,unit:'m³',condition:'available',creditCents:mode==='unpaid'?0:250000}]};
  if(mode!=='legacy'){row.financialPolicy=976;row.materialCents=250000;row.debtReductionCents=mode==='unpaid'?250000:0;row.lines[0].debtReductionCents=row.debtReductionCents;}
  s.records.set('empresas/tenant/financeiroPreviaRegistrosDevolucoesV970/'+id,row);
  await s.window.__smCustomerHistoryV938.refresh();
  const card=s.tree.find(n=>n.tag==='article'&&n.children.some(c=>c.tag==='strong'&&c.textContent==='Devoluções e créditos'));assert(card);
  walk(card).find(n=>n.tag==='button'&&n.textContent==='Ver detalhes').onclick();
  const text=s.context.document.body.children.at(-1).textContent;
  assert.match(text,/Valor do material devolvido: R\$ 2.500,00/);
  assert(!text.includes('Sem reembolso ou abatimento automático'));
  if(mode==='legacy'){assert.match(text,/Reserva de crédito no registro anterior/);assert.match(text,/crédito atual depende dos recebimentos/);}
  else{
   assert.match(text,/Abatimento da dívida registrado:/);assert.match(text,/Crédito registrado para acerto:/);
   if(mode==='unpaid'){assert.match(text,/Abatimento da dívida registrado: R\$ 2.500,00/);assert.match(text,/Crédito registrado para acerto: R\$ 0,00/);}
   else assert.match(text,/Crédito registrado para acerto: R\$ 2.500,00/);
  }
 }
});

test('return projection upgrade refreshes only return records in an existing saved consultation',async()=>{
 const cacheMap=new Map(),first=await setup({cacheMap,linked:true}),[key,cached]=[...cacheMap][0];
 delete cached.returnsProjection;cacheMap.set(key,cached);
 const before=first.queryReads.length,second=await setup({cacheMap,backend:first.backend,select:false,autoRefresh:false});
 await second.window.__smCustomerHistoryV938.open();second.choose();await settled(second);
 const reads=second.queryReads.slice(before);assert(reads.length>0);assert(reads.every(query=>query.path.includes('DevolucoesV970')),JSON.stringify(reads));
 assert.equal([...cacheMap.values()].find(snapshot=>snapshot.fingerprint===second.window.__smCustomerHistoryV938.snapshot().context.fingerprint).returnsProjection,977);
});

test('fresh PC search discovers a customer from documents without requiring a preloaded customer choice or linking names',async()=>{
 const s=await setup({autoRefresh:false,select:false,localClients:[],clientName:'Emanuel Eliceo antunez'});s.records.delete('empresas/tenant/dados/sm2_clientes/registros/client1');
 s.node('chSearchV938').value='Emanuel Eliceo antunez';s.node('chSearchV938').oninput();assert(!s.node('chResultsV938').textContent.includes('0 cliente'));assert.equal(s.queryReads.length,0);assert.equal(s.searchTimers.size,1);
 await s.flushSearch();assert.match(s.node('chResultsV938').textContent,/Emanuel Eliceo antunez/);assert.equal(s.window.__smCustomerHistoryV938.snapshot().freshness,'current');assert.equal(s.window.__smCustomerHistoryV938.snapshot().selected,'');assert.equal(s.fetchCalls.filter(c=>c.action==='link').length,0);assert.equal(s.writes.length,0);
});
test('typing coalesces first lookup, current cache searches locally, and Enter can explicitly refresh',async()=>{
 const s=await setup({autoRefresh:false,select:false,localClients:[]});for(const text of ['Cli','Cliente','Cliente de teste']){s.node('chSearchV938').value=text;s.node('chSearchV938').oninput();}assert.equal(s.searchTimers.size,1);assert.equal(s.fetchCalls.length,0);await s.flushSearch();assert.equal(s.fetchCalls.filter(c=>c.action==='page'&&c.source==='orders').length,1);
 const reads=s.fetchCalls.length;s.node('chSearchV938').value='outro nome';s.node('chSearchV938').oninput();assert.equal(s.searchTimers.size,0);assert.equal(s.fetchCalls.length,reads);assert.match(s.node('chResultsV938').textContent,/Nenhum cliente encontrado nos registros consultados/);
 let prevented=false;s.node('chSearchV938').onkeydown({key:'Enter',preventDefault(){prevented=true;}});await settled(s);assert(prevented);assert(s.fetchCalls.length>reads);
});
test('another device with an old saved consultation discovers a newly added customer through delta without rescanning all collections',async()=>{
 const cacheMap=new Map(),first=await setup({cacheMap,linked:true});const second=await setup({cacheMap,backend:first.backend,autoRefresh:false,select:false,localClients:[]});await second.window.__smCustomerHistoryV938.open();const reads=first.queryReads.length;
 first.watch.put('empresas/tenant/dados/sm2_orcamentos_guardados/registros/later-order',{cliente:'Cliente novo do celular',telefone:'49988887777',status:'entregue',itens:[{tipoMedida:'unidade',quantidade:1,valor:100}],criadoEm:Date.now(),entregueEm:Date.now()});second.node('chSearchV938').value='Cliente novo do celular';second.node('chSearchV938').oninput();await second.flushSearch();assert.match(second.node('chResultsV938').textContent,/Cliente novo do celular/);assert.equal(first.queryReads.length,reads);assert.equal(second.fetchCalls.filter(c=>c.action==='page').length,0);assert(second.fetchCalls.some(c=>c.action==='delta'));
});
test('queued lookup cannot cross company sessions and offline fresh search does not state a definitive zero',async()=>{
 const s=await setup({autoRefresh:false,select:false,localClients:[]});s.node('chSearchV938').value='Emanuel';s.node('chSearchV938').oninput();s.context.empresaV456='other';await s.flushSearch();assert.equal(s.fetchCalls.length,0);
 const offline=await setup({autoRefresh:false,select:false,localClients:[]});offline.context.navigator.onLine=false;offline.node('chSearchV938').value='Emanuel';offline.node('chSearchV938').oninput();await offline.flushSearch();assert.equal(offline.fetchCalls.length,0);assert.match(offline.node('chStatusV938').textContent,/Sem conexão/);assert(!offline.node('chResultsV938').textContent.includes('0 cliente'));
});

test('a restored search field also starts the first consultation when opening the tab on a fresh device',async()=>{
 const s=await setup({autoRefresh:false,select:false,localClients:[],clientName:'Emanuel Eliceo antunez'});s.node('chSearchV938').value='Emanuel Eliceo antunez';await s.window.__smCustomerHistoryV938.open();assert.equal(s.queryReads.length,0);assert.equal(s.searchTimers.size,1);await s.flushSearch();assert.match(s.node('chResultsV938').textContent,/Emanuel Eliceo antunez/);assert.equal(s.window.__smCustomerHistoryV938.snapshot().freshness,'current');
});

test('legacy document with different name and phone can be explicitly assigned to an existing cadastro without rewriting the sale or payment',async()=>{
 const s=await setup({autoRefresh:false,select:false,localClients:[]}),path='empresas/tenant/dados/sm2_orcamentos_guardados/registros/paid-order',order=s.records.get(path);order.cliente='Nome antigo do documento';s.records.set(path,order);await s.window.__smCustomerHistoryV938.refresh();
 s.node('chSearchV938').value='Nome antigo do documento';s.node('chSearchV938').oninput();const legacy=walk(s.node('chResultsV938')).find(n=>n.tag==='button'&&n.className.includes('ch-result'));assert(legacy);legacy.onclick();
 const card=s.tree.find(n=>n.tag==='article'&&n.children.some(c=>c.tag==='strong'&&c.textContent==='Orçamentos e pedidos'));assert(card);const select=walk(card).find(n=>n.tag==='select'&&n.attributes['aria-label']==='Cadastro correto para este registro');assert(select);select.value='client1';const before=structuredClone([...s.records].filter(([p])=>!p.includes('consultaClientesPreviaV938'))),button=walk(card).find(n=>n.tag==='button'&&n.textContent==='Confirmar vínculo deste registro');await button.onclick();
 assert.equal(s.window.__smCustomerHistoryV938.snapshot().selected,'client1');assert(s.confirmations.at(-1).includes('Nome antigo do documento'));assert(s.fetchCalls.some(c=>c.action==='link'&&c.recordId==='paid-order'&&c.clientId==='client1'));assert.deepEqual([...s.records].filter(([p])=>!p.includes('consultaClientesPreviaV938')),before);assert(s.tree.some(n=>n.className==='ch-stat'&&n.textContent.includes('2.500,00')));
});
test('legacy association requires a selected cadastro and remains unavailable to a read-only employee',async()=>{
 const s=await setup({autoRefresh:false,select:false,localClients:[]}),path='empresas/tenant/dados/sm2_orcamentos_guardados/registros/paid-order',order=s.records.get(path);order.cliente='Contato antigo diferente';s.records.set(path,order);await s.window.__smCustomerHistoryV938.refresh();s.node('chSearchV938').value='Contato antigo diferente';s.node('chSearchV938').oninput();walk(s.node('chResultsV938')).find(n=>n.tag==='button'&&n.className.includes('ch-result')).onclick();const button=s.tree.find(n=>n.tag==='button'&&n.textContent==='Confirmar vínculo deste registro');assert(button);await button.onclick();assert.equal(s.fetchCalls.filter(c=>c.action==='link').length,0);assert.match(s.node('chStatusV938').textContent,/Selecione um cadastro/);
 const read=await setup({readonly:true});assert(!read.tree.some(n=>n.tag==='button'&&n.textContent==='Confirmar vínculo deste registro'));
});
