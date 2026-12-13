import {saleReceiptPathV807} from './sale-receipts.mjs';
import {loadSaleKeys} from './load-sales.mjs';
import {hydrateSaleReturnsV976} from './return-finance.mjs';
import {saleBalanceV976} from '../../../public/sale-receipts.mjs';
import {createHash} from 'node:crypto';
import {financeCollectionPath} from './finance-access.mjs';
import {PlatformError} from './platform.mjs';
import {orderCommercialV767} from '../../../public/order-document.mjs';
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
export const exchangePathV990=c=>financeCollectionPath(c)+'TrocasV990';
export async function prepareExchangeV990(db,c,order,read){
 const meta=order.exchangeV990,ids=meta?.returnIds;
 if(!Array.isArray(ids)||!ids.length||ids.length>50||new Set(ids).size!==ids.length||ids.some(id=>typeof id!=='string'||!uuid.test(id)))throw new PlatformError(400,'Confira os comprovantes da troca.');
 const receipts=[];
 for(const id of ids){
  const receipt=(await read(db.doc(financeCollectionPath(c)+'DevolucoesV970/'+id))).data();
  const old=(await read(db.doc(exchangePathV990(c)+'/'+id))).data();
  if(old)throw new PlatformError(409,'Este material devolvido já pertence a uma troca confirmada. Abra o comprovante.');
  if(!receipt||receipt.status!=='confirmed'||receipt.companyId!==c)throw new PlatformError(409,'Devolução confirmada não encontrada nesta empresa.');
  receipts.push(receipt);
 }
 if(receipts.reduce((n,r)=>n+r.lines.reduce((sum,l)=>sum+Math.max(1,l.pieces?.length||0),0),0)>200)throw new PlatformError(400,'Prepare a troca com até 200 medidas devolvidas.');
 const first=receipts[0];
 if(receipts.some(r=>r.kind!==first.kind||r.sourceId!==first.sourceId||r.customer?.clientId&&r.customer.clientId!==order.clienteIdV938))throw new PlatformError(409,'Use devoluções da mesma entrega e do mesmo cliente.');
 const link=(await read(db.doc('empresas/'+c+'/consultaClientesPreviaV938/'+createHash('sha256').update((first.kind==='order'?'orders':'loads')+':'+first.sourceId).digest('hex')))).data();
 const source=first.kind==='order'?(await read(db.doc('empresas/'+c+'/dados/sm2_orcamentos_guardados/registros/'+first.sourceId))).data():null;
 const client=source?.clienteIdV938||(link?.active?link.clientId:null)||first.customer?.clientId;
 if(!client||client!==order.clienteIdV938)throw new PlatformError(409,'Vincule a entrega original ao cadastro correto na Consulta do cliente antes de confirmar a troca.');
 return {kind:first.kind,sourceId:first.sourceId,returnIds:[...ids],servicesCents:receipts.reduce((s,r)=>s+(r.servicesCents||0),0),materialCents:receipts.reduce((s,r)=>s+(r.materialCents??r.creditCents),0),debtReductionCents:receipts.reduce((s,r)=>s+(r.debtReductionCents||0),0),creditLimitCents:receipts.reduce((s,r)=>s+r.creditCents,0),returned:receipts.flatMap(r=>r.lines),replacementCents:orderCommercialV767({...order,status:'confirmado'},true).totalCents};
}
export function writeExchangeV990(tx,db,c,exchange,order,result,now,uid){
 const record={...exchange,companyId:c,orderId:order.id,customerId:order.clienteIdV938,customer:order.cliente,status:'confirmed',appliedCents:result.amountCents,differenceCents:exchange.replacementCents-result.amountCents,operationId:result.id,date:result.date,createdAt:now,createdBy:uid};
 for(const [index,id]of exchange.returnIds.entries())tx.create(db.doc(exchangePathV990(c)+'/'+id),index?{companyId:c,exchangeId:exchange.returnIds[0],orderId:order.id,status:'confirmed'}:record);
 return record;
}
export async function exchangeProofV990(db,c,returnId,read){
 let record=(await read(db.doc(exchangePathV990(c)+'/'+returnId))).data();if(!record)return null;
 if(record.exchangeId)record=(await read(db.doc(exchangePathV990(c)+'/'+record.exchangeId))).data();
 if(!record||record.companyId!==c||record.status!=='confirmed')throw new PlatformError(409,'Confira o vínculo da troca.');
 const order=(await read(db.doc('empresas/'+c+'/dados/sm2_orcamentos_guardados/registros/'+record.orderId))).data();
 if(!order||order.excluido||!order.exchangeV990?.confirmed)throw new PlatformError(409,'Confira o pedido substituto da troca.');
 const entryId=loadSaleKeys('order-sale:'+record.orderId).entryId,financial=(await read(db.doc(saleReceiptPathV807(c)+'/'+entryId))).data();
 let balanceCents=null;if(financial){const entry={...financial,source:{type:'order-sale',orderId:record.orderId}},settlement=await hydrateSaleReturnsV976(db,c,entry,financial,read);balanceCents=saleBalanceV976({...financial,settlement:settlement||financial.settlement}).balanceCents;}
 return {...record,items:order.itens||[],orderStatus:order.status,balanceCents};
}
