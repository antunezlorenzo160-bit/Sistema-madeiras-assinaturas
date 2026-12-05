import {createHash} from 'node:crypto';
import {createDeliveryReceiptV765,deliveryDigestV765,deliveryProjectionV765} from './delivery-receipt.mjs';
import {orderCommercialV767,orderCustomerLabelV768,orderCustomerNameV767,orderPromissoriaItems} from '../../../public/order-document.mjs';

const productKey=({titulo,medidas,quantidade,volume,centavos,madeiraCentavos,servicos})=>[
  titulo.split(/\s+(?:—|–|·)\s+/)[0],medidas,quantidade,volume,centavos,madeiraCentavos,servicos
];

function sameOrder(order,snapshot){
  if(orderCustomerNameV767(orderCustomerLabelV768(order))!==orderCustomerNameV767(snapshot.cliente.nome))return false;
  try{
    const pricing=orderCommercialV767({...order,status:'confirmado'},true);
    if(pricing.totalCents!==snapshot.total)return false;
    const items=orderPromissoriaItems(order,pricing);
    return deliveryDigestV765(items.map(productKey))===deliveryDigestV765(snapshot.produtos.map(productKey));
  }catch{return false;}
}

export async function promissoriaDelivery(db,record,view,read=ref=>ref.get(),confirmation=null){
  if(!record.orderId||(confirmation&&(!view.signedAt||!view.signature)))return null;
  const {empresaId,orderId}=record;
  const orderRef=db.doc(`empresas/${empresaId}/dados/sm2_orcamentos_guardados/registros/${orderId}`);
  const order=(await read(orderRef)).data();
  if(!order||order.excluido||order.status!=='entregue')return null;
  if(order.assinaturaStatus==='assinado')return {confirmedAt:order.assinadoEm||null};
  if(order.assinaturaStatus!=='pendente'||!sameOrder(order,record.document.snapshot))return null;
  const inviteId=createHash('sha256').update(`${empresaId}:${orderId}`).digest('hex');
  const inviteRef=db.doc(`empresas/${empresaId}/dados/sm2_entrega_assinaturas/registros/${inviteId}`);
  const invitation=(await read(inviteRef)).data();
  if(invitation?.status!=='pending'||invitation.orderId!==orderId||invitation.empresaId!==empresaId)return null;
  if(!confirmation)return {canConfirm:true};
  const company=(await read(db.doc(`empresas/${empresaId}/dados/sm2_empresas_perfis_dev/registros/${empresaId}`))).data();
  const recipientName=record.document.snapshot.cliente.nome;
  const {tx,now}=confirmation;
  const signatureSource={type:'promissoria',signedAt:view.signedAt,number:record.document.numeroPedido,installment:view.parcela?.numero??null};
  const pedido=deliveryProjectionV765(order,company);
  const receiptV765=createDeliveryReceiptV765({orderId,pedido,recipientName,signatureImage:view.signature,signedAt:now,signatureSource});
  tx.update(inviteRef,{status:'signed',signedName:recipientName,signedAt:now,updatedAt:now,receiptV765});
  tx.update(orderRef,{assinaturaStatus:'assinado',assinadoPor:recipientName,assinadoEm:now,assinaturaCodigoVerificado:false,
    assinaturaMetodo:'confirmacao_entrega_promissoria',assinaturaImagem:view.signature,atualizadoEm:now});
  return {confirmedAt:now};
}
