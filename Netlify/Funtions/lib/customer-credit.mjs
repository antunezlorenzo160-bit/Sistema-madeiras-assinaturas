import {prepareExchangeV990,writeExchangeV990} from './material-exchanges.mjs';
import {createHash} from 'node:crypto';
import {financeCollectionPath,financeOwnerContext} from './finance-access.mjs';
import {saleReceiptPathV807,saleReceiptSignatureV807} from './sale-receipts.mjs';
import {hydrateSaleReturnsV976} from './return-finance.mjs';
import {cashCollectionV759} from './cash-book.mjs';
import {loadSaleKeys} from './load-sales.mjs';
import {PlatformError} from './platform.mjs';
import {paymentTodayV757} from './purchase-payments.mjs';
import {paymentDateV757} from '../../../public/purchase-payments.mjs';
import {saleBalanceV976} from '../../../public/sale-receipts.mjs';
import {creditOrderSnapshotV978} from '../../../public/customer-credit.mjs';
import {orderCommercialV767,orderCustomerLabelV768} from '../../../public/order-document.mjs';
import {resolveCompanyMemberRole} from './company-session.mjs';
import {billingAccessRef,billingAccessState} from './billing-access.mjs';
import {employeeCan} from '../../../public/employee-permissions.mjs';
async function creditContext(db,identity,read,write,owner,now){
 if(owner)return {...await financeOwnerContext(db,identity,read,write,now),owner:true};
 if(!identity.emailVerified)throw new PlatformError(403,'Confirme seu e-mail.');
 const member=(await read(db.doc('membros/'+identity.uid))).data();
 const company=member?.empresaId&&(await read(db.doc('empresas/'+member.empresaId))).data();
 const ctx=resolveCompanyMemberRole(member,company,identity);
 if(!ctx.roleContext.isCompanyOwner&&(!employeeCan(ctx.member,'clients')||!employeeCan(ctx.member,write?'orders':'budgets',write)))throw new PlatformError(403,'Acesso aos créditos do cliente não autorizado.');
 const policy=(await read(billingAccessRef(db,ctx.empresaId))).data(),access=billingAccessState(policy,now);
 if(!access.read||write&&!access.write)throw new PlatformError(403,'Renove o acesso da empresa.');
 return {empresaId:ctx.empresaId,canWrite:access.write,owner:ctx.roleContext.isCompanyOwner};
}
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i,key=/^[-\w]{1,120}$/;
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const orderPath=c=>`empresas/${c}/dados/sm2_orcamentos_guardados/registros`;
const opPath=c=>financeCollectionPath(c)+'CreditosOperacoesV978';
const fail=message=>{throw new PlatformError(409,message);};
const get=async(read,ref)=>(await read(ref)).data();
async function wallet(db,c,input,read,now){
 const paths=new Map(),bindings=new Map();
 const add=(kind,id,client)=>{if(!['order','load'].includes(kind)||!key.test(id||''))fail('Origem do crédito inválida.');const k=kind+':'+id;paths.set(k,{kind,id});if(client){if(bindings.has(k)&&bindings.get(k)!==client)fail('Confira o vínculo do cliente no documento.');bindings.set(k,client);}};
 if(input.clientId){
  if(!key.test(input.clientId))throw new PlatformError(400,'Selecione o cliente cadastrado.');
  const client=await get(read,db.doc(`empresas/${c}/dados/sm2_clientes/registros/${input.clientId}`));
  if(!client||client.excluido)throw new PlatformError(404,'Cliente não encontrado.');
  const [returns,orders,links]=await Promise.all([
   read(db.collection(financeCollectionPath(c)+'DevolucoesV970').where('customer.clientId','==',input.clientId).limit(501)),
   read(db.collection(orderPath(c)).where('clienteIdV938','==',input.clientId).limit(201)),
   read(db.collection(`empresas/${c}/consultaClientesPreviaV938`).where('clientId','==',input.clientId).limit(201))]);
  if(returns.docs.length>500||orders.docs.length>200||links.docs.length>200)fail('Histórico acima do limite. Consulte o crédito pelo documento original.');
  for(const d of returns.docs){const r=d.data();if(r.status==='confirmed')add(r.kind,r.sourceId,input.clientId);}
  for(const d of orders.docs)add('order',d.id,input.clientId);
  for(const d of links.docs){const r=d.data();if(r.active&&['orders','loads'].includes(r.source))add(r.source==='orders'?'order':'load',r.recordId,input.clientId);}
 }else add(input.kind,input.sourceId,null);
 if(paths.size>100)fail('Mais de 100 documentos. Consulte pelo documento original.');
 const rows=[];
 for(const origin of [...paths.values()].sort((a,b)=>(a.kind+':'+a.id).localeCompare(b.kind+':'+b.id))){
  const id=loadSaleKeys(origin.kind==='order'?'order-sale:'+origin.id:origin.id).entryId,ref=db.doc(saleReceiptPathV807(c)+'/'+id),old=await get(read,ref);
  if(!old||old.status!=='active')continue;
  const sourceOrder=origin.kind==='order'?await get(read,db.doc(orderPath(c)+'/'+origin.id)):null;
  const linkId=createHash('sha256').update((origin.kind==='order'?'orders':'loads')+':'+origin.id).digest('hex');
  const link=await get(read,db.doc(`empresas/${c}/consultaClientesPreviaV938/${linkId}`));
  let snapshotClient=null;
  if(!sourceOrder?.clienteIdV938&&!link?.active){
   const history=await read(db.collection(financeCollectionPath(c)+'DevolucoesV970').where('originKey','==',hash([origin.kind,origin.id])).limit(501));
   if(history.docs.length>500)fail('Confira o histórico de vínculo do crédito.');
   const clients=new Set(history.docs.map(d=>d.data()).filter(r=>r.status==='confirmed'&&r.kind===origin.kind&&r.sourceId===origin.id).map(r=>r.customer?.clientId).filter(Boolean));
   if(clients.size>1)fail('Devoluções vinculadas a cadastros diferentes. Confira o documento.');snapshotClient=[...clients][0]||null;
  }
  let clientId=sourceOrder?.clienteIdV938||(link?.active?link.clientId:null)||snapshotClient||bindings.get(origin.kind+':'+origin.id)||null;
  if(input.clientId&&clientId!==input.clientId)fail('O cliente do documento mudou. Confira o vínculo antes de usar o crédito.');
  if(old.creditCustomerId&&old.creditCustomerId!==clientId)fail('Crédito já vinculado a outro cadastro. Confira o documento original.');
  let entry=origin.kind==='order'?await get(read,db.doc(financeCollectionPath(c)+'/'+id)):null;
  if(origin.kind==='order'&&(!entry||entry.source?.type!=='order-sale'||entry.source.orderId!==origin.id))fail('Confira a venda original do crédito.');
  if(origin.kind==='load'){
   if(old.loadId!==origin.id)fail('Confira a carga original do crédito.');
   entry={id,type:'sale',date:old.date,amountCents:old.amountCents,status:old.status,source:{type:'load-sale',loadId:origin.id}};
  }
  if(origin.kind==='order'&&(entry.amountCents!==old.amountCents||saleReceiptSignatureV807(entry)!==old.signature))fail('A venda original mudou. Confira o financeiro.');
  const settlement=await hydrateSaleReturnsV976(db,c,entry,old,read)||old.settlement;
  const balance=saleBalanceV976({...entry,settlement},paymentTodayV757(now));
  if(balance.creditCents)rows.push({origin,entry,ref,old,settlement,balance,clientId});
 }
 return rows;
}
function publicRows(rows){return rows.map(r=>({kind:r.origin.kind,sourceId:r.origin.id,availableCents:r.balance.creditCents,partner:r.old.partner||r.entry.partner||'',date:r.entry.date}));}
export async function customerCreditV978(db,identity,input,now=Date.now()){
 if(input?.expectedClientId!==undefined&&(input.action!=='balance'||!key.test(input.expectedClientId||'')||input.clientId||!['order','load'].includes(input.kind)||!key.test(input.sourceId||'')))throw new PlatformError(400,'Confira o cliente e a origem do crédito da troca.');
 if(input?.exchange!==undefined&&(input.exchange!==true||input.action!=='confirm-order'))throw new PlatformError(400,'Indicação de troca inválida.');
 if(!input||!['balance','refund','confirm-order','operation','history'].includes(input.action))throw new PlatformError(400,'Ação inválida.');
 const write=['refund','confirm-order'].includes(input.action);
 if(write&&(!uuid.test(input.id||'')||input.acknowledged!==true||!Number.isSafeInteger(input.amountCents)||(input.amountCents<0||input.amountCents===0&&!(input.action==='confirm-order'&&input.exchange===true))||input.amountCents>100000000000))throw new PlatformError(400,'Confira o valor e a confirmação do acerto.');
 if(input.action==='operation'&&!uuid.test(input.id||''))throw new PlatformError(400,'Referência inválida.');
 return db.runTransaction(async tx=>{
  const context=await creditContext(db,identity,r=>tx.get(r),write,input.action==='refund'||input.exchange===true||!input.clientId,now),c=context.empresaId;
  if(input.companyId!==c)throw new PlatformError(403,'A empresa mudou.');
  const read=r=>tx.get(r),operationRef=input.id?db.doc(opPath(c)+'/'+input.id):null;
  const operation=operationRef?await get(read,operationRef):null;
  if(input.action==='operation'&&operation&&operation.by!==identity.uid&&!context.owner)throw new PlatformError(403,'Operação de outro responsável.');
  if(input.action==='operation')return {companyId:c,operation:operation?.result||null};
  const signature=write?hash(input):null;
  if(operation){if(operation.signature!==signature)fail('Esta referência já foi usada com outros dados.');const result=operation.result;if(result.order){const current=await get(read,db.doc(orderPath(c)+'/'+result.order.id));return {...result,order:current||result.order,repeated:true};}return {...result,repeated:true};}
  if(input.action==='history'){
   if(!context.owner)throw new PlatformError(403,'Histórico financeiro exclusivo do responsável.');
   let query=db.collection(opPath(c));
   if(input.clientId){if(!key.test(input.clientId))throw new PlatformError(400,'Cliente inválido.');query=query.where('clientId','==',input.clientId);}
   else{if(!['order','load'].includes(input.kind)||!key.test(input.sourceId||''))throw new PlatformError(400,'Documento inválido.');query=query.where('kind','==',input.kind).where('sourceId','==',input.sourceId);}
   if(input.cursor){if(!uuid.test(input.cursor))throw new PlatformError(400,'Página inválida.');query=query.orderBy('__name__').startAfter(input.cursor);}
   const result=await read(query.limit(51)),docs=result.docs.slice(0,50);return {companyId:c,operations:docs.map(d=>d.data().result),cursor:result.docs.length>50?docs.at(-1).id:null};
  }
  let target=null,date=paymentTodayV757(now),targetRefs=null,exchange=null;
  if(input.action==='refund'){
   date=input.date;
   if(!paymentDateV757(date)||date>paymentTodayV757(now)||!['pix','cash','transfer'].includes(input.method)||typeof input.reference!=='string'||input.reference.length>120)throw new PlatformError(400,'Confira data, forma e referência da devolução do dinheiro.');
  }
  if(input.action==='confirm-order'){
   if(!key.test(input.orderId||'')||!input.clientId||!/^\d{4}-\d{2}-\d{2}$/.test(input.dataEntrega||'')||!paymentDateV757(input.dataEntrega)||!Number.isSafeInteger(input.ordemFila)||input.ordemFila<1||input.ordemFila>1000000)throw new PlatformError(400,'Confira o pedido e a entrega.');
   const ref=db.doc(orderPath(c)+'/'+input.orderId),order=await get(read,ref);
   if(!order||order.excluido||['confirmado','entregue'].includes(order.status)||order.clienteIdV938!==input.clientId)fail('Reabra o orçamento pendente do cliente cadastrado.');
   const orderSignature=createHash('sha256').update(creditOrderSnapshotV978({...order,id:input.orderId})).digest('hex');
   if(input.orderSignature!==orderSignature)fail('O orçamento mudou. Salve e confira novamente antes de confirmar.');
   if(Boolean(order.exchangeV990)!==Boolean(input.exchange))fail('Confira a indicação de troca no pedido.');
   if(input.exchange){exchange=await prepareExchangeV990(db,c,{...order,id:input.orderId},read);if(input.amountCents>exchange.creditLimitCents)fail('O crédito ultrapassa o valor disponível para esta troca.');}
   const amountCents=orderCommercialV767({...order,status:'confirmado'},true).totalCents;
   if(input.amountCents>amountCents||input.amountCents!==(order.creditIntentV978?.amountCents||0)||input.amountCents>0&&order.creditIntentV978?.customerId!==input.clientId)fail('Salve o valor de crédito pretendido no orçamento antes de confirmar.');
   const id=loadSaleKeys('order-sale:'+input.orderId).entryId,saleRef=db.doc(financeCollectionPath(c)+'/'+id),receiptRef=db.doc(saleReceiptPathV807(c)+'/'+id);
   const [sale,receipt]=await Promise.all([get(read,saleRef),get(read,receiptRef)]);
   if(sale||receipt)fail('Já existe financeiro para este pedido. Confira antes de confirmar.');
   const entry={id,type:'sale',date,description:'Venda de pedido',partner:orderCustomerLabelV768(order),reference:'Pedido '+input.orderId.slice(-12),category:'wood',costCents:null,amountCents,status:'active',revision:1,createdAt:now,updatedAt:now,createdBy:identity.uid,updatedBy:identity.uid,source:{type:'order-sale',orderId:input.orderId}};
   target={...order,id:input.orderId,status:'confirmado',dataEntrega:input.dataEntrega,urgencia:input.urgencia==='alta'?'alta':'baixa',ordemFila:input.ordemFila,confirmadoEm:now,reservaEncerradaEm:now,...(input.amountCents?{creditAppliedV978:{id:input.id,customerId:input.clientId,amountCents:input.amountCents,date}}:{}),...(exchange?{exchangeV990:{returnIds:exchange.returnIds,confirmed:true,operationId:input.id}}:{})};
   targetRefs={ref,entry,saleRef,receiptRef};
  }
  const rows=await wallet(db,c,exchange?{kind:exchange.kind,sourceId:exchange.sourceId}:input,read,now),availableCents=rows.reduce((s,r)=>s+r.balance.creditCents,0);
  if(input.expectedClientId&&rows.some(r=>r.clientId!==input.expectedClientId))fail('O crédito desta entrega não está vinculado ao cliente selecionado. Confira o vínculo do documento original na Consulta do cliente.');
  if(exchange&&rows.some(r=>r.clientId!==input.clientId))fail('Confira o cadastro do cliente no crédito original.');
  if(!Number.isSafeInteger(availableCents))fail('Saldo acima do limite.');
  if(!write)return {companyId:c,availableCents,origins:context.owner?publicRows(rows):[],canWrite:context.canWrite};
  if(input.amountCents>availableCents)fail('O saldo disponível mudou. Consulte o crédito novamente.');
  let remaining=input.amountCents;const allocations=[];
  for(const row of rows){
   const historic=saleBalanceV976({...row.entry,settlement:row.settlement},date).creditCents;
   const amountCents=Math.min(remaining,row.balance.creditCents,historic);if(!amountCents)continue;
   if((row.settlement.creditDispositions||[]).length>=500)fail('Documento atingiu o limite de acertos.');
   const event={id:input.id,type:input.action==='refund'?'refund':'apply',amountCents,date,createdAt:now,createdBy:identity.uid,...(target?{targetOrderId:input.orderId}:{method:input.method,reference:input.reference})};
   const settlement={...row.settlement,creditDispositions:[...(row.settlement.creditDispositions||[]),event]};
   saleBalanceV976({...row.entry,settlement});
   allocations.push({row,amountCents,settlement});remaining-=amountCents;if(!remaining)break;
  }
  if(remaining)fail('Na data informada o crédito ainda não estava disponível.');
  // All reads finish before any write; source debits and payout/order are one transaction.
  for(const {row,settlement} of allocations){
   const next={...row.old,settlement,creditCustomerId:row.clientId||null,revision:(row.old.revision||0)+1,updatedAt:now,updatedBy:identity.uid};
   tx.set(row.ref,next);tx.create(db.doc(row.ref.path+'/versoes/'+next.revision),{action:'customer-credit.'+input.action,at:now,by:identity.uid,previous:row.old,next});
  }
  const result={companyId:c,id:input.id,action:input.action,amountCents:input.amountCents,date,availableCents:availableCents-input.amountCents,allocations:allocations.map(a=>({kind:a.row.origin.kind,sourceId:a.row.origin.id,amountCents:a.amountCents})),...(target?{order:target}:{method:input.method,reference:input.reference})};
  if(target){
   const {entry,ref,saleRef,receiptRef}=targetRefs;
   const next={id:entry.id,type:'sale',date,description:entry.description,partner:entry.partner,reference:entry.reference,amountCents:entry.amountCents,signature:saleReceiptSignatureV807(entry),loadId:null,status:'active',revision:1,settlement:{mode:'credit',dueDate:input.dataEntrega,payments:[],creditApplications:input.amountCents?[{id:input.id,date,amountCents:input.amountCents,allocations:result.allocations,createdAt:now,createdBy:identity.uid}]:[]},createdAt:now,updatedAt:now,createdBy:identity.uid,updatedBy:identity.uid};
   tx.set(ref,target);tx.create(saleRef,entry);tx.create(receiptRef,next);
   tx.create(db.doc(receiptRef.path+'/versoes/1'),{action:'customer-credit.apply',at:now,by:identity.uid,previous:null,next});
  }else{
   const cash={id:input.id,date,direction:'out',category:'expense',amountCents:input.amountCents,description:'Devolução de dinheiro ao cliente · '+({pix:'Pix',cash:'Dinheiro',transfer:'Transferência'}[input.method]),partner:String(rows[0]?.old.partner||rows[0]?.entry.partner||'').slice(0,120),clienteIdV938:input.clientId||rows[0]?.clientId||null,reference:input.reference,status:'active',revision:1,source:{type:'customer-credit-refund',operationId:input.id},createdAt:now,updatedAt:now,createdBy:identity.uid,updatedBy:identity.uid};
   const ref=db.doc(cashCollectionV759(c)+'/'+input.id);tx.create(ref,cash);tx.create(db.doc(ref.path+'/versoes/1'),{action:'customer-credit.refund',at:now,by:identity.uid,previous:null,next:cash});
  }
  if(exchange)result.exchange=writeExchangeV990(tx,db,c,exchange,target,result,now,identity.uid);
  tx.create(operationRef,{id:input.id,clientId:input.clientId||rows[0]?.clientId||null,kind:input.kind||null,sourceId:input.sourceId||null,signature,result,at:now,by:identity.uid});return result;
 });
}
