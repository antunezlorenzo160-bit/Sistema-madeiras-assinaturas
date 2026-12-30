import test from 'node:test';import assert from 'node:assert/strict';
import {normalizeStockPurchase,groupStockPurchaseLinesV754,stockCostKey} from '../public/stock-purchase.mjs';
import {confirmStockPurchase,confirmInitialStockV811} from '../Netlify/Funtions/lib/stock-purchase.mjs';
import {financeDbV804} from './fixtures/finance-db.mjs';
import {fixture,company,owner,now,stockRoot,loadRoot,moveRoot} from './helpers/offline-stock-reconciliation-fixture.mjs';
import {projectWeightedStockCosts,weightedCostForLoad} from '../public/stock-average-cost.mjs';
import {isClosedM3StockV1046,closedStockOriginV1046,linearPieceTextV744} from '../public/linear-total.mjs';
const id='11111111-1111-4111-8111-111111111111',lineId='22222222-2222-4222-8222-222222222222';
const closed=()=>({id:lineId,madeiraId:'wood',tipoMedida:'m3',closedVolumeM3V1046:true,espessura:2.5,largura:0,comprimento:3,quantidade:0,volume:2,estadoMadeira:'seca',unitCents:100000});
const purchase=lines=>({companyId:company,id,date:'2026-11-08',supplier:'Teste fornecedor',reference:'Teste fechado',stock:'estoque1',freightCents:0,otherCents:0,freightIncluded:true,otherIncluded:true,lines:lines||[closed()]});
function closedFixture(quantities=[10],balance=2,{origin='fechado1',poolState='seca',protectedStock=true}={}){
 const s=fixture(quantities,0),source=closedStockOriginV1046(origin);
 const pool={...closed(),id:'closed',madeira:'Madeira teste',stockReconciliationProtectedV1025:protectedStock,estadoMadeira:poolState,volume:balance};
 const poolPath=stockRoot.replace('estoque1',source.stock)+'/closed';s.records.set(poolPath,pool);
 for(const command of s.commands){command.source=source.stock;const row=s.records.get(loadRoot+'/'+command.lines[0].id);Object.assign(row,{espessura:2.5,largura:10,comprimento:3,volume:row.quantidade*.0075,estoqueOrigem:origin,estadoMadeira:source.green?'verde':'seca'});Object.assign(command.lines[0],{volume:row.volume,materialKey:stockCostKey(row)});}
 return {...s,pool,poolPath};
}
test('closed purchase and grouping preserve measured cubic volume without a fictitious piece or width',()=>{
 const result=normalizeStockPurchase(purchase());assert.equal(result.lines[0].quantidade,0);assert.equal(result.lines[0].largura,0);assert.equal(result.goodsCents,200000);assert.equal(linearPieceTextV744(result.lines[0]),'—');
 const next={...closed(),id:'33333333-3333-4333-8333-333333333333',volume:.5};const grouped=groupStockPurchaseLinesV754([closed(),next]);assert.equal(grouped.length,1);assert.equal(grouped[0].volume,2.5);assert.equal(grouped[0].quantidade,0);
 assert.notEqual(stockCostKey(closed()),stockCostKey({...closed(),closedVolumeM3V1046:undefined,largura:10,quantidade:10,volume:.075}));
});
test('closed indication cannot bypass normal dimensions, piece counts, units or volume validation',()=>{
 for(const patch of [{closedVolumeM3V1046:false},{closedVolumeM3V1046:undefined},{quantidade:1},{largura:10},{espessura:0},{comprimento:0},{volume:NaN},{tipoMedida:'m2'},{lastroM3V825:true}])assert.throws(()=>normalizeStockPurchase(purchase([{...closed(),...patch}])));
});
test('server confirmation creates protected closed stock, a physical movement and private cost exactly once',async()=>{
 const s=financeDbV804([['empresas/tenant/dados/sm2_madeiras/registros/wood',{nome:'Madeira teste',tipoCadastro:'m3'}]]),first=await confirmStockPurchase(s.db,s.identity,purchase(),now),line=first.receipt.lines[0],stock=s.records.get(stockRoot+'/'+line.stockId),move=s.records.get(moveRoot+'/'+line.movementId);
 assert(isClosedM3StockV1046(stock));assert.equal(stock.stockReconciliationProtectedV1025,true);assert.equal(stock.quantidade,0);assert.equal(stock.volume,2);assert.equal(move.volume,2);assert.equal(move.closedVolumeM3V1046,true);assert.equal(stock.unitCents,undefined);assert.equal(line.acquisitionCents,200000);
 stock.volume=1.925;const writes=s.writes.length;assert((await confirmStockPurchase(s.db,s.identity,purchase(),now+1)).repeated);assert.equal(stock.volume,1.925);assert.equal(s.writes.length,writes);
});
test('closed opening inventory supports unknown cost and green stock without creating a purchase',async()=>{
 const s=financeDbV804([['empresas/tenant/dados/sm2_madeiras/registros/wood',{nome:'Madeira teste',tipoCadastro:'m3'}]]);
 const input={companyId:company,id,date:'2026-11-08',reference:'Estoque fechado',stock:'estoque2',operation:'opening',acknowledged:true,lines:[{...closed(),unitCents:null,estadoMadeira:'verde',secagemDias:60}]};
 const result=await confirmInitialStockV811(s.db,s.identity,input,now);assert.equal(result.receipt.entryId,null);assert.equal(result.receipt.lines[0].acquisitionCents,null);assert.equal(s.writes.length,3);
});
test('optional piece withdrawal subtracts 0.075m3 from a 2m3 closed pool and leaves normal pieces intact',async()=>{
 const s=closedFixture();s.records.set(stockRoot+'/normal',{...s.pool,id:'normal',closedVolumeM3V1046:false,quantidade:100,largura:10,volume:.75});
 const result=await s.run();assert.equal(result.adjustedPieces,0);assert.equal(result.withdrawnPieces,10);assert.equal(s.records.get(s.poolPath).volume,1.925);assert.equal(s.records.get(s.poolPath).quantidade,0);assert.equal(s.records.get(stockRoot+'/normal').quantidade,100);
 const moves=[...s.records].filter(([path])=>path.startsWith(moveRoot+'/')).map(([,row])=>row);assert.equal(moves.length,1);assert.equal(moves[0].quantidade,10);assert.equal(moves[0].volume,.075);assert.equal(moves[0].estoqueOrigem,'fechado1');
 const writes=s.writes.length;assert.equal((await s.run()).alreadyApplied,true);assert.equal(s.writes.length,writes);
});
test('normal default flow never silently consumes closed stock',async()=>{
 const s=closedFixture(),row=s.records.get(loadRoot+'/line-0');row.estoqueOrigem='estoque1';s.commands[0].lines[0].materialKey=stockCostKey(row);
 assert.equal((await s.run()).adjustedPieces,10);assert.equal(s.records.get(s.poolPath).volume,2);
});
test('closed pools cannot be borrowed from another stock, state, thickness or length; shortage never auto-adjusts',async()=>{
 for(const kind of ['stock','state','thickness','length','unprotected','short']){
  const s=closedFixture();if(kind==='stock'){s.records.delete(s.poolPath);s.records.set(s.poolPath.replace('estoque1','estoque2'),s.pool);}if(kind==='state')s.pool.estadoMadeira='verde';if(kind==='thickness')s.pool.espessura=5;if(kind==='length')s.pool.comprimento=4;if(kind==='unprotected')s.pool.stockReconciliationProtectedV1025=false;if(kind==='short')s.pool.volume=.05;
  const before=JSON.stringify([...s.records]);await assert.rejects(()=>s.run(),/m³ fechado insuficiente/);assert.equal(JSON.stringify([...s.records]),before);assert.equal(s.writes.length,0,kind);
 }
});
test('green warehouse 2 withdrawal uses only its explicitly selected closed pool',async()=>{
 const s=closedFixture([10],2,{origin:'fechadoVerde2',poolState:'verde'});await s.run();assert.equal(s.records.get(s.poolPath).volume,1.925);assert(s.writes.some(path=>path.includes('sm2_estoque2')));assert(!s.writes.some(path=>path.includes('sm2_estoque1')));
});
test('concurrent closed withdrawals cannot overspend and never create synthetic stock',async()=>{
 const s=closedFixture([6,6],.06),results=await Promise.allSettled([s.run(0),s.run(1)]);assert.equal(results.filter(x=>x.status==='fulfilled').length,1);assert(Math.abs(s.records.get(s.poolPath).volume-.015)<1e-10);assert(s.db.retries>0);assert.equal([...s.records.values()].filter(row=>row.tipo==='saida').length,1);
});
test('a multi-line load either consumes the whole closed requirement or changes nothing',async()=>{
 const s=closedFixture([6,6],.06);s.records.get(loadRoot+'/line-1').grupoCargaId='load-0';const command={...s.commands[0],lines:[...s.commands[0].lines,...s.commands[1].lines]},before=JSON.stringify([...s.records]);
 await assert.rejects(()=>s.run(0,owner,command),/insuficiente/);assert.equal(JSON.stringify([...s.records]),before);assert.equal(s.writes.length,0);
});
test('closed purchase cost follows the piece exit without borrowing dimensional or selling prices',async()=>{
 const s=closedFixture();await s.run();const key=stockCostKey(s.pool),inputMove={...s.pool,id:'buy-in',tipo:'entrada',volume:2,purchaseReceiptV728:'buy',costRecordedAtV728:now-10000};
 const purchases=[{id:'buy',createdAt:now-10000,lines:[{...closed(),movementId:'buy-in',costKey:key,acquisitionCents:200000,volume:2}]}],moves=[inputMove,...[...s.records].filter(([p])=>p.startsWith(moveRoot+'/')).map(([,r])=>r)];
 const result=weightedCostForLoad([s.records.get(loadRoot+'/line-0')],projectWeightedStockCosts({purchases,movements:moves,stock:[s.records.get(s.poolPath)]}));assert.equal(result.costCents,7500);assert.equal(result.reason,null);
});

test('a closed-source load must remain physical pieces and cannot submit a forged closed-volume flag or zero rounded volume',async()=>{
 for(const type of ['flag','tiny']){const s=closedFixture(),row=s.records.get(loadRoot+'/line-0');if(type==='flag')row.closedVolumeM3V1046=true;else Object.assign(row,{espessura:1e-7,largura:1e-7,comprimento:1e-7,volume:1e-24});s.commands[0].lines[0].volume=row.volume;s.commands[0].lines[0].materialKey=stockCostKey(row);await assert.rejects(()=>s.run());assert.equal(s.writes.length,0);}
 const input=purchase([{...closed(),unitCents:null,volume:1e-12}]);assert.throws(()=>normalizeStockPurchase(input,{opening:true}),/precisão/);
});
