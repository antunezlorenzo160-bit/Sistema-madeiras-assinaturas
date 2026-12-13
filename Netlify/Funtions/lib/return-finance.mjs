import {createHash} from 'node:crypto';
import {financeCollectionPath} from './finance-access.mjs';
import {loadSaleKeys} from './load-sales.mjs';
import {PlatformError} from './platform.mjs';
import {saleReceiptPathV807,saleReceiptSignatureV807} from './sale-receipts.mjs';
import {saleBalanceV976,saleReturnedCentsV976} from '../../../public/sale-receipts.mjs';
import {paymentTodayV757} from './purchase-payments.mjs';
import {returnRoundV970} from '../../../public/material-returns.mjs';
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const data=snap=>snap.exists?snap.data():null;
const viewFor=(entry,receipt,now=Date.now())=>{
 const balance=saleBalanceV976({...entry,settlement:receipt.settlement},paymentTodayV757(now));
 return {amountCents:entry.amountCents,...balance,revision:receipt.revision||0,signature:hash([entry.id,entry.amountCents,receipt.revision||0,(receipt.settlement.creditApplications||[]).map(r=>[r.id,r.date,r.amountCents,r.voidedAt||null]),(receipt.settlement.creditDispositions||[]).map(r=>[r.id,r.date,r.amountCents,r.type,r.voidedAt||null]),receipt.settlement.mode,receipt.settlement.dueDate||null,(receipt.settlement.payments||[]).map(p=>[p.id,p.date,p.amountCents,p.voidedAt||null]),(receipt.settlement.returnAdjustments||[]).map(r=>[r.id,r.date,r.amountCents,r.voidedAt||null])]),status:entry.amountCents>0&&balance.settledCents===entry.amountCents?(balance.paidCents===entry.amountCents?'paid':'credit'):balance.settledCents?'partial':'unpaid'};
};
export async function readReturnFinanceV976(db,company,source,state,read,now){
 const id=loadSaleKeys(source.kind==='order'?'order-sale:'+source.id:source.id).entryId;
 const saleRef=db.doc(financeCollectionPath(company)+'/'+id),receiptRef=db.doc(saleReceiptPathV807(company)+'/'+id);
 const [saleSnap,receiptSnap]=await Promise.all([read(saleRef),read(receiptRef)]);
 const savedSale=data(saleSnap),old=data(receiptSnap);
 const entry=source.kind==='load'?source.expectedSale:savedSale||{id,type:'sale',date:source.date,description:'Venda de pedido',partner:source.customer.name,reference:'Pedido '+source.id.slice(-12),category:'wood',costCents:null,amountCents:source.saleAmountCents,status:'active',revision:1,createdAt:now,updatedAt:now,source:{type:'order-sale',orderId:source.id,dateBasis:'delivery'}};
 if(!entry||entry.status!=='active'||entry.type!=='sale'||entry.amountCents!==source.saleAmountCents||source.kind==='order'&&(entry.source?.type!=='order-sale'||entry.source.orderId!==source.id)||source.kind==='load'&&savedSale)throw new PlatformError(409,'Confira o vínculo da venda e seus recebimentos antes da devolução.');
 if(source.kind==='order'&&old&&!savedSale)throw new PlatformError(409,'Recebimentos sem a venda correspondente. Confira o financeiro.');
 if(old&&(old.amountCents!==entry.amountCents||old.signature!==saleReceiptSignatureV807(entry)||old.status!=='active'))throw new PlatformError(409,'A venda mudou depois do pagamento. Confira os recebimentos.');
 const settlement=structuredClone(old?.settlement||{mode:'credit',dueDate:null,payments:[]});
 let previous=0;
 for(const line of source.lines){
  const units=state.returned?.[line.key]||0;
  previous+=state.servicesReturnedV992?.[line.key]||0;
  if(units)previous+=returnRoundV970(line.materialCents,units,line.soldUnits);
 }
 // Migrate only immutable, confirmed material returns, with their real dates/IDs.
 // Existing receipts are preserved; their reserved credit was never a cash refund.
 if(saleReturnedCentsV976({...entry,settlement})!==previous){
  const path=financeCollectionPath(company)+'DevolucoesV970';
  const history=await read(db.collection(path).where('originKey','==',source.originKey).limit(501));
  if(history.docs.length>500)throw new PlatformError(409,'Histórico de devoluções acima do limite de conferência.');
  const adjustments=history.docs.map(doc=>({...doc.data(),id:doc.id})).filter(row=>row.status==='confirmed'&&row.kind===source.kind&&row.sourceId===source.id);
  settlement.returnAdjustments=adjustments.map(row=>({id:row.id,date:row.date,amountCents:row.returnCents??row.materialCents??row.creditCents,createdAt:row.createdAt||null,createdBy:row.createdBy||null}));
  if(saleReturnedCentsV976({...entry,settlement})!==previous)throw new PlatformError(409,'O histórico físico e financeiro das devoluções precisa de conferência.');
 }
 const receipt={...(old||{}),revision:old?.revision||0,settlement};
 return {entry,old,receipt,saleRef,receiptRef,createSale:source.kind==='order'&&!savedSale,stateRevision:state.revision||0,view:viewFor(entry,receipt,now)};
}
export function writeReturnFinanceV976(tx,db,company,source,context,input,projection,identity,now){
 if(!(projection.returnCents??projection.materialCents))return context.view;
 const adjustments=[...(context.receipt.settlement.returnAdjustments||[])];
 if(adjustments.length>=500)throw new PlatformError(409,'Venda atingiu o limite de 500 devoluções.');
 adjustments.push({id:input.id,date:input.date,amountCents:projection.returnCents??projection.materialCents,createdAt:now,createdBy:identity.uid});
 const entry={...context.entry,...(context.createSale?{createdBy:identity.uid,updatedBy:identity.uid}:{})};
 const receipt={...(context.old||{}),id:entry.id,type:'sale',date:entry.date,description:entry.description,partner:entry.partner||'',reference:entry.reference||'',amountCents:entry.amountCents,signature:saleReceiptSignatureV807(entry),loadId:source.kind==='load'?source.id:null,status:'active',revision:(context.old?.revision||0)+1,settlement:{...context.receipt.settlement,returnAdjustments:adjustments,returnStateRevision:context.stateRevision+1},createdAt:context.old?.createdAt||now,createdBy:context.old?.createdBy||identity.uid,updatedAt:now,updatedBy:identity.uid};
 const view=viewFor(entry,receipt,now); // Validate before scheduling any write.
 if(context.createSale){tx.create(context.saleRef,entry);tx.create(db.doc(context.saleRef.path+'/versoes/1'),{action:'order-sale.return',at:now,by:identity.uid,previous:null,next:entry});}
 tx.set(context.receiptRef,receipt);
 tx.create(db.doc(context.receiptRef.path+'/versoes/'+receipt.revision),{action:'sale-return.apply',returnId:input.id,at:now,by:identity.uid,previous:context.old,next:receipt});
 return view;
}

// Old reserved returns are reconciled on an authorized receipt operation as well.
// Reads only project a balance; actual writes remain in the caller's transaction.
export async function hydrateSaleReturnsV976(db,company,entry,old,read=ref=>ref.get()){
 const source=entry.source||{},kind=source.type==='order-sale'?'order':source.type==='load-sale'?'load':null,id=kind==='order'?source.orderId:source.loadId;
 if(!kind||!id)return old?.settlement||null;
 const origin=hash([kind,id]),path=financeCollectionPath(company)+'DevolucoesV970';
 const state=data(await read(db.doc(path+'Origens/'+origin)));
 if(!state?.revision||old?.settlement?.returnStateRevision===state.revision)return old?.settlement||null;
 const history=await read(db.collection(path).where('originKey','==',origin).limit(501));
 if(history.docs.length>500)throw new PlatformError(409,'Confira o histórico das devoluções antes de registrar novos recebimentos.');
 const adjustments=new Map((old?.settlement?.returnAdjustments||[]).map(row=>[row.id,row]));
 for(const doc of history.docs){
  const row=doc.data();if(row.status!=='confirmed'||row.kind!==kind||row.sourceId!==id)continue;
  const amountCents=row.returnCents??row.materialCents??row.creditCents;
  if(!amountCents)continue;
  const previous=adjustments.get(doc.id);
  if(previous&&(previous.amountCents!==amountCents||previous.date!==row.date))throw new PlatformError(409,'O histórico financeiro da devolução precisa de conferência.');
  if(!previous)adjustments.set(doc.id,{id:doc.id,date:row.date,amountCents,createdAt:row.createdAt||null,createdBy:row.createdBy||null});
 }
 if(!adjustments.size&&Object.values(state.returned||{}).some(n=>n>0))return old?.settlement||null; // zero-price goods carry no monetary adjustment
 const settlement={...(old?.settlement||{mode:'credit',dueDate:null,payments:[]}),returnAdjustments:[...adjustments.values()],returnStateRevision:state.revision};
 saleBalanceV976({...entry,settlement});
 return settlement;
}
