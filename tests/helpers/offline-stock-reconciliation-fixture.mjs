import assert from 'node:assert/strict';
import {reconcileOfflinePiecesV1024} from '../../Netlify/Funtions/lib/offline-stock-reconciliation.mjs';
import {stockCostKey} from '../../public/stock-purchase.mjs';
import {projectWeightedStockCosts,weightedCostForLoad} from '../../public/stock-average-cost.mjs';
const company='tenant',owner={uid:'owner',email:'owner@example.test',emailVerified:true},now=Date.UTC(2026,10,8,12),base=`empresas/${company}/dados`,stockRoot=base+'/sm2_estoque1/registros',loadRoot=base+'/sm2_carregamentos/registros',moveRoot=base+'/sm2_movimentos/registros';
const physical={madeiraId:'wood',madeira:'Garapeira',tipoMedida:'m3',espessura:5,largura:12,comprimento:3,estadoMadeira:'seca'};
const volume=q=>q*.018;
function fixture(quantities=[12],available=10){
 const stock={...physical,id:'entry',quantidade:available,volume:volume(available),atualizadoEm:now-10000};
 const records=new Map([['membros/owner',{ativo:true,empresaId:company,papel:'admin'}],['empresas/'+company,{ownerUid:'owner'}]]);
 if(available)records.set(stockRoot+'/entry',stock);
 const commands=quantities.map((quantity,index)=>{const id='line-'+index,loadId='load-'+index,row={...physical,id,grupoCargaId:loadId,cargaStatus:'aguardando_conferencia',quantidade:quantity,volume:volume(quantity),estoqueOrigem:'estoque1',atualizadoEm:now-1};records.set(loadRoot+'/'+id,row);return {operationId:'operation-'+index,companyId:company,loadId,source:'estoque1',physicallyConfirmed:true,lines:[{id,quantity,volume:row.volume,materialKey:stockCostKey(row),finish:'normal'}]};});
 let version=0,commitLock=Promise.resolve();const versions=new Map(),writes=[];
 const ref=path=>({path}),snap=(path,map)=>({id:path.split('/').at(-1),ref:ref(path),exists:map.has(path),data:()=>structuredClone(map.get(path))});
 const query=(path,filters=[])=>({path,filters,query:true,where:(field,operator,value)=>query(path,[...filters,{field,operator,value}]),limit:limit=>({path,filters,limit,query:true})});
 const db={doc:ref,collection:path=>query(path),failCommit:false,retries:0,
  async runTransaction(callback){
   for(let attempt=0;attempt<10;attempt++){
    const initial=new Map([...records].map(([path,row])=>[path,structuredClone(row)])),readVersions=new Map(),startVersions=new Map(versions),pending=[];let writing=false;
    const tx={get:async target=>{assert.equal(writing,false,'reads must precede writes');if(target.query){const docs=[...initial].filter(([path,row])=>path.startsWith(target.path+'/')&&path.slice(target.path.length+1).indexOf('/')<0&&target.filters.every(f=>f.operator==='=='?row[f.field]===f.value:typeof row[f.field]==='number'&&row[f.field]>f.value)).slice(0,target.limit).map(([path])=>{readVersions.set(path,startVersions.get(path)||0);return snap(path,initial);});return {docs};}readVersions.set(target.path,startVersions.get(target.path)||0);return snap(target.path,initial);},
     update:(target,data)=>{writing=true;assert(initial.has(target.path));pending.push({path:target.path,data,mode:'update'});},create:(target,data)=>{writing=true;assert(!initial.has(target.path));pending.push({path:target.path,data,mode:'create'});},set:(target,data)=>{writing=true;pending.push({path:target.path,data,mode:'set'});},delete:target=>{writing=true;pending.push({path:target.path,mode:'delete'});}};
    const result=await callback(tx);let release;const previous=commitLock;commitLock=new Promise(resolve=>{release=resolve;});await previous;
    try{
     if([...readVersions].some(([path,v])=>(versions.get(path)||0)!==v)){db.retries++;continue;}
     if(db.failCommit)throw Error('Simulated atomic commit failure');
     const next=new Map(records);
     for(const op of pending){if(op.mode==='delete')next.delete(op.path);else next.set(op.path,structuredClone(op.mode==='update'?{...next.get(op.path),...op.data}:op.data));}
     records.clear();for(const [path,row]of next)records.set(path,row);
     for(const op of pending){writes.push(op.path);versions.set(op.path,++version);}return result;
    }finally{release();}
   }
   throw Error('Transaction retry limit exceeded');
  }
 };
 return {db,records,writes,commands,stock,run:(index=0,identity=owner,input=commands[index])=>reconcileOfflinePiecesV1024(db,identity,input,now)};
}
function movements(s){return [...s.records].filter(([path])=>path.startsWith(moveRoot+'/')).map(([,row])=>row);}
function stockCount(s){return [...s.records].filter(([path])=>path.startsWith(stockRoot+'/')).reduce((sum,[,row])=>sum+row.quantidade,0);}
function cost(s){const receiptId='buy',buyAt=now-3600000,buyRow={...physical,id:receiptId,tipo:'entrada',quantidade:10,volume:volume(10),purchaseReceiptV728:receiptId,costRecordedAtV728:buyAt},purchase={id:receiptId,createdAt:buyAt,lines:[{...physical,volume:volume(10),acquisitionCents:20000,movementId:receiptId,costKey:stockCostKey(physical)}]};
 const projection=projectWeightedStockCosts({purchases:[purchase],movements:[buyRow,...movements(s)],stock:[...s.records].filter(([path])=>path.startsWith(stockRoot+'/')).map(([,row])=>row)});
 return s.commands.map(command=>weightedCostForLoad(command.lines.map(line=>({...physical,quantidade:line.quantity,volume:line.volume,grupoCargaId:command.loadId})),projection));
}

export {fixture,stockCount,movements,cost,company,owner,now,base,stockRoot,loadRoot,moveRoot,physical,volume};
