import {financeCollectionPath,financeOwnerContext} from './finance-access.mjs';
import {loadSaleKeys} from './load-sales.mjs';
import {PlatformError} from './platform.mjs';
import {paymentTodayV757} from './purchase-payments.mjs';
import {saleReceiptPathV807,saleReceiptSignatureV807} from './sale-receipts.mjs';
import {paymentDateV757} from '../../../public/purchase-payments.mjs';
import {saleReceivedCentsV807} from '../../../public/sale-receipts.mjs';
import {orderCommercialV767,orderCustomerLabelV768,orderCustomerIdentifiedV768} from '../../../public/order-document.mjs';

const orderEntryId=id=>loadSaleKeys('order-sale:'+id).entryId;
function installmentReceipt(receipt,installments,numero){
  const payments=(receipt?.settlement?.payments||[]).filter(row=>!row.voidedAt);
  const remaining=payments.filter(row=>row.source?.type!=='promissoria'||!row.source.parcela)
    .map(row=>({amountCents:row.amountCents,date:row.date}));
  for(const installment of installments){
    const linked=payments.filter(row=>row.source?.type==='promissoria'&&row.source.parcela===installment.numero);
    let paid=linked.reduce((sum,row)=>sum+row.amountCents,0);
    let date=linked.reduce((last,row)=>row.date>last?row.date:last,'');
    for(const row of remaining){
      const allocated=Math.min(row.amountCents,Math.max(0,installment.centavos-paid));
      if(!allocated)continue;
      paid+=allocated;
      row.amountCents-=allocated;
      if(row.date>date)date=row.date;
    }
    if(installment.numero===numero)return {amountCents:paid,date,totalCents:installment.centavos};
  }
  throw new PlatformError(400,'Selecione a parcela da promissória.');
}

export async function readOrderReceipt(db,empresaId,orderId,read=ref=>ref.get(),installments,numero){
  const receipt=(await read(db.doc(saleReceiptPathV807(empresaId)+'/'+orderEntryId(orderId)))).data();
  if(!receipt)return null;
  const amountCents=saleReceivedCentsV807(receipt);
  const date=(receipt.settlement?.payments||[]).reduce((last,row)=>!row.voidedAt&&row.date>last?row.date:last,'');
  return {amountCents,date,totalCents:receipt.amountCents,...(installments?{installment:installmentReceipt(receipt,installments,numero)}:{})};
}

export async function orderReceiptAction(db,identity,input,now,readNote){
  const confirm=input.action==='order-paid';
  if(confirm&&(input.acknowledged!==true||!paymentDateV757(input.date)||input.date>paymentTodayV757(now)))
    throw new PlatformError(400,'Confirme que o valor já foi recebido e informe a data do pagamento.');
  return db.runTransaction(async tx=>{
    const {empresaId}=await financeOwnerContext(db,identity,ref=>tx.get(ref),confirm,now);
    const {orderId}=input;
    const note=readNote?await readNote(tx,empresaId,orderId):null;
    const installments=note?.parcelas;
    const numero=input.parcela;
    if(installments?!Number.isInteger(numero)||!installments.some(row=>row.numero===numero):numero!==undefined)
      throw new PlatformError(400,'Selecione uma parcela da promissória salva.');
    const order=(await tx.get(db.doc(`empresas/${empresaId}/dados/sm2_orcamentos_guardados/registros/${orderId}`))).data();
    if(!order||order.excluido||!['confirmado','entregue'].includes(order.status))throw new PlatformError(404,'Pedido confirmado ou entregue não encontrado.');
    const partner=orderCustomerLabelV768(order);
    let amountCents;
    try{amountCents=orderCommercialV767({...order,status:'confirmado'},true).totalCents;}
    catch(error){throw new PlatformError(409,error.message);}
    if(!orderCustomerIdentifiedV768(partner)||amountCents<=0)throw new PlatformError(409,'Confira o cliente e o valor do pedido.');
    if(note&&note.snapshot.total!==amountCents)throw new PlatformError(409,'O total do pedido mudou. Confira a promissória antes de registrar o pagamento.');
    const id=orderEntryId(orderId),saleRef=db.doc(financeCollectionPath(empresaId)+'/'+id),receiptRef=db.doc(saleReceiptPathV807(empresaId)+'/'+id);
    const [saleDoc,receiptDoc]=await Promise.all([tx.get(saleRef),tx.get(receiptRef)]);
    const sale=saleDoc.data(),receipt=receiptDoc.data();
    if(sale&&(sale.source?.type!=='order-sale'||sale.source.orderId!==orderId||sale.amountCents!==amountCents||sale.partner!==partner))
      throw new PlatformError(409,'O pedido mudou após o registro da venda. Confira o financeiro.');
    if(!!sale!==!!receipt||sale?.status==='cancelled')throw new PlatformError(409,'Confira a venda e seus recebimentos no financeiro.');
    const paid=receipt?saleReceivedCentsV807(receipt):0;
    const installment=installments?installmentReceipt(receipt,installments,numero):null;
    const selectedAmount=installment?.totalCents??amountCents,selectedPaid=installment?.amountCents??paid;
    const remaining=selectedAmount-selectedPaid;
    if(!confirm||remaining===0)return {empresaId,amountCents:selectedAmount,paidCents:selectedPaid};
    if(input.amountCents!==remaining||remaining<0||remaining>amountCents-paid)throw new PlatformError(409,'O saldo mudou. Confira o valor novamente.');
    if(sale&&input.date<sale.date)throw new PlatformError(400,'A data do recebimento é anterior à venda registrada.');
    const entry=sale||{id,type:'sale',date:input.date,description:'Venda de pedido',partner,reference:'Pedido '+orderId.slice(-12),category:'wood',costCents:null,amountCents,status:'active',revision:1,createdAt:now,createdBy:identity.uid,updatedAt:now,updatedBy:identity.uid,source:{type:'order-sale',orderId}};
    const revision=(receipt?.revision||0)+1;
    const payment={id:loadSaleKeys('order-receipt:'+orderId+':'+revision).entryId,date:input.date,amountCents:remaining,createdAt:now,createdBy:identity.uid,
      ...(installment?{source:{type:'promissoria',parcela:numero}}:{})};
    const next={id,type:'sale',date:entry.date,description:entry.description,partner:entry.partner,reference:entry.reference,amountCents,signature:saleReceiptSignatureV807(entry),loadId:null,status:'active',revision,
      settlement:{mode:installments?'partial':'cash',dueDate:installments?installments.map(row=>row.vencimento).sort().at(-1):null,payments:[...(receipt?.settlement?.payments||[]),payment]},
      createdAt:receipt?.createdAt||now,createdBy:receipt?.createdBy||identity.uid,updatedAt:now,updatedBy:identity.uid};
    if(!sale){
      tx.create(saleRef,entry);
      tx.create(db.doc(saleRef.path+'/versoes/1'),{action:'order-sale.create',at:now,by:identity.uid,previous:null,next:entry});
    }
    tx.set(receiptRef,next);
    tx.create(db.doc(receiptRef.path+'/versoes/'+revision),{action:'sale-receipt.order',at:now,by:identity.uid,previous:receipt||null,next});
    return {empresaId,amountCents:selectedAmount,paidCents:selectedAmount};
  });
}
