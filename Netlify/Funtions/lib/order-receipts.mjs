import {crmToday} from '../../../public/crm.mjs';
import {hydrateSaleReturnsV976} from './return-finance.mjs';
import {financeCollectionPath,financeOwnerContext} from './finance-access.mjs';
import {loadSaleKeys} from './load-sales.mjs';
import {PlatformError} from './platform.mjs';
import {paymentTodayV757} from './purchase-payments.mjs';
import {saleReceiptPathV807,saleReceiptSignatureV807} from './sale-receipts.mjs';
import {paymentDateV757} from '../../../public/purchase-payments.mjs';
import {saleReceivedCentsV807,saleBalanceV976,saleInstallmentsV976} from '../../../public/sale-receipts.mjs';
import {orderCommercialV767,orderCustomerLabelV768,orderCustomerIdentifiedV768} from '../../../public/order-document.mjs';

const orderEntryId=id=>loadSaleKeys('order-sale:'+id).entryId;
function installmentReceipt(receipt,installments,numero){
 const rows=saleInstallmentsV976(receipt,installments.map(row=>({number:row.numero,amountCents:row.centavos,dueDate:row.vencimento})));
 const row=rows.find(row=>row.number===numero);
 if(!row)throw new PlatformError(400,'Selecione a parcela da promissória.');
 const payments=(receipt?.settlement?.payments||[]).filter(p=>!p.voidedAt),date=payments.reduce((last,p)=>p.date>last?p.date:last,'');
 return {amountCents:row.paidCents,date,totalCents:row.amountCents,returnedCents:row.returnReductionCents,...(row.creditAppliedCents?{creditAppliedCents:row.creditAppliedCents}:{}),balanceCents:row.remaining};
}

export async function readOrderReceipt(db,empresaId,orderId,read=ref=>ref.get(),installments,numero){
  const saved=(await read(db.doc(saleReceiptPathV807(empresaId)+'/'+orderEntryId(orderId)))).data();
  if(!saved)return null;
  const settlement=await hydrateSaleReturnsV976(db,empresaId,{amountCents:saved.amountCents,source:{type:'order-sale',orderId}},saved,read);
  const receipt=settlement?{...saved,settlement}:saved;
  const amountCents=saleReceivedCentsV807(receipt);
  const date=(receipt.settlement?.payments||[]).reduce((last,row)=>!row.voidedAt&&row.date>last?row.date:last,'');
  const balance=saleBalanceV976(receipt);
  return {amountCents,date,totalCents:receipt.amountCents,...(balance.returnedCents||balance.appliedIncomingCents?balance:{}),...(installments?{installment:installmentReceipt(receipt,installments,numero)}:{})};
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
    const sale=saleDoc.data(),storedReceipt=receiptDoc.data();
    let receipt=storedReceipt;
    if(sale&&(sale.source?.type!=='order-sale'||sale.source.orderId!==orderId||sale.amountCents!==amountCents||sale.partner!==partner))
      throw new PlatformError(409,'O pedido mudou após o registro da venda. Confira o financeiro.');
    if(!!sale!==!!receipt||sale?.status==='cancelled')throw new PlatformError(409,'Confira a venda e seus recebimentos no financeiro.');
    const hydrated=await hydrateSaleReturnsV976(db,empresaId,sale||{id,type:'sale',amountCents,source:{type:'order-sale',orderId}},storedReceipt,ref=>tx.get(ref));
    if(hydrated)receipt={...(storedReceipt||{amountCents}),settlement:hydrated};
    const paid=receipt?saleReceivedCentsV807(receipt):0;
    const balance=saleBalanceV976({amountCents,settlement:receipt?.settlement});
    const installment=installments?installmentReceipt(receipt||{amountCents,settlement:{payments:[]}},installments,numero):null;
    const selectedAmount=installment?.totalCents??amountCents,selectedPaid=installment?.amountCents??paid;
    const remaining=installment?.balanceCents??balance.balanceCents;
    if(!confirm||remaining===0)return {empresaId,amountCents:selectedAmount,paidCents:selectedPaid,balanceCents:remaining,returnedCents:installment?.returnedCents??balance.returnedCents,creditCents:balance.creditCents};
    if(input.amountCents!==remaining||remaining<0||remaining>balance.balanceCents)throw new PlatformError(409,'O saldo mudou. Confira o valor novamente.');
    if(sale&&input.date<sale.date)throw new PlatformError(400,'A data do recebimento é anterior à venda registrada.');
    const commercialAt=[order.criadoEm,order.confirmadoEm,order.entregueEm].map(Number).find(n=>Number.isFinite(n)&&n>0&&n<=now),commercialDate=commercialAt?crmToday(commercialAt):null;
    if(!sale&&commercialDate&&input.date<commercialDate)throw new PlatformError(400,'O recebimento não pode ser anterior à data do pedido.');
    const entry=sale||{id,type:'sale',date:commercialDate||input.date,description:'Venda de pedido',partner,reference:'Pedido '+orderId.slice(-12),category:'wood',costCents:null,amountCents,status:'active',revision:1,createdAt:now,createdBy:identity.uid,updatedAt:now,updatedBy:identity.uid,source:{type:'order-sale',orderId,dateBasis:commercialDate?'order-document':'first-receipt'}};
    const revision=(receipt?.revision||0)+1;
    const payment={id:loadSaleKeys('order-receipt:'+orderId+':'+revision).entryId,date:input.date,amountCents:remaining,createdAt:now,createdBy:identity.uid,
      ...(installment?{source:{type:'promissoria',parcela:numero}}:{})};
    const next={...(receipt?.creditCustomerId?{creditCustomerId:receipt.creditCustomerId}:{}),id,type:'sale',date:entry.date,description:entry.description,partner:entry.partner,reference:entry.reference,amountCents,signature:saleReceiptSignatureV807(entry),loadId:null,status:'active',revision,
      settlement:{...(receipt?.settlement||{}),mode:installments?'partial':'cash',dueDate:installments?installments.map(row=>row.vencimento).sort().at(-1):null,payments:[...(receipt?.settlement?.payments||[]),payment]},
      createdAt:receipt?.createdAt||now,createdBy:receipt?.createdBy||identity.uid,updatedAt:now,updatedBy:identity.uid};
    if(!sale){
      tx.create(saleRef,entry);
      tx.create(db.doc(saleRef.path+'/versoes/1'),{action:'order-sale.create',at:now,by:identity.uid,previous:null,next:entry});
    }
    tx.set(receiptRef,next);
    tx.create(db.doc(receiptRef.path+'/versoes/'+revision),{action:'sale-receipt.order',at:now,by:identity.uid,previous:storedReceipt||null,next});
    return {empresaId,amountCents:selectedAmount,paidCents:selectedPaid+remaining,balanceCents:0,returnedCents:installment?.returnedCents??balance.returnedCents,creditCents:balance.creditCents};
  });
}

