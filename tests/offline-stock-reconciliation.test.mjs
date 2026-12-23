import test from 'node:test';import assert from 'node:assert/strict';
import {projectWeightedStockCosts,weightedCostForLoad} from '../public/stock-average-cost.mjs';
import {fixture,stockCount,movements,cost,company,owner,stockRoot,loadRoot,moveRoot,physical,volume} from './helpers/offline-stock-reconciliation-fixture.mjs';
test('10 stored + 2 automatic adjustment - 12 physically confirmed offline = 0, using the existing average-cost calculation',async()=>{
 const s=fixture(),result=await s.run();assert.equal(result.adjustedPieces,2);assert.equal(result.withdrawnPieces,12);assert.equal(stockCount(s),0);
 const rows=movements(s);assert.equal(rows.length,2);assert.equal(rows.find(row=>row.tipo==='ajuste').quantidade,2);assert.equal(rows.find(row=>row.tipo==='saida').quantidade,12);
 const computed=cost(s)[0];assert.equal(computed.costCents,24000);assert.equal(computed.usesConferenceAverage,true);assert.equal(computed.reason,null);
 assert.equal(s.records.get(loadRoot+'/line-0').cargaStatus,'concluido');
 assert(s.writes.every(path=>path.startsWith(stockRoot+'/')||path.startsWith(loadRoot+'/')||path.startsWith(moveRoot+'/')||path.startsWith(`empresas/${company}/controleEstoque/`)||path.startsWith(`empresas/${company}/reconciliacoesEstoque/`)),'no purchase, debt, payment or cash entry');
});
test('replay after a lost response never adjusts or withdraws again; same id with another payload fails',async()=>{
 const s=fixture(),first=await s.run(),before=JSON.stringify([...s.records]),count=s.writes.length,repeat=await s.run();assert.equal(repeat.alreadyApplied,true);assert.equal(repeat.confirmedAt,first.confirmedAt);assert.equal(JSON.stringify([...s.records]),before);assert.equal(s.writes.length,count);
 const changed=structuredClone(s.commands[0]);changed.lines[0].quantity=11;await assert.rejects(()=>s.run(0,owner,changed),/outra operação/);assert.equal(s.writes.length,count);
});
test('two devices withdrawing six from ten reconcile against current stock and retry a server conflict',async()=>{
 const s=fixture([6,6]);const results=await Promise.all([s.run(0),s.run(1)]);assert.equal(results.reduce((sum,r)=>sum+r.adjustedPieces,0),2);assert.equal(stockCount(s),0);assert.equal(movements(s).filter(row=>row.tipo==='saida').reduce((sum,row)=>sum+row.quantidade,0),12);assert(s.db.retries>0);
 const computed=cost(s);assert.deepEqual(computed.map(row=>row.costCents),[12000,12000]);assert(computed.every(row=>row.reason===null));
 const before=s.writes.length;await Promise.all([s.run(0),s.run(1)]);assert.equal(s.writes.length,before);
});
test('another operation id for the same already confirmed load cannot create a second adjustment',async()=>{
 const s=fixture();await s.run();const count=s.writes.length;await assert.rejects(()=>s.run(0,owner,{...s.commands[0],operationId:'other-id'}),/não está disponível/);assert.equal(s.writes.length,count);
});
test('sufficient stock has no adjustment and preserves the remaining row',async()=>{
 const s=fixture([6]);const result=await s.run();assert.equal(result.adjustedPieces,0);assert.equal(stockCount(s),4);assert.equal(movements(s).length,1);assert.equal(cost(s)[0].costCents,12000);
});
test('atomic commit failure preserves stock, load, history and the operation receipt',async()=>{
 const s=fixture(),before=JSON.stringify([...s.records]);s.db.failCommit=true;await assert.rejects(()=>s.run(),/atomic commit failure/);assert.equal(JSON.stringify([...s.records]),before);assert.equal(s.writes.length,0);s.db.failCommit=false;assert.equal((await s.run()).adjustedPieces,2);
});
test('inactive users, non-owner, other company, unverified email and expired access cannot reconcile',async()=>{
 for(const kind of ['inactive','non-owner','other-company','unverified','expired']){const s=fixture();let identity=owner;
  if(kind==='inactive')s.records.get('membros/owner').ativo=false;
  if(kind==='non-owner')s.records.get('empresas/'+company).ownerUid='real-owner';
  if(kind==='other-company')s.commands[0].companyId='other';
  if(kind==='unverified')identity={...owner,emailVerified:false};
  if(kind==='expired')s.records.set(`empresas/${company}/acesso/plano`,{enabled:true});
  await assert.rejects(()=>s.run(0,identity),error=>error.status===403);assert.equal(s.writes.length,0,kind);
 }
});
test('missing physical confirmation, changed material, changed quantity and unsupported unit never write',async()=>{
 for(const kind of ['unconfirmed','material','quantity','unit','incomplete','not-closed']){const s=fixture();
  if(kind==='unconfirmed')s.commands[0].physicallyConfirmed=false;
  if(kind==='material')s.commands[0].lines[0].materialKey='other';
  if(kind==='quantity')s.commands[0].lines[0].quantity=11;
  if(kind==='not-closed')s.records.get(loadRoot+'/line-0').cargaStatus='montagem';
  if(kind==='unit')s.records.get(loadRoot+'/line-0').tipoMedida='m2';
  if(kind==='incomplete')s.records.set(loadRoot+'/extra',{...s.records.get(loadRoot+'/line-0'),id:'extra'});
  await assert.rejects(()=>s.run());assert.equal(s.writes.length,0,kind);
 }
});
test('missing acquisition cost remains unknown rather than inventing a purchase cost',async()=>{
 const s=fixture();await s.run();const projection=projectWeightedStockCosts({purchases:[],movements:movements(s),stock:[]});const result=weightedCostForLoad([{...physical,quantidade:12,volume:volume(12),grupoCargaId:'load-0'}],projection);assert.equal(result.costCents,null);assert(result.reason);assert.equal(stockCount(s),0);
});

test('after one device consumes the whole row, another physical exit adjusts once using the prior cost reference',async()=>{
 const s=fixture([10,2]);await s.run(0);const result=await s.run(1);assert.equal(result.adjustedPieces,2);assert.equal(stockCount(s),0);assert.deepEqual(cost(s).map(row=>row.costCents),[20000,4000]);
});
test('whole multi-line load reconciles in one transaction with a single adjustment for its shortage',async()=>{
 const s=fixture([6,6]);s.records.get(loadRoot+'/line-1').grupoCargaId='load-0';const input={...s.commands[0],lines:[...s.commands[1].lines,...s.commands[0].lines]};
 const result=await s.run(0,owner,input);assert.equal(result.adjustedPieces,2);assert.equal(result.withdrawnPieces,12);assert.equal(stockCount(s),0);assert.equal(movements(s).filter(row=>row.tipo==='ajuste').length,1);assert.equal(s.records.get(loadRoot+'/line-0').cargaStatus,'concluido');assert.equal(s.records.get(loadRoot+'/line-1').cargaStatus,'concluido');
});
