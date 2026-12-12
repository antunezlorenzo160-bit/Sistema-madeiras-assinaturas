import {seedReturnPayment} from './fixtures/return-finance.mjs';
import {saleReceiptPathV807,saveSaleReceipt,readPromissoriaPaymentOptions} from '../Netlify/Funtions/lib/sale-receipts.mjs';
import {financeCollectionPath} from '../Netlify/Funtions/lib/finance-access.mjs';
import {loadSaleKeys} from '../Netlify/Funtions/lib/load-sales.mjs';
import {saleBalanceV976,saleAccountsV807,saleInstallmentsV976} from '../public/sale-receipts.mjs';
import {orderReceiptAction,readOrderReceipt} from '../Netlify/Funtions/lib/order-receipts.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {confirmReturnV970,readReturnSourceV970,returnPathV970,listReturnOriginsV970,listReturnsV970} from '../Netlify/Funtions/lib/material-returns.mjs';
import {materialReturnV970,returnAllocateV970,returnPiecesV971,returnCalculatorEntryV973,returnAllEntriesV974,returnRemainingTotalsV974} from '../public/material-returns.mjs';
import {fakeCrmDb,fixtureCrmSeed} from './fixtures/crm-db.mjs';
import {chProjectV938,chClientViewV938,chProfilesV938} from '../public/customer-history.mjs';
const now=Date.UTC(2026,11,11,12),owner={uid:'owner',emailVerified:true},orderPath='empresas/tenant/dados/sm2_orcamentos_guardados/registros/order';
const line={id:'line',madeiraId:'wood',madeira:'Garapeira',tipoMedida:'m3',quantidade:10,espessura:5,largura:10,comprimento:2,volume:.1,preco:1000,valorMaterial:100,valor:110,endireitamento:true,precoEndireitamento:10,valorEndireitamento:10};
function setup(kind='order',payment='full'){
 const s=fakeCrmDb(fixtureCrmSeed());
 s.records.set('empresas/tenant/dados/sm2_madeiras/registros/wood',{nome:'Garapeira',tipoCadastro:'m3'});
 s.records.set(orderPath,{clienteIdV938:'client1',cliente:'Cliente já cadastrado',telefone:'49999991234',empresaId:'tenant',status:'entregue',entregueEm:now-86400000,itens:[{...structuredClone(line),valor:100}],desconto:10,acrescimoV950:{tipo:'valor',centavos:500,descricao:'Extra'}});
 if(kind==='load'){
  s.records.set('empresas/tenant/dados/sm2_carregamentos/registros/line',{...line,id:'line',grupoCargaId:'load',cargaStatus:'concluido',cargaBaixadaEm:now-86400000,compradorDestino:'Cliente já cadastrado',dadosClienteCargaV407:{nome:'Cliente já cadastrado',telefone:'49999991234',clienteIdV938:'client1'},financeiroOriginalV403:{tipoDesconto:'percentual',desconto:10,frete:20,outras:5},viagemCompartilhadaId:'trip'});
  s.records.set('empresas/tenant/dados/sm2_carregamentos/registros/neighbor',{...line,grupoCargaId:'other',cargaStatus:'concluido',cargaBaixadaEm:now-86400000,compradorDestino:'Outro cliente',viagemCompartilhadaId:'trip'});
 }
 const input={companyId:'tenant',kind,sourceId:kind==='order'?'order':'load'};
 const source=()=>{seedReturnPayment(s,kind,input.sourceId,now,payment);return readReturnSourceV970(s.db,owner,input,now);};
 const command=async(quantity=2,condition='available')=>{const view=await source();return {...input,id:randomUUID(),signature:view.source.signature,revision:view.state.revision,date:'2026-12-11',reason:'Material devolvido pelo cliente',stock:'estoque1',refundServices:false,pickupCents:300,lines:[{key:'0',quantity,condition}],acknowledged:true};};
 return {...s,input,source,command,confirm:cmd=>confirmReturnV970(s.db,owner,cmd,now)};
}
test('order partial return credits discounted material only, creates stock and movement once and preserves original sale/payment documents',async()=>{
 const s=setup(),original=structuredClone(s.records.get(orderPath)),cmd=await s.command(),result=await s.confirm(cmd);
 assert.equal(result.receipt.creditCents,1800);assert.equal(result.receipt.pickupCents,300);
 assert.deepEqual(s.records.get(orderPath),original);
 const stock=[...s.records.entries()].filter(([path])=>path.includes('/sm2_estoque1/registros/'));assert.equal(stock.length,1);assert.equal(stock[0][1].quantidade,2);assert.equal(stock[0][1].volume,.02);assert.equal(stock[0][1].preco,0);
 const writes=s.writes.length;assert.equal((await s.confirm(cmd)).repeated,true);assert.equal(s.writes.length,writes);
 assert(!s.writes.some(path=>path.includes('CaixaMovimentos')||path===orderPath));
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


test('native calculator returns to the recorded source stock and never accepts a different destination',async()=>{
 const s=setup('load'),path='empresas/tenant/dados/sm2_carregamentos/registros/line';
 s.records.get(path).estoqueOrigem='estoque2';
 const view=await s.source();assert.equal(view.source.stockOrigins['0'],'estoque2');
 const cmd={...await s.command(2),stock:'estoque1',calculator:true};
 await assert.rejects(s.confirm(cmd),/estoque de origem/);
 cmd.stock='estoque2';const result=await s.confirm(cmd);
 assert.equal(result.receipt.lines[0].stock,'estoque2');
 assert.equal([...s.records.keys()].filter(path=>path.includes('/sm2_estoque1/')).length,0);
 assert.equal([...s.records.keys()].filter(path=>path.includes('/sm2_estoque2/')).length,1);
 assert.equal((await s.confirm(cmd)).repeated,true);
});
test('closed native calculator accepts measured volume or partial pieces, preserves credit and cumulative remaining balance',async()=>{
 const s=setup(),saved=s.records.get(orderPath);
 saved.itens[0]={...saved.itens[0],vendaFechadaM3:true,largura:0,quantidade:1,volume:.5,volumeReal:.5};
 const before=structuredClone(saved),view=await s.source();
 const closed=returnCalculatorEntryV973(view.source.lines[0],view.state,{mode:'m3fechado',volume:'.2',condition:'available'});
 const command={...await s.command(.2),calculator:true,stock:'estoque2',lines:[closed]};
 const receipt=(await s.confirm(command)).receipt;
 assert.equal(receipt.creditCents,3600);
 const stock=[...s.records.entries()].find(([path])=>path.includes('/sm2_estoque2/'))[1];
 assert.equal(stock.quantidade,0);assert.equal(stock.volume,.2);assert.equal(stock.returnClosedVolumeV973,true);assert.equal(stock.lastroM3V825,true);
 const latest=await s.source();
 const piece=returnCalculatorEntryV973(latest.source.lines[0],latest.state,{mode:'m3',espessura:5,largura:10,comprimento:2,quantidade:5,condition:'available'});
 assert.equal(piece.quantity,.05);
 const second=await s.confirm({...await s.command(.05),calculator:true,stock:'estoque2',lines:[piece]});
 assert.equal(second.receipt.creditCents,900);assert.deepEqual(saved,before);
 assert.throws(()=>returnCalculatorEntryV973(latest.source.lines[0],latest.state,{mode:'m3fechado',volume:'.4',condition:'available'}),/saldo/);
 assert.throws(()=>returnCalculatorEntryV973(latest.source.lines[0],latest.state,{mode:'m3',espessura:5,largura:0,comprimento:2,quantidade:5,condition:'available'}),/Confira/);
});
test('source-stock metadata does not invalidate existing receipt signatures and original unit/area/linear quantities stay authoritative',async()=>{
 const s=setup(),first=await s.source();
 s.records.get(orderPath).itens[0].estoqueOrigem='verde2';
 const second=await s.source();assert.equal(first.source.signature,second.source.signature);assert.equal(second.source.stockOrigins['0'],'estoque2');
 for(const kind of ['unidade','m2','linear']){
  const physical={...line,tipoMedida:kind,bitolaUnidadeV910:'5x10x2',qualidade:'1ª'};
  const row={key:'0',physical,scale:1,soldUnits:10},state={returned:{}};
  const entry=returnCalculatorEntryV973(row,state,{mode:kind,espessura:5,largura:10,comprimento:2,quantidade:2,condition:'inspection'});
  assert.equal(entry.quantity,2);
  if(kind!=='unidade')assert.throws(()=>returnCalculatorEntryV973(row,state,{mode:kind,largura:20,comprimento:3,quantidade:2,condition:'inspection'}),/medidas/);
 }
});


test('order-linked delivered loads resolve original stock without borrowing another item or shared trip',async()=>{
 const s=setup();
 const root='empresas/tenant/dados/sm2_carregamentos/registros/';
 s.records.set(root+'delivered',{...line,grupoCargaId:'related',cargaStatus:'concluido',cargaBaixadaEm:now-100,pedidoOrigemCargaV930:{pedidoId:'order',itemIndex:0},estoqueOrigem:'verde2'});
 s.records.set(root+'other-item',{...line,grupoCargaId:'related',cargaStatus:'concluido',cargaBaixadaEm:now-100,pedidoOrigemCargaV930:{pedidoId:'order',itemIndex:1},estoqueOrigem:'estoque1'});
 const source=await s.source();assert.equal(source.source.stockOrigins['0'],'estoque2');
 s.records.set(root+'second-source',{...s.records.get(root+'delivered'),estoqueOrigem:'estoque1'});
 assert.equal((await s.source()).source.stockOrigins['0'],null,'mixed origins require an explicit choice');
});


test('full return includes exactly every remaining line, preserves source stocks and is atomic up to 200 materials',async()=>{
 const s=setup(),order=s.records.get(orderPath);
 order.itens=Array.from({length:200},(_,index)=>({...line,quantidade:1,volume:.01,valor:100,valorMaterial:100,estoqueOrigem:index%2?'estoque2':'estoque1'}));
 const view=await s.source(),entries=returnAllEntriesV974(view.source,view.state,'available','estoque1');
 const cmd={...await s.command(1),calculator:true,all:true,lines:entries};
 assert(JSON.stringify(cmd).length<32000);
 const missing={...cmd,id:randomUUID(),lines:entries.slice(1)};await assert.rejects(s.confirm(missing),/todos os materiais/);
 const forged={...cmd,id:randomUUID(),lines:entries.map((item,index)=>index===1?{...item,stock:'estoque1'}:item)};await assert.rejects(s.confirm(forged),/estoque de origem/);
 const result=await s.confirm(cmd);assert.equal(result.receipt.lines.length,200);assert.equal(result.receipt.fullReturn,true);assert.equal(result.receipt.creditCents,1800000);
 assert.equal([...s.records.keys()].filter(path=>path.includes('/sm2_estoque1/')).length,100);assert.equal([...s.records.keys()].filter(path=>path.includes('/sm2_estoque2/')).length,100);
 const count=s.records.size;assert.equal((await s.confirm(cmd)).repeated,true);assert.equal(s.records.size,count);
 const latest=await s.source();assert.throws(()=>returnAllEntriesV974(latest.source,latest.state,'available','estoque1'),/não tem saldo/);
 assert.deepEqual(returnRemainingTotalsV974(latest.source,latest.state),{});
});
test('total selection credits only the remaining balance after a partial return and cannot submit smaller quantities as total',async()=>{
 const s=setup();await s.confirm(await s.command(2));
 const view=await s.source(),entries=returnAllEntriesV974(view.source,view.state,'inspection','estoque2');
 assert.equal(entries[0].quantity,8);assert.equal(returnRemainingTotalsV974(view.source,view.state)['m³'],.08);
 const cmd={...await s.command(8,'inspection'),calculator:true,all:true,stock:'estoque2',lines:entries};
 await assert.rejects(s.confirm({...cmd,id:randomUUID(),lines:[{...entries[0],quantity:7}]}),/saldo restante/);
 assert.equal((await s.confirm(cmd)).receipt.creditCents,7200);
});

const canonicalReceipt=s=>s.records.get(saleReceiptPathV807('tenant')+'/'+loadSaleKeys('order-sale:order').entryId);
function plainOrder(s){const order=s.records.get(orderPath);order.desconto=0;delete order.acrescimoV950;order.itens[0].endireitamento=false;order.itens[0].aplainamento=false;return order;}
test('unpaid returns abate debt without creating credit or money, and paid returns preserve actual receipts',async()=>{
 for(const paid of [0,5000,'full']){
  const s=setup('order',paid),original=structuredClone(plainOrder(s));await s.source();
  const payments=structuredClone(canonicalReceipt(s).settlement.payments),result=(await s.confirm(await s.command(6))).receipt;
  assert.equal(result.materialCents,6000);assert.equal(result.debtReductionCents,paid===0?6000:paid===5000?5000:0);assert.equal(result.creditCents,paid===0?0:paid===5000?1000:6000);
  assert.deepEqual(canonicalReceipt(s).settlement.payments,payments);assert.deepEqual(s.records.get(orderPath),original);assert(!s.writes.some(path=>path.includes('CaixaMovimentos')));
  const balance=saleBalanceV976(canonicalReceipt(s));assert.equal(balance.balanceCents,paid===0?4000:0);assert.equal(balance.creditCents,result.creditCents);
  const report=saleAccountsV807([canonicalReceipt(s)],{from:'2026-12-10',to:'2026-12-11'});assert.equal(report.receivableCents,balance.balanceCents);assert.equal(report.paidInPeriodCents,paid==='full'?10000:paid);
  assert.equal(saleAccountsV807([canonicalReceipt(s)],{from:'2026-12-10',to:'2026-12-10'}).receivableCents,10000-(paid==='full'?10000:paid));
 }
});
test('future collection cannot charge returned material; payment and order-paid actions preserve the adjustment',async()=>{
 const s=setup('order',0);plainOrder(s);await s.confirm(await s.command(6));
 const receipt=canonicalReceipt(s),input={companyId:'tenant',entryId:receipt.id,revision:receipt.revision,operationId:randomUUID(),action:'pay',date:'2026-12-11',amountCents:10000,saleDate:receipt.date,loadId:null,signature:receipt.signature,acknowledged:true};
 await assert.rejects(saveSaleReceipt(s.db,owner,input,now),/restante da venda/);
 await saveSaleReceipt(s.db,owner,{...input,operationId:randomUUID(),amountCents:2000},now);
 const info=await orderReceiptAction(s.db,owner,{action:'order-receipt',orderId:'order'},now);assert.equal(info.balanceCents,2000);assert.equal(info.returnedCents,6000);
 await assert.rejects(orderReceiptAction(s.db,owner,{action:'order-paid',orderId:'order',amountCents:4000,date:'2026-12-11',acknowledged:true},now),/saldo mudou/);
 await orderReceiptAction(s.db,owner,{action:'order-paid',orderId:'order',amountCents:2000,date:'2026-12-11',acknowledged:true},now);
 const balance=saleBalanceV976(canonicalReceipt(s));assert.equal(balance.balanceCents,0);assert.equal(balance.paidCents,4000);assert.equal(balance.returnedCents,6000);
});
test('payment changes reject a stale preview before stock or credit writes',async()=>{
 const s=setup('order',0);plainOrder(s);const view=await s.source(),cmd={...await s.command(2),financialSignature:view.source.financial.signature};
 const receipt=canonicalReceipt(s);receipt.revision++;receipt.settlement.payments.push({id:randomUUID(),date:'2026-12-11',amountCents:2000});
 const before=s.records.size;await assert.rejects(s.confirm(cmd),/recebimentos mudaram/);assert.equal(s.records.size,before);assert(!s.writes.length);
});
test('customer credit uses current payments and does not count abatements as cash, including payment voids',async()=>{
 const s=setup('order','full');plainOrder(s);const result=await s.confirm(await s.command(6)),id=loadSaleKeys('order-sale:order').entryId;
 const make=()=>[
  chProjectV938('clients','client1',s.records.get('empresas/tenant/dados/sm2_clientes/registros/client1')),
  chProjectV938('orders','order',s.records.get(orderPath)),
  chProjectV938('finance',id,s.records.get(financeCollectionPath('tenant')+'/'+id)),
  chProjectV938('receipts',id,canonicalReceipt(s)),
  chProjectV938('returns',result.receipt.id,result.receipt)];
 let rows=make(),client=chProfilesV938(rows).find(c=>c.id==='client1'),view=chClientViewV938(rows,client,{today:'2026-12-11',complete:true});
 assert.equal(view.summary.creditCents,6000);assert.equal(view.summary.paidCents,10000);assert.equal(view.summary.receivableCents,0);
 canonicalReceipt(s).settlement.payments[0].voidedAt=now;
 rows=make();view=chClientViewV938(rows,client,{today:'2026-12-11',complete:true});
 assert.equal(view.summary.creditCents,0);assert.equal(view.summary.paidCents,0);assert.equal(view.summary.receivableCents,4000);
});
test('installment balances receive the abatement without inventing payments or allowing the original full installment to be charged again',async()=>{
 const s=setup('order',2000);plainOrder(s);await s.confirm(await s.command(5));
 const receipt=canonicalReceipt(s),plan=[{numero:1,centavos:5000,vencimento:'2026-12-20'},{numero:2,centavos:5000,vencimento:'2026-12-30'}];
 const rows=saleInstallmentsV976(receipt,plan.map(row=>({number:row.numero,amountCents:row.centavos,dueDate:row.vencimento})));
 assert.deepEqual(rows.map(row=>row.remaining),[0,3000]);assert.deepEqual(rows.map(row=>row.returnReductionCents),[3000,2000]);assert.equal(receipt.settlement.payments.reduce((sum,p)=>sum+p.amountCents,0),2000);
 const info=await orderReceiptAction(s.db,owner,{action:'order-receipt',orderId:'order',parcela:2},now,async()=>({snapshot:{total:10000},parcelas:plan}));
 assert.equal(info.balanceCents,3000);
 await orderReceiptAction(s.db,owner,{action:'order-paid',orderId:'order',parcela:2,date:'2026-12-11',amountCents:3000,acknowledged:true},now,async()=>({snapshot:{total:10000},parcelas:plan}));
 assert.equal(saleBalanceV976(canonicalReceipt(s)).paidCents,5000);assert.equal(saleBalanceV976(canonicalReceipt(s)).balanceCents,0);assert.equal(saleBalanceV976(canonicalReceipt(s)).returnedCents,5000);
});
test('legacy reserved returns migrate into the real remaining balance without rewriting past receipts or duplicating stock',async()=>{
 const s=setup('order',0);plainOrder(s);const first=(await s.confirm(await s.command(2))).receipt;
 const legacy=s.records.get(returnPathV970('tenant')+'/'+first.id);legacy.creditCents=legacy.materialCents;delete legacy.materialCents;delete legacy.financialPolicy;delete legacy.debtReductionCents;
 delete canonicalReceipt(s).settlement.returnAdjustments;
 const before=structuredClone(legacy),writes=s.writes.length,view=await s.source();
 assert.equal(view.source.financial.returnedCents,2000);assert.equal(view.source.financial.balanceCents,8000);assert.equal(s.writes.length,writes);
 const second=(await s.confirm(await s.command(1))).receipt;assert.equal(second.creditCents,0);assert.equal(second.debtReductionCents,1000);
 assert.equal(saleBalanceV976(canonicalReceipt(s)).balanceCents,7000);assert.deepEqual(legacy,before);
 assert.equal([...s.records.keys()].filter(path=>path.includes('/sm2_estoque1/')).length,2);
});
test('unrecorded payments do not generate credit and a zero-price material can return without a fictitious sale or receipt',async()=>{
 const s=setup('order',0);plainOrder(s);
 const before=s.records.size,view=await readReturnSourceV970(s.db,owner,s.input,now);assert.equal(view.source.financial.paidCents,0);assert.equal(s.records.size,before);
 const cmd={...s.input,id:randomUUID(),signature:view.source.signature,revision:0,date:'2026-12-11',reason:'Sobra',stock:'estoque1',refundServices:false,pickupCents:0,lines:[{key:'0',quantity:2,condition:'available'}],acknowledged:true};
 assert.equal((await s.confirm(cmd)).receipt.debtReductionCents,2000);assert.equal(canonicalReceipt(s).settlement.payments.length,0);
 const free=setup('order',0),order=plainOrder(free);order.itens[0].valor=0;order.itens[0].valorMaterial=0;order.itens[0].preco=0;
 const freeView=await readReturnSourceV970(free.db,owner,free.input,now);
 const result=await free.confirm({...cmd,id:randomUUID(),signature:freeView.source.signature,revision:0});
 assert.equal(result.receipt.creditCents,0);assert.equal(result.receipt.materialCents,0);assert(!canonicalReceipt(free));
});

test('legacy returns are reflected in subsequent receipt queries and payment limits without requiring another physical return',async()=>{
 const s=setup('order',0);plainOrder(s);const first=(await s.confirm(await s.command(6))).receipt;
 delete canonicalReceipt(s).settlement.returnAdjustments;delete canonicalReceipt(s).settlement.returnStateRevision;
 const legacy=s.records.get(returnPathV970('tenant')+'/'+first.id);legacy.creditCents=6000;delete legacy.materialCents;delete legacy.financialPolicy;
 const old=canonicalReceipt(s),input={companyId:'tenant',entryId:old.id,revision:old.revision,operationId:randomUUID(),action:'pay',date:'2026-12-11',amountCents:10000,saleDate:old.date,loadId:null,signature:old.signature,acknowledged:true};
 await assert.rejects(saveSaleReceipt(s.db,owner,input,now),/restante da venda/);
 await saveSaleReceipt(s.db,owner,{...input,operationId:randomUUID(),amountCents:4000},now);
 const balance=saleBalanceV976(canonicalReceipt(s));assert.equal(balance.paidCents,4000);assert.equal(balance.returnedCents,6000);assert.equal(balance.balanceCents,0);assert.equal(balance.creditCents,0);
});
test('unpaid material-only return leaves the original services and surcharge due',async()=>{
 const s=setup('order',0),result=await s.confirm(await s.command(10));
 assert.equal(result.receipt.materialCents,9000);assert.equal(result.receipt.debtReductionCents,9000);assert.equal(result.receipt.creditCents,0);assert.equal(saleBalanceV976(canonicalReceipt(s)).balanceCents,1400);
});

test('promissory payment links reflect order and load return abatements without pretending that a return is cash',async()=>{
 const s=setup('order',0);plainOrder(s);await s.confirm(await s.command(10));
 const source=readFileSync(new URL('../Netlify/Funtions/assinatura-promissoria.mjs',import.meta.url),'utf8'),start=source.indexOf('async function settledOrderCredit('),end=source.indexOf('function paymentLinkView(',start);
 const c={readOrderReceipt,readPromissoriaPaymentOptions:async(db,company,load,numero,amount)=>({payment:null,matchingPayments:[],remainingCents:amount})};vm.createContext(c);vm.runInContext(source.slice(start,end),c);
 const options=await c.notePaymentOptions(s.db,{empresaId:'tenant',orderId:'order',document:{snapshot:{total:10000}}},null);
 assert.equal(options.remainingCents,0);assert.equal(options.payment,null);
 const combined=await c.notePaymentOptions(s.db,{empresaId:'tenant',loadId:'combined',orders:[{orderId:'order',totalCents:10000}],document:{snapshot:{total:15000,totalPedidos:10000}}},null);
 assert.equal(combined.remainingCents,5000);assert.equal(combined.payment,null);assert.equal(combined.orderCreditCents,10000);
 const load=setup('load',0);await load.confirm(await load.command(10));const view=await load.source();
 const loadOptions=await readPromissoriaPaymentOptions(load.db,'tenant','load',0,view.source.financial.amountCents);
 assert.equal(loadOptions.remainingCents,view.source.financial.balanceCents);assert.equal(loadOptions.payment,null);
});
