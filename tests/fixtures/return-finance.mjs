import {randomUUID} from 'node:crypto';
import {financeCollectionPath} from '../../Netlify/Funtions/lib/finance-access.mjs';
import {loadSaleKeys,describeLoadSale} from '../../Netlify/Funtions/lib/load-sales.mjs';
import {saleReceiptPathV807,saleReceiptSignatureV807} from '../../Netlify/Funtions/lib/sale-receipts.mjs';
import {orderCommercialV767} from '../../public/order-document.mjs';
export function seedReturnPayment(s,kind,id,now,paid='full'){
 const company='tenant',entryId=loadSaleKeys(kind==='order'?'order-sale:'+id:id).entryId,path=saleReceiptPathV807(company)+'/'+entryId;
 if(s.records.has(path))return;
 let entry;
 if(kind==='order'){
  const order=s.records.get('empresas/tenant/dados/sm2_orcamentos_guardados/registros/'+id);
  entry={id:entryId,type:'sale',status:'active',date:new Date(now-86400000).toISOString().slice(0,10),amountCents:orderCommercialV767({...order,status:'confirmado'},true).totalCents,source:{type:'order-sale',orderId:id},partner:order.cliente,description:'Venda de pedido',reference:'Pedido',revision:1};
  s.records.set(financeCollectionPath(company)+'/'+entryId,entry);
 }else{
  const items=[...s.records.entries()].filter(([key,row])=>key.includes('/sm2_carregamentos/')&&row.grupoCargaId===id).map(([key,row])=>({...row,id:key.split('/').at(-1)})).sort((a,b)=>a.id.localeCompare(b.id));
  entry=describeLoadSale(items,id,null);
 }
 const cents=paid==='full'?entry.amountCents:paid;
 s.records.set(path,{id:entryId,type:'sale',status:'active',date:entry.date,amountCents:entry.amountCents,signature:saleReceiptSignatureV807(entry),revision:1,settlement:{mode:cents===entry.amountCents?'cash':cents?'partial':'credit',dueDate:'2026-12-30',payments:cents?[{id:randomUUID(),date:entry.date,amountCents:cents}]:[]}});
 return {entry,path};
}
