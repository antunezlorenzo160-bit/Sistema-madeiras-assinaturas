import {financeCollectionPath} from './finance-access.mjs';
import {crmToday} from '../../../public/crm.mjs';
import {PlatformError} from './platform.mjs';
// Read-only commercial projection. Canonical receipt date/signature and cash stay untouched.
export async function orderFinanceDatesV982(db,company,{from,to}){
 const saved=await db.collection(financeCollectionPath(company)).where('source.type','==','order-sale').limit(1001).get();
 if(saved.docs.length>1000)throw new PlatformError(409,'Muitas vendas de pedidos. Confira o arquivamento antes de usar os totais.');
 const rows=await Promise.all(saved.docs.map(async doc=>{
  const row={...doc.data(),id:doc.id},orderId=row.source?.orderId;
  if(typeof orderId!=='string'||!/^[-\w]{1,180}$/.test(orderId))throw new PlatformError(409,'Confira o vínculo da venda com o pedido.');
  const order=(await db.doc(`empresas/${company}/dados/sm2_orcamentos_guardados/registros/${orderId}`).get()).data();
  if(order?.empresaId&&order.empresaId!==company)throw new PlatformError(409,'Vínculo do pedido com outra empresa.');
  const candidates=[order?.criadoEm,order?.confirmadoEm,order?.entregueEm].map(Number),at=candidates.find(n=>Number.isFinite(n)&&n>0),date=at?crmToday(at):row.date;
  return {...row,date,source:{...row.source,financialRecordedDate:row.date,...(at?{dateBasis:'order-document'}:{})}};
 }));
 return rows.filter(row=>row.date>=from&&row.date<=to);
}
