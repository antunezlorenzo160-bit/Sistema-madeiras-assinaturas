import {financeCollectionPath} from './finance-access.mjs';
import {PlatformError} from './platform.mjs';
import {loadSaleKeys} from './load-sales.mjs';
import {saleBalanceV976} from '../../../public/sale-receipts.mjs';
export async function financeReturnsV982(db,company,{from,to}){
 const base=financeCollectionPath(company),[returns,receipts]=await Promise.all([db.collection(base+'DevolucoesV970').where('date','>=',from).where('date','<=',to).limit(1001).get(),db.collection(base+'VendasRecebimentos').limit(1001).get()]);
 if(returns.docs.length>1000||receipts.docs.length>1000)throw new PlatformError(409,'Histórico de devoluções/acertos acima do limite. Confira o arquivamento antes de usar os totais.');
 const entries=returns.docs.filter(d=>d.data().status==='confirmed').map(d=>{const r=d.data(),amount=r.returnCents??r.materialCents??r.creditCents;if(!Number.isSafeInteger(amount)||amount<0)throw new PlatformError(409,'Confira o valor do material devolvido.');return {id:'return:'+d.id,type:'sale-return',date:r.date,amountCents:amount,costCents:null,status:'active',partner:r.customer?.name||'',description:r.servicesCents?'Material e serviços devolvidos':'Material devolvido',reference:(r.kind==='order'?'Pedido ':'Carregamento ')+r.sourceId,source:{type:'material-return',returnId:d.id,kind:r.kind,sourceId:r.sourceId,saleId:loadSaleKeys(r.kind==='order'?'order-sale:'+r.sourceId:r.sourceId).entryId,debtReductionCents:r.debtReductionCents??null,registeredCreditCents:r.creditCents}};});
 const movements=[];
 for(const doc of receipts.docs){const r=doc.data(),events=(r.settlement?.creditDispositions||[]).filter(e=>!e.voidedAt&&e.date>=from&&e.date<=to);if(!events.length)continue;saleBalanceV976(r);
  const sale=r.loadId?null:(await db.doc(base+'/'+doc.id).get()).data();const kind=r.loadId?'load':'order',sourceId=r.loadId||sale?.source?.orderId;
  for(const e of events){if(movements.length>=2000)throw new PlatformError(409,'Muitos acertos neste período. Reduza as datas.');movements.push({id:e.id,type:e.type,date:e.date,amountCents:e.amountCents,method:e.method||null,reference:e.reference||'',partner:r.partner||sale?.partner||'',kind,sourceId:sourceId||null});}
 }
 if(movements.length>2000)throw new PlatformError(409,'Muitos acertos neste período. Reduza as datas da consulta.');
 const grouped=new Map();for(const row of movements){const old=grouped.get(row.id);if(old){if(old.type!==row.type||old.date!==row.date||old.method!==row.method)throw new PlatformError(409,'Confira as referências dos acertos.');old.amountCents+=row.amountCents;if(!Number.isSafeInteger(old.amountCents))throw new PlatformError(409,'Valor de acerto acima do limite.');old.sources.push({kind:row.kind,sourceId:row.sourceId,amountCents:row.amountCents});}else grouped.set(row.id,{...row,sources:[{kind:row.kind,sourceId:row.sourceId,amountCents:row.amountCents}]});}
 return {entries,movements:[...grouped.values()].sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id))};
}
