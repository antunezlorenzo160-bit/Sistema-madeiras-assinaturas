import {normalizePurchasePaymentV757,purchasePaymentCentsV758,purchasePaidCentsV757} from '../public/purchase-payments.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';import {randomUUID} from 'node:crypto';
import {volumeToras,chaveEspecieToras,instalarAtalhosToras,prepararProximaToraV1048} from '../public/toras.mjs';import {normalizeLogPurchaseV756,groupLogPurchaseLinesV756} from '../public/log-purchase.mjs';import {financeCents} from '../public/company-finance.mjs';
const source=readFileSync(new URL('../ui/log-purchase.js',import.meta.url),'utf8');
function setup(storage=new Map()){
 const nodes={};for(const [,id]of source.matchAll(/id="([^"]+)"/g))nodes[id]={value:'',checked:false,hidden:false,disabled:false,dataset:{},textContent:'',innerHTML:'',querySelectorAll:()=>[]};
 for(const suffix of ['Mode','Due','Amount','Date','DueLabel','AmountLabel','DateLabel'])nodes['lpPay'+suffix+'V757']={value:'',checked:false,hidden:false,disabled:false,dataset:{},textContent:'',innerHTML:'',querySelectorAll:()=>[]};
 const root={querySelector:s=>nodes[s.slice(1)]},calls=[],member={papel:'admin'};let send=async()=>{throw Error('Sem resposta');};
 const c={normalizePurchasePaymentV757,purchasePaymentCentsV758,purchasePaidCentsV757,Date,AbortSignal,URLSearchParams,crypto:{randomUUID},financeCents,normalizeLogPurchaseV756,groupLogPurchaseLinesV756,volumeToras,chaveEspecieToras,instalarAtalhosToras,prepararProximaToraV1048,esc:s=>String(s).replaceAll('<','&lt;').replaceAll('>','&gt;'),num4:n=>Number(n).toFixed(4),finMoneyV722:n=>'R$'+(n/100).toFixed(2),empresaV456:'tenant',parent:{__smEmployeeMember:()=>member},navigator:{onLine:true},window:{__v456Local:{durable:true,getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)}},authV456:{currentUser:{getIdToken:async()=> 'token'}},document:{getElementById:id=>nodes[id]||null},confirm:()=>true,fixtureRoot:root,fetch:async(url,options)=>{calls.push({url,options});return send(url,options);},financeLoadedRangeV722:{from:'old'},seed:JSON.parse(storage.get('log_purchase_v756:tenant')||'null')};
 vm.createContext(c);vm.runInContext(readFileSync(new URL('../ui/purchase-payments.js',import.meta.url),'utf8').split('let purchaseAccountsStateV757')[0],c);vm.runInContext(source+"\nlogPurchaseCompanyV756='tenant';logPurchaseRootV756=fixtureRoot;logPurchaseDraftV756=seed||logFreshV756();",c);c.logFillV756();nodes.lpPayModeV757.value='credit';nodes.lpPayDueV757.value=nodes.lpDateV756.value;nodes.lpSupplierV756.value='Fornecedor';nodes.lpSpeciesV756.value='Pinus';nodes.lpDiameterV756.value='30';nodes.lpLengthV756.value='4';nodes.lpQuantityV756.value='10';nodes.lpUnitV756.value='1000';return {c,nodes,calls,storage,member,setSend:fn=>send=fn};
}
const saved=s=>JSON.parse(s.storage.get('log_purchase_v756:tenant'));
test('add/group/edit/remove draft offline without touching finance and keep remove button stable on blur',()=>{
 const s=setup();s.c.navigator.onLine=false;s.c.logAddV756();s.nodes.lpDiameterV756.value='30';s.c.logAddV756();assert.equal(saved(s).lines.length,1);assert.equal(saved(s).lines[0].quantidade,11);assert.equal(s.calls.length,0);
 const host=s.nodes.lpLinesV756;let html=host.innerHTML,replaced=0;Object.defineProperty(host,'innerHTML',{get:()=>html,set:v=>{html=v;replaced++;}});s.nodes.lpSupplierV756.value='Outro fornecedor';s.c.logStoreV756(s.c.logReadV756());s.c.logRenderV756();assert.equal(replaced,0);
 s.c.logRemoveV756({target:{closest:()=>({dataset:{lpRemove:'0'}})}});assert.equal(saved(s).lines.length,0);assert.equal(saved(s).supplier,'Outro fornecedor');assert.equal(s.calls.length,0);
});
test('uncertain request keeps immutable purchase identity after reload and retry; successful result creates no second entry',async()=>{
 const s=setup();s.c.logAddV756();await s.c.logConfirmV756();assert(saved(s).pending);assert(s.nodes.lpNewV756.disabled);const original=JSON.parse(s.calls[0].options.body).purchase;
 s.c.logRemoveV756({target:{closest:()=>({dataset:{lpRemove:'0'}})}});assert.equal(saved(s).lines.length,1);
 const resumed=setup(s.storage);resumed.nodes.lpSupplierV756.value='Do not change signed payload';resumed.setSend(async(url,options)=>{const payload=JSON.parse(options.body).purchase;assert.deepEqual(payload,original);return {ok:true,json:async()=>({receipt:{...normalizeLogPurchaseV756(payload),status:'active',revision:1}})};});await resumed.c.logConfirmV756();assert(saved(resumed).confirmed);assert.equal(saved(resumed).pending,null);assert.match(resumed.nodes.lpStatusV756.textContent,/uma única vez/);assert.equal(resumed.c.financeLoadedRangeV722,null);await resumed.c.logConfirmV756();assert.equal(resumed.calls.length,1);
});
test('offline/non-owner/temporary storage never submits and quota failure preserves original draft',async()=>{
 const s=setup();s.c.logAddV756();s.c.navigator.onLine=false;await s.c.logConfirmV756();assert.equal(s.calls.length,0);assert.equal(saved(s).pending,null);s.c.navigator.onLine=true;s.member.papel='employee';await s.c.logConfirmV756();assert.equal(s.calls.length,0);s.member.papel='admin';s.c.window.__v456Local.durable=false;await s.c.logConfirmV756();assert.equal(s.calls.length,0);
 const before=s.storage.get('log_purchase_v756:tenant');s.c.window.__v456Local.setItem=()=>{throw Error('Sem espaço');};s.c.logRemoveV756({target:{closest:()=>({dataset:{lpRemove:'0'}})}});assert.equal(s.storage.get('log_purchase_v756:tenant'),before);assert.match(s.nodes.lpStatusV756.textContent,/Sem espaço/);
});
test('late confirmation response cannot mutate a different company',async()=>{
 const s=setup();s.c.logAddV756();let done;s.setSend(async()=>new Promise(resolve=>done=resolve));const task=s.c.logConfirmV756();await new Promise(resolve=>setImmediate(resolve));assert(done);const old=s.storage.get('log_purchase_v756:tenant');s.c.empresaV456='other';done({ok:true,json:async()=>({receipt:{...normalizeLogPurchaseV756(saved(s).pending),status:'active'}})});await task;assert.equal(s.storage.get('log_purchase_v756:tenant'),old);assert.equal(s.storage.has('log_purchase_v756:other'),false);
});

test('generated app mounts purchases within Toras and non-owner guard blocks purchase controls',()=>{
 const raw=readFileSync(new URL('../public/index.html',import.meta.url),'utf8'),app=JSON.parse(raw.match(/const TEMPLATE\s*=\s*("(?:\\.|[^"\\])*")/)[1]);
 assert(app.includes('montarCompras:mountLogPurchaseV756'));assert(app.includes('function normalizeLogPurchaseV756('));assert(app.includes('data-open-log-purchase'));assert(app.includes('criarSincronismoToras, volumeToras, chaveEspecieToras'));
 const toras=readFileSync(new URL('../public/toras.mjs',import.meta.url),'utf8');assert(toras.includes("abrir.addEventListener('click', () => { montarCompras?.({dialog,doc});"),'retry mounting after owner session becomes available');
 const start=app.indexOf('function employeeActionAllowed(target){'),end=app.indexOf("document.addEventListener('click'",start),c={parent:{__smEmployeeMember:()=>({papel:'employee'}),__smEmployeeCan:()=>true},employeeNavigationRoute:()=>null};vm.createContext(c);vm.runInContext(app.slice(start,end),c);const control={id:'lpConfirmV756',dataset:{},closest:selector=>selector.includes('#torasPurchasesV756')?{}:null};assert.equal(c.employeeActionAllowed({closest:()=>control}),false);
});
test('log purchase confirmation requires condition and cash payment includes the whole purchase',async()=>{
 const s=setup();s.c.logAddV756();s.nodes.lpPayModeV757.value='';await s.c.logConfirmV756();assert.equal(s.calls.length,0);assert.match(s.nodes.lpStatusV756.textContent,/condição/);
 s.nodes.lpPayModeV757.value='cash';s.nodes.lpFreightV756.value='100';await s.c.logConfirmV756();const raw=JSON.parse(s.calls[0].options.body).purchase;assert.equal(raw.payment.mode,'cash');assert.equal(raw.payment.paidCents,normalizeLogPurchaseV756(raw).totalCents);assert.equal(raw.payment.dueDate,null);
});

test('purchase selector freezes formula per line and groups only matching methods',()=>{
 const s=setup();s.c.navigator.onLine=false;s.nodes.lpLengthV756.value='6';s.nodes.lpQuantityV756.value='1';s.nodes.lpFormulaV786.value='diametro_quadrado';s.c.logAddV756();
 assert.equal(saved(s).lines[0].formula,'diametro_quadrado');assert.match(s.nodes.lpLinesV756.innerHTML,/D² × comprimento/);assert.match(s.nodes.lpLinesV756.innerHTML,/0.5400/);
 s.nodes.lpDiameterV756.value='30';s.nodes.lpFormulaV786.value='cilindrica';s.c.logAddV756();assert.equal(saved(s).lines.length,2);assert.equal(saved(s).lines[0].formula,'diametro_quadrado');assert.equal(saved(s).lines[1].formula,'cilindrica');assert.equal(s.calls.length,0);
});

test('opening history leaves diameter/length/quantity and formula editable and permits adding a line before the read finishes',async()=>{
 const s=setup();const inputs=['lpSpeciesV756','lpDiameterV756','lpLengthV756','lpQuantityV756','lpUnitV756','lpFormulaV786'].map(id=>s.nodes[id]);s.nodes.lpDraftV756.querySelectorAll=()=>inputs;
 let finish;s.setSend(async()=>new Promise(resolve=>finish=resolve));const history=s.c.logHistoryLoadV756();await new Promise(resolve=>setImmediate(resolve));assert(finish);assert(inputs.every(input=>input.disabled===false));assert(s.nodes.lpHistoryLoadV756.disabled);assert.match(s.nodes.lpStatusV756.textContent,/já pode preencher/);
 s.nodes.lpFormulaV786.value='diametro_quadrado';s.nodes.lpLengthV756.value='6';s.nodes.lpQuantityV756.value='1';s.c.logAddV756();assert.equal(saved(s).lines.length,1);assert.equal(saved(s).lines[0].formula,'diametro_quadrado');assert.equal(saved(s).lines[0].quantidade,1);assert(inputs.every(input=>!input.disabled));
 finish({ok:true,json:async()=>({empresaId:'tenant',canWrite:true,receipts:[]})});await history;assert(inputs.every(input=>!input.disabled));assert(!s.nodes.lpHistoryLoadV756.disabled);assert.equal(saved(s).lines[0].formula,'diametro_quadrado');
});
test('a late history response cannot erase a purchase confirmed while its read was pending',async()=>{
 const s=setup();s.c.logAddV756();let finishHistory;s.setSend(async(url,options)=>{if(options.method==='GET')return new Promise(resolve=>finishHistory=resolve);const purchase=JSON.parse(options.body).purchase;return {ok:true,json:async()=>({receipt:{...normalizeLogPurchaseV756(purchase),status:'active',revision:1}})};});
 const history=s.c.logHistoryLoadV756();await new Promise(resolve=>setImmediate(resolve));await s.c.logConfirmV756();assert(saved(s).confirmed);const html=s.nodes.lpHistoryV756.innerHTML,status=s.nodes.lpStatusV756.textContent;
 finishHistory({ok:true,json:async()=>({empresaId:'tenant',canWrite:true,receipts:[]})});await history;assert.equal(s.nodes.lpHistoryV756.innerHTML,html);assert.equal(s.nodes.lpStatusV756.textContent,status);assert.match(s.nodes.lpDraftStateV797.textContent,/Nova compra/);
});
test('history failure does not lock fields, while an uncertain purchase remains immutable during history loading',async()=>{
 const s=setup();const formula=s.nodes.lpFormulaV786;s.nodes.lpDraftV756.querySelectorAll=()=>[formula,s.nodes.lpDiameterV756];await s.c.logHistoryLoadV756();assert.equal(formula.disabled,false);assert.match(s.nodes.lpStatusV756.textContent,/continua disponível/);
 s.c.logAddV756();await s.c.logConfirmV756();assert(saved(s).pending);assert(formula.disabled);await s.c.logHistoryLoadV756();assert(formula.disabled);assert.match(s.nodes.lpDraftStateV797.textContent,/confirmação pendente/);assert(s.nodes.lpNewV756.disabled);
});
