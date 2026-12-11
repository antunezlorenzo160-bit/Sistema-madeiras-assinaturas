import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {confirmReturnV970,readReturnSourceV970,returnPathV970,listReturnOriginsV970,listReturnsV970} from '../Netlify/Funtions/lib/material-returns.mjs';
import {materialReturnV970,returnAllocateV970,returnPiecesV971} from '../public/material-returns.mjs';
import {fakeCrmDb,fixtureCrmSeed} from './fixtures/crm-db.mjs';
import {chProjectV938,chClientViewV938,chProfilesV938} from '../public/customer-history.mjs';
const now=Date.UTC(2026,11,11,12),owner={uid:'owner',emailVerified:true},orderPath='empresas/tenant/dados/sm2_orcamentos_guardados/registros/order';
const line={id:'line',madeiraId:'wood',madeira:'Garapeira',tipoMedida:'m3',quantidade:10,espessura:5,largura:10,comprimento:2,volume:.1,preco:1000,valorMaterial:100,valor:110,endireitamento:true,precoEndireitamento:10,valorEndireitamento:10};
function setup(kind='order'){
 const s=fakeCrmDb(fixtureCrmSeed());
 s.records.set('empresas/tenant/dados/sm2_madeiras/registros/wood',{nome:'Garapeira',tipoCadastro:'m3'});
 s.records.set(orderPath,{clienteIdV938:'client1',cliente:'Cliente já cadastrado',telefone:'49999991234',empresaId:'tenant',status:'entregue',entregueEm:now-86400000,itens:[{...structuredClone(line),valor:100}],desconto:10,acrescimoV950:{tipo:'valor',centavos:500,descricao:'Extra'}});
 if(kind==='load'){
  s.records.set('empresas/tenant/dados/sm2_carregamentos/registros/line',{...line,id:'line',grupoCargaId:'load',cargaStatus:'concluido',cargaBaixadaEm:now-86400000,compradorDestino:'Cliente já cadastrado',dadosClienteCargaV407:{nome:'Cliente já cadastrado',telefone:'49999991234',clienteIdV938:'client1'},financeiroOriginalV403:{tipoDesconto:'percentual',desconto:10,frete:20,outras:5},viagemCompartilhadaId:'trip'});
  s.records.set('empresas/tenant/dados/sm2_carregamentos/registros/neighbor',{...line,grupoCargaId:'other',cargaStatus:'concluido',cargaBaixadaEm:now-86400000,compradorDestino:'Outro cliente',viagemCompartilhadaId:'trip'});
 }
 const input={companyId:'tenant',kind,sourceId:kind==='order'?'order':'load'};
 const source=()=>readReturnSourceV970(s.db,owner,input,now);
 const command=async(quantity=2,condition='available')=>{const view=await source();return {...input,id:randomUUID(),signature:view.source.signature,revision:view.state.revision,date:'2026-12-11',reason:'Material devolvido pelo cliente',stock:'estoque1',refundServices:false,pickupCents:300,lines:[{key:'0',quantity,condition}],acknowledged:true};};
 return {...s,input,source,command,confirm:cmd=>confirmReturnV970(s.db,owner,cmd,now)};
}
test('order partial return credits discounted material only, creates stock and movement once and preserves original sale/payment documents',async()=>{
 const s=setup(),original=structuredClone(s.records.get(orderPath)),cmd=await s.command(),result=await s.confirm(cmd);
 assert.equal(result.receipt.creditCents,1800);assert.equal(result.receipt.pickupCents,300);
 assert.deepEqual(s.records.get(orderPath),original);
 const stock=[...s.records.entries()].filter(([path])=>path.includes('/sm2_estoque1/registros/'));assert.equal(stock.length,1);assert.equal(stock[0][1].quantidade,2);assert.equal(stock[0][1].volume,.02);assert.equal(stock[0][1].preco,0);
 const writes=s.writes.length;assert.equal((await s.confirm(cmd)).repeated,true);assert.equal(s.writes.length,writes);
 assert(!s.writes.some(path=>path.includes('CaixaMovimentos')||path.includes('VendasRecebimentos')||path===orderPath));
 const view=await s.source();assert.equal(view.state.returned['0'],2);
 await assert.rejects(s.confirm({...cmd,reason:'Outra confirmação'}),/outros dados/);
});
test('full and partial returns never exceed delivered quantity and cumulative rounding gives exact total material credit',async()=>{
 const s=setup();let sum=0;for(let i=0;i<3;i++)sum+=(await s.confirm(await s.command(i===2?4:3,'inspection'))).receipt.creditCents;
 assert.equal(sum,9000);const before=s.writes.length;await assert.rejects(s.confirm(await s.command(1,'inspection')),/ultrapassa/);assert.equal(s.writes.length,before);
 assert.equal([...s.records.keys()].filter(path=>path.includes('/sm2_estoque1/')).length,0);
 assert.deepEqual(returnAllocateV970(10,[1,1,1]),[4,3,3]);
});
test('load return touches only the selected customer, leaving the shared trip, neighbor and original financial data unchanged',async()=>{
 const s=setup('load'),before=new Map([...s.records].map(([key,value])=>[key,structuredClone(value)])),result=await s.confirm(await s.command(5,'damaged'));
 assert.equal(result.receipt.creditCents,4500);
 for(const [path,row]of before)assert.deepEqual(s.records.get(path),row);
 assert.equal([...s.records.keys()].filter(path=>path.includes('/sm2_estoque')).length,0);
 const origins=await listReturnOriginsV970(s.db,owner,{companyId:'tenant',kind:'load'},now);assert.equal(origins.rows.length,2);
});
test('two simultaneous confirmations of the same remaining quantity allow only one, and transaction failures cannot leave partial stock or credit',async()=>{
 const s=setup(),a=await s.command(10),b={...a,id:randomUUID()},results=await Promise.allSettled([s.confirm(a),s.confirm(b)]);
 assert.equal(results.filter(row=>row.status==='fulfilled').length,1);assert.equal([...s.records.keys()].filter(path=>path.startsWith(returnPathV970('tenant')+'/')).length,1);
 const failed=setup(),cmd=await failed.command();failed.db.failWrite=true;const before=JSON.stringify([...failed.records]);await assert.rejects(failed.confirm(cmd),/unavailable/);assert.equal(JSON.stringify([...failed.records]),before);
});
test('owner, company, latest source state and material-only credit rules are checked before any write',async()=>{
 const s=setup(),cmd=await s.command();
 for(const identity of [{uid:'seller',emailVerified:true},{uid:'owner',emailVerified:false},{uid:'foreign',emailVerified:true}])await assert.rejects(confirmReturnV970(s.db,identity,cmd,now));
 await assert.rejects(s.confirm({...cmd,companyId:'other'}));await assert.rejects(s.confirm({...cmd,refundServices:true}));await assert.rejects(s.confirm({...cmd,date:'2026-12-12'}));
 s.records.get(orderPath).itens[0].valor=120;
 await assert.rejects(s.confirm(cmd),/mudaram/);assert.equal(s.writes.length,0);
});
test('linked order/load representation cannot grant another return, and unmeasured stock stays under inspection',async()=>{
 const s=setup('load');s.records.get('empresas/tenant/dados/sm2_carregamentos/registros/line').pedidoOrigemCargaV930={orderId:'order'};
 await assert.rejects(s.source(),/pedido original/);
 const o=setup();o.records.get(orderPath).itens[0]={...line,vendaFechadaM3:true,volume:.1};
 const view=await o.source();assert.throws(()=>materialReturnV970(view.source,view.state,{lines:[{key:'0',quantity:.01,condition:'available'}],reason:'Conferir',stock:'estoque1',refundServices:false}),/avaliação/);
});
test('returns appear in client history with a separate reserved credit and do not pretend to be payments or debt abatements',async()=>{
 const s=setup(),receipt=(await s.confirm(await s.command())).receipt;
 const client=chProjectV938('clients','client1',s.records.get('empresas/tenant/dados/sm2_clientes/registros/client1'));
 const record=chProjectV938('returns',receipt.id,receipt);
 const profiles=chProfilesV938([client,record]);const profile=profiles.find(row=>row.id==='client1');
 const view=chClientViewV938([client,record],profile,{complete:true});
 assert.equal(view.summary.creditCents,1800);assert.equal(view.summary.paidCents,0);assert.equal(view.summary.receivableCents,0);assert.equal(view.summary.payableCents,0);assert.equal(view.confirmed.filter(row=>row.source==='returns').length,1);
 const history=await listReturnsV970(s.db,owner,{companyId:'tenant'},now);assert.equal(history.rows[0].id,receipt.id);
});
test('real UI requires review before confirming and recovers a lost acknowledgement by reading the same receipt',async()=>{
 const s=setup();
 class Element{
  constructor(tag,id=''){this.tagName=tag;this.id=id;this.children=[];this.dataset={};this.value='';this.listeners={};this.classList={contains:()=>false};}
  append(n){n.parent=this;this.children.push(n);}
  replaceChildren(){this.children=[];}
  add(option){this.append(option);if(!this.value)this.value=option.value;}
  setAttribute(){}
  addEventListener(type,fn){this.listeners[type]=fn;}
  querySelectorAll(selector){const tags=selector.split(',').map(x=>x.toLowerCase());return this.children.flatMap(n=>[...(tags.includes(n.tagName.toLowerCase())?[n]:[]),...n.querySelectorAll(selector)]);}
  get innerText(){return [this.textContent||'',...this.children.map(n=>n.innerText)].join('\n');}
 }
 const ids=['materialReturnsV970','returnKindV970','returnSearchV970','returnFindV970','returnHistoryV970','returnStatusV970','returnOriginsV970','returnMoreV970','returnDetailV970'],nodes=Object.fromEntries(ids.map(id=>[id,new Element('div',id)]));nodes.returnKindV970.value='order';
 let confirmations=0;const openedDocuments=[];const requests=[];const pendingStore=new Map();const sessionUser={uid:'owner',getIdToken:async()=> 'token'};
 const c={console,Intl,Date,Number,Object,String,Map,Set,JSON,Promise,crypto:{randomUUID},navigator:{onLine:true},AbortSignal:{timeout(){}},authV456:{currentUser:sessionUser},empresaV456:'tenant',crmToday:()=> '2026-12-11',crmDate:value=>/^\d{4}-\d{2}-\d{2}$/.test(value),materialReturnV970,returnPiecesV971,parent:{__smEmployeeMember:()=>({papel:'admin'})},window:{__smCrmCoreV913:{openDocument:id=>openedDocuments.push(id)},sessionStorage:{setItem:(key,value)=>pendingStore.set(key,value),getItem:key=>pendingStore.get(key)||null,removeItem:key=>pendingStore.delete(key)},addEventListener(){}},document:{getElementById:id=>nodes[id],createElement:tag=>new Element(tag)},Option:class extends Element{constructor(text,value){super('option');this.textContent=text;this.value=value;}},MutationObserver:class{observe(){}},setTimeout:fn=>fn(),fetch:async(url,options)=>{
  const input=JSON.parse(options.body);requests.push(input.action);let result;
  if(input.action==='origins')result=await listReturnOriginsV970(s.db,owner,input,now);
  else if(input.action==='source')result=await readReturnSourceV970(s.db,owner,input,now);
  else if(input.action==='confirm'){confirmations++;await confirmReturnV970(s.db,owner,input,now);const error=Error('ack lost');error.name='TimeoutError';throw error;}
  else if(input.action==='receipt'){const receipt=s.records.get(returnPathV970('tenant')+'/'+input.id);result={companyId:'tenant',receipt};}
  return {ok:true,status:200,json:async()=>result};
 }};
 vm.runInNewContext(readFileSync(new URL('../ui/material-returns.js',import.meta.url),'utf8'),c);
 const walk=node=>[node,...node.children.flatMap(walk)];
 await nodes.returnFindV970.onclick();const select=walk(nodes.returnOriginsV970).find(n=>n.textContent==='Selecionar entrega');assert(select);await select.onclick();
 assert.equal(nodes.returnOriginsV970.hidden,true);
 assert.equal(nodes.returnMoreV970.hidden,true);
 const requestCount=requests.length;
 const back=walk(nodes.returnDetailV970).find(n=>n.textContent==='← Voltar às entregas');assert(back);back.onclick();
 assert.equal(nodes.returnOriginsV970.hidden,false);
 assert.equal(nodes.returnDetailV970.children.length,0);
 assert.equal(requests.length,requestCount,'returning uses already consulted deliveries');
 const selectAgain=walk(nodes.returnOriginsV970).find(n=>n.textContent==='Selecionar entrega');assert(selectAgain);await selectAgain.onclick();
 assert.equal(nodes.returnOriginsV970.hidden,true);
 const form=walk(nodes.returnDetailV970).find(n=>n.tagName==='form'),inputs=form.querySelectorAll('input');
 const openDocument=walk(nodes.returnDetailV970).find(n=>n.textContent==='Abrir documento');assert(openDocument);
 inputs[0].value='1';openDocument.onclick();
 assert.deepEqual(openedDocuments,['order']);assert.equal(inputs[0].value,'1');
 assert.match(nodes.returnDetailV970.innerText,/Item 1 ·/);

 const launch=walk(form).find(n=>n.textContent==='Lançar peças');assert(launch);
 const calc=walk(form).find(n=>n.className==='return-calculator-v971'),measureInputs=calc.querySelectorAll('input');
 measureInputs[3].value='2';launch.onclick();
 assert.equal(inputs[0].value,'2');assert.equal(inputs[0].readOnly,true);
 form.querySelectorAll('textarea')[0].value='Conferido';form.querySelectorAll('select')[0].value='available';
 assert.equal(confirmations,0);await form.onsubmit({preventDefault(){}});
 assert.equal(confirmations,0);const confirm=walk(form).find(n=>n.textContent==='Confirmar devolução e registrar crédito');await confirm.onclick();
 assert.equal(confirmations,1);assert.match(nodes.returnStatusV970.textContent,/demorou/);assert.equal(pendingStore.size,1);
 nodes.materialReturnsV970.classList.contains=()=>true;c.mountMaterialReturnsV970();assert.match(nodes.returnDetailV970.innerText,/Conferir confirmação anterior/);
 const consult=walk(nodes.returnDetailV970).find(n=>n.textContent==='Consultar resultado desta confirmação');await consult.onclick();
 assert.match(nodes.returnDetailV970.innerText,/Comprovante de devolução/);assert.match(nodes.returnDetailV970.innerText,/18,00/);assert.equal(confirmations,1);assert.equal(pendingStore.size,0);
 assert.equal([...s.records.keys()].filter(path=>path.includes('/sm2_estoque1/')).length,1);
});
test('approved unit, area, linear and bulk returns keep their physical units and never turn piece counts into cubic volume',async()=>{
 const entries=[
  {tipoMedida:'unidade',madeiraId:'wood',madeira:'Trama',bitolaUnidadeV910:'5x5x2',qualidade:'1ª',quantidade:10,volume:10,preco:15,valor:150},
  {tipoMedida:'m2',madeiraId:'wood',madeira:'Forro',largura:10,comprimento:2,quantidade:10,volume:2,preco:50,valor:100},
  {tipoMedida:'linear',madeiraId:'wood',madeira:'Ripa',produto:'Ripa',comprimento:2,quantidade:10,volume:20,preco:5,valor:100},
  {tipoMedida:'granel',madeiraId:'wood',madeira:'Granel',quantidade:1,volume:5,preco:100,valor:500}
 ];
 for(const entry of entries){
  const s=setup();s.records.get(orderPath).itens=[entry];s.records.get(orderPath).desconto=0;s.records.set('empresas/tenant/dados/sm2_madeiras/registros/wood',{nome:entry.madeira,tipoCadastro:entry.tipoMedida,qualidade:entry.qualidade});
  const quantity=entry.tipoMedida==='granel'?1.5:2,result=await s.confirm(await s.command(quantity));
  const stock=[...s.records.entries()].find(([path])=>path.includes('/sm2_estoque1/'))[1];
  assert.equal(stock.tipoMedida,entry.tipoMedida);
  assert.equal(stock.volume,entry.tipoMedida==='unidade'?2:entry.tipoMedida==='m2'?.4:entry.tipoMedida==='linear'?4:1.5);
  assert.equal(result.receipt.lines[0].quantity,quantity);
 }
});


test('piece calculator returns measured cubic timber with original discounted credit, separate physical batches and idempotence',async()=>{
 const s=setup(),original=s.records.get(orderPath);
 original.itens[0]={...original.itens[0],vendaFechadaM3:true,quantidade:0,volume:.5,volumeReal:.5};
 const before=structuredClone(original),view=await s.source(),cmd=await s.command(.15);
 const pieces=[{espessura:5,largura:10,comprimento:2,quantidade:5},{espessura:5,largura:20,comprimento:2,quantidade:5}];
 assert.equal(returnPiecesV971(view.source.lines[0],pieces).quantity,.15);
 cmd.lines[0].pieces=pieces;
 const result=await s.confirm(cmd);
 assert.equal(result.receipt.creditCents,2700);
 assert.equal(result.receipt.lines[0].pieces.length,2);
 const stocks=[...s.records.entries()].filter(([path])=>path.includes('/sm2_estoque1/')).map(([,row])=>row);
 assert.equal(stocks.length,2);assert.deepEqual(stocks.map(row=>row.quantidade),[5,5]);
 assert.deepEqual(stocks.map(row=>row.largura),[10,20]);
 assert(Math.abs(stocks.reduce((sum,row)=>sum+row.volume,0)-.15)<1e-9);
 assert(stocks.every(row=>!row.vendaFechadaM3&&row.preco===0));
 assert.deepEqual(s.records.get(orderPath),before);
 assert.equal((await s.confirm(cmd)).repeated,true);
 assert.equal([...s.records.keys()].filter(path=>path.includes('/sm2_estoque1/')).length,2);
 const mismatch=await s.command(.01);mismatch.lines[0].pieces=pieces;
 await assert.rejects(s.confirm(mismatch),/não confere/);
 const excess=await s.command(.6);excess.lines[0].pieces=[{espessura:10,largura:10,comprimento:2,quantidade:30}];
 await assert.rejects(s.confirm(excess),/ultrapassa/);
 const counted=setup(),countedView=await counted.source();
 assert.throws(()=>returnPiecesV971(countedView.source.lines[0],[{espessura:6,largura:10,comprimento:2,quantidade:2}]),/mesmas medidas/);
});
