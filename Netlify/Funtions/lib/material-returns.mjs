import {readReturnFinanceV976,writeReturnFinanceV976} from './return-finance.mjs';
import {describeLoadSale,loadSaleKeys} from './load-sales.mjs';
import {orderBundlePathV767} from './order-document.mjs';
import {createHash} from 'node:crypto';
import {financeOwnerContext,financeCollectionPath} from './finance-access.mjs';
import {FINANCE_PREVIEW} from './finance-context.mjs';
import {PlatformError} from './platform.mjs';
import {orderCommercialV767,orderLineUnitsV767,orderCustomerLabelV768,orderCustomerIdentifiedV768} from '../../../public/order-document.mjs';
import {completedLoadSale,loadServiceSplit} from '../../../public/load-sales.mjs';
import {chContactV938} from '../../../public/customer-history.mjs';
import {crmDate,crmToday} from '../../../public/crm.mjs';
import {RETURN_PHYSICAL_FIELDS_V970,returnUnitsV970,returnRoundV970,returnAllocateV970,materialReturnV970} from '../../../public/material-returns.mjs';
export const returnPathV970=company=>financeCollectionPath(company)+'DevolucoesV970';
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const valid=id=>typeof id==='string'&&/^[-\w]{1,180}$/.test(id);
const uuid=id=>typeof id==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(id);
const data=s=>s.exists?s.data():null;
const sourcePath=(company,kind)=>'empresas/'+company+'/dados/'+(kind==='order'?'sm2_orcamentos_guardados':'sm2_carregamentos')+'/registros';
const originKey=(kind,id)=>hash([kind,id]);
const physical=item=>Object.fromEntries(RETURN_PHYSICAL_FIELDS_V970.filter(key=>item[key]!==undefined).map(key=>[key,item[key]]));
async function readSource(db,company,kind,id,read=ref=>ref.get()){
 if(!['order','load'].includes(kind)||!valid(id))throw new PlatformError(400,'Escolha Pedido ou Carregamento e um registro válido.');
 let items,customer,date,values,saleAmountCents,expectedSale=null,stockOrigins={},processing={};
 if(kind==='order'){
  const row=data(await read(db.doc(sourcePath(company,kind)+'/'+id)));
  if(!row||row.excluido||row.status!=='entregue'||row.empresaId&&row.empresaId!==company)throw new PlatformError(409,'Selecione um pedido entregue desta empresa.');
  if(!Array.isArray(row.itens)||row.itens.length>200)throw new PlatformError(409,'O pedido precisa de conferência ou ultrapassa 200 itens.');
  items=row.itens;customer=chContactV938(row);customer.name=orderCustomerLabelV768(row);
  const at=Number(row.entregueEm||row.entregaRegistradaEm);if(!Number.isFinite(at)||at<=0)throw new PlatformError(409,'Confira a data da entrega no pedido original.');date=crmToday(at);
  const commercial=orderCommercialV767({...row,status:'confirmado'},true);
  processing=Object.fromEntries(items.map((item,index)=>[String(index),{aplainado:(item.tipoMedida||item.tipoCadastro||'m3')==='m3'&&(item.aplainamento===true||item.acabamentoV992==='aplainado'),servicesCents:commercial.lines[index].parts[1]+commercial.lines[index].parts[2],endireitado:item.endireitamento===true||item.endireitadoV992===true}]));
  saleAmountCents=commercial.totalCents;values=commercial.lines.map(line=>({totalCents:line.parts.reduce((s,n)=>s+n,0),materialCents:line.parts[0]}));
 }else{
  let docs;
  if(id.startsWith('legacy-')){const snap=await read(db.doc(sourcePath(company,kind)+'/'+id.slice(7)));docs=snap.exists?[snap]:[];}
  else docs=(await read(db.collection(sourcePath(company,kind)).where('grupoCargaId','==',id).limit(201))).docs;
  if(!docs.length||docs.length>200)throw new PlatformError(409,'Carregamento indisponível ou acima de 200 itens.');
  items=docs.map(doc=>({...doc.data(),id:doc.id})).sort((a,b)=>a.id.localeCompare(b.id));
  if(items.some(item=>item.empresaId&&item.empresaId!==company||item.excluido))throw new PlatformError(403,'Carregamento indisponível nesta empresa.');
  const bundle=data(await read(db.doc(orderBundlePathV767(company,id))));
  if(items.some(item=>item.pedidoOrigemCargaV930)||bundle?.orders?.length)throw new PlatformError(409,'Há pedido vinculado a este carregamento. Faça a devolução pelo pedido original para evitar duplicidade.');
  const sale=completedLoadSale(items);if(!sale)throw new PlatformError(409,'Selecione um carregamento já baixado, sem cancelamento ou inconsistência.');
  saleAmountCents=sale.amountCents;
  const config=data(await read(db.doc(financeCollectionPath(company)+'VendasCarga/'+loadSaleKeys(id).configId)));
  expectedSale=describeLoadSale(items,id,config);
  const customerRow=[...items].sort((a,b)=>Number(b.dadosClienteCargaV407?.atualizadoEm||0)-Number(a.dadosClienteCargaV407?.atualizadoEm||0))[0];customer=chContactV938(customerRow);customer.name=sale.partner;date=sale.date;
  const gross=items.map(item=>Math.round(Number(item.valor||0)*100)),net=returnAllocateV970(sale.subtotalCents-sale.discountCents,gross);
  values=items.map((item,index)=>{const split=loadServiceSplit([item],gross[index],0);return {totalCents:net[index],materialCents:split.woodCents==null?null:gross[index]?returnRoundV970(net[index],split.woodCents,gross[index]):0};});
  processing=Object.fromEntries(items.map((item,index)=>[String(index),{aplainado:(item.tipoMedida||item.tipoCadastro||'m3')==='m3'&&(item.aplainamento===true||item.acabamentoV992==='aplainado'),servicesCents:values[index].materialCents===null?null:net[index]-values[index].materialCents,endireitado:item.endireitamento===true||item.endireitadoV992===true}]));
 }
 if(!orderCustomerIdentifiedV768(customer.name))throw new PlatformError(409,'Identifique o cliente na entrega original antes de devolver materiais.');
 const lines=items.map((item,index)=>{
  const amount=orderLineUnitsV767(item,true),scale=amount.byVolume?1000000:1,soldUnits=returnUnitsV970(amount.total,scale);
  const kind=item.tipoMedida||item.tipoCadastro||'m3',number=value=>Number(value||0).toLocaleString('pt-BR',{maximumFractionDigits:6});
  const measure=kind==='unidade'?item.bitolaUnidadeV910:kind==='granel'||item.vendaFechadaM3||item.lastroM3V825?number(amount.total)+' '+amount.unit:[Number(item.espessura)>0?number(item.espessura)+' cm esp.':'',Number(item.largura)>0?number(item.largura)+' cm larg.':'',Number(item.comprimento)>0?number(item.comprimento)+' m':''].filter(Boolean).join(' × ');
  const description=[String(item.madeira||item.especie||'Material').slice(0,120),item.produto,measure,item.qualidade].filter(Boolean).join(' · ').slice(0,360);
  const result={key:String(index),description,physical:physical(item),soldUnits,scale,unit:amount.unit,...values[index]};
  return result;
 });
 // Presentation metadata stays outside the existing signature so old receipts remain readable.
 const stockName=value=>['estoque1','verde1'].includes(value)?'estoque1':['estoque2','verde2'].includes(value)?'estoque2':null;
 for(const [index,item]of items.entries())stockOrigins[String(index)]=stockName(item.estoqueOrigem);
 if(kind==='order'&&Object.values(stockOrigins).some(value=>!value)){
  const related=await read(db.collection(sourcePath(company,'load')).where('pedidoOrigemCargaV930.pedidoId','==',id).limit(201));
  if(related.docs.length<=200)for(const line of lines){
   if(stockOrigins[line.key])continue;
   const candidates=related.docs.map(doc=>doc.data()).filter(row=>!row.excluido&&row.cargaStatus==='concluido'&&row.cargaBaixadaEm&&String(row.pedidoOrigemCargaV930?.itemIndex)===line.key);
   const origins=[...new Set(candidates.map(row=>stockName(row.estoqueOrigem)))];
   if(candidates.length&&origins.length===1&&origins[0])stockOrigins[line.key]=origins[0];
  }
 }
 const result={kind,id,customer,date,lines};return {...result,processing,processingSignature:hash(processing),stockOrigins,saleAmountCents,expectedSale,signature:hash({...result,lines:result.lines.map(({description,...line})=>line)}),originKey:originKey(kind,id)};
}
export async function readReturnSourceV970(db,identity,input,now=Date.now()){
 const ctx=await financeOwnerContext(db,identity,undefined,false,now);if(input.companyId!==ctx.empresaId)throw new PlatformError(403,'A empresa da tela mudou.');
 const source=await readSource(db,ctx.empresaId,input.kind,input.sourceId);
 const state=data(await db.doc(returnPathV970(ctx.empresaId)+'Origens/'+source.originKey).get())||{revision:0,returned:{}};
 if(state.signature&&state.signature!==source.signature)throw new PlatformError(409,'A entrega mudou depois de uma devolução. Confira o documento original antes de continuar.');
 const financial=await readReturnFinanceV976(db,ctx.empresaId,source,state,ref=>ref.get(),now);
 source.financial=financial.view;delete source.expectedSale;
 const latest=await financeOwnerContext(db,identity,undefined,false,now);if(latest.empresaId!==ctx.empresaId)throw new PlatformError(403,'A empresa mudou.');
 return {companyId:ctx.empresaId,source,state:{revision:state.revision,returned:state.returned,...(state.servicesReturnedV992?{servicesReturnedV992:state.servicesReturnedV992}:{})}};
}
export async function listReturnOriginsV970(db,identity,input,now=Date.now()){
 const ctx=await financeOwnerContext(db,identity,undefined,false,now);if(input.companyId!==ctx.empresaId||!['order','load'].includes(input.kind)||input.cursor&&!valid(input.cursor))throw new PlatformError(400,'Consulta inválida.');
 let query=db.collection(sourcePath(ctx.empresaId,input.kind)).orderBy('__name__');if(input.cursor)query=query.startAfter(input.cursor);
 const snap=await query.limit(101).get(),docs=snap.docs.slice(0,100),map=new Map();
 for(const doc of docs){
  const row=doc.data();if(row.excluido||row.empresaId&&row.empresaId!==ctx.empresaId)continue;
  if(input.kind==='order'&&row.status!=='entregue'||input.kind==='load'&&(!row.cargaBaixadaEm||row.cargaStatus==='montagem'||row.cargaArquivadaInconsistenteEm||['cancelado','cancelled','excluido'].includes(row.cargaStatus)))continue;
  const id=input.kind==='order'?doc.id:row.grupoCargaId||'legacy-'+doc.id,contact=chContactV938(row),name=input.kind==='order'?orderCustomerLabelV768(row):contact.name;
  map.set(id,{id,customer:name||'Cliente não informado',reference:input.kind==='order'?String(row.numeroPedido||id):id,at:Number(row.entregueEm||row.entregaRegistradaEm||row.cargaBaixadaEm||0)});
 }
 const latest=await financeOwnerContext(db,identity,undefined,false,now);if(latest.empresaId!==ctx.empresaId)throw new PlatformError(403,'A empresa mudou.');
 return {companyId:ctx.empresaId,rows:[...map.values()],nextCursor:snap.docs.length>100?docs.at(-1).id:null};
}
export async function listReturnsV970(db,identity,input,now=Date.now()){
 const ctx=await financeOwnerContext(db,identity,undefined,false,now);if(input.companyId!==ctx.empresaId)throw new PlatformError(403,'A empresa mudou.');
 let query=db.collection(returnPathV970(ctx.empresaId)).orderBy('__name__');if(input.cursor){if(!valid(input.cursor))throw new PlatformError(400,'Página inválida.');query=query.startAfter(input.cursor);}
 const snap=await query.limit(51).get();const latest=await financeOwnerContext(db,identity,undefined,false,now);if(latest.empresaId!==ctx.empresaId)throw new PlatformError(403,'A empresa mudou.');return {companyId:ctx.empresaId,rows:snap.docs.slice(0,50).map(doc=>({...doc.data(),id:doc.id})),nextCursor:snap.docs.length>50?snap.docs[49].id:null};
}
export async function readReturnReceiptV970(db,identity,input,now=Date.now()){
 const ctx=await financeOwnerContext(db,identity,undefined,false,now);if(input.companyId!==ctx.empresaId||!uuid(input.id))throw new PlatformError(400,'Comprovante inválido.');
 const receipt=data(await db.doc(returnPathV970(ctx.empresaId)+'/'+input.id).get());let extra={};
 if(receipt)try{
  const source=await readSource(db,ctx.empresaId,receipt.kind,receipt.sourceId);
  const state=data(await db.doc(returnPathV970(ctx.empresaId)+'Origens/'+source.originKey).get())||{revision:0,returned:{}};
  const financial=await readReturnFinanceV976(db,ctx.empresaId,source,state,ref=>ref.get(),now);
  extra={state:{revision:state.revision,returned:state.returned,...(state.servicesReturnedV992?{servicesReturnedV992:state.servicesReturnedV992}:{})},financial:financial.view};
 }catch{extra={refreshRequired:true};}
 const latest=await financeOwnerContext(db,identity,undefined,false,now);if(latest.empresaId!==ctx.empresaId)throw new PlatformError(403,'A empresa mudou.');return {companyId:ctx.empresaId,receipt,...extra};
}
export async function confirmReturnV970(db,identity,input,now=Date.now()){
 const keys=['action','companyId','id','kind','sourceId','signature','revision','date','reason','stock','refundServices','lines','acknowledged','pickupCents','calculator','all','financialSignature','refundProcessingV992','processingSignature','destinationV993'];
 if(input?.destinationV993!==undefined&&(input.destinationV993!==true||input.calculator!==true))throw new PlatformError(400,'Confira o destino da devolução.');
 if(input?.refundProcessingV992!==undefined&&typeof input.refundProcessingV992!=='boolean'||input?.processingSignature!==undefined&&!/^[a-f0-9]{64}$/.test(input.processingSignature))throw new PlatformError(400,'Confira a opção de devolução dos serviços.');
 if(!input||input.financialSignature!==undefined&&!/^[a-f0-9]{64}$/.test(input.financialSignature)||input.calculator!==undefined&&input.calculator!==true||input.all!==undefined&&(input.all!==true||input.calculator!==true)||Object.keys(input).some(key=>!keys.includes(key))||!uuid(input.id)||!valid(input.sourceId)||!['order','load'].includes(input.kind)||!/^[a-f0-9]{64}$/.test(input.signature||'')||!Number.isSafeInteger(input.revision)||input.revision<0||input.acknowledged!==true||input.refundServices!==false||!Number.isSafeInteger(input.pickupCents)||input.pickupCents<0||input.pickupCents>100000000000||!crmDate(input.date)||input.date>crmToday(now))throw new PlatformError(400,'Confira a devolução, data e confirmação.');
 const ctx=await financeOwnerContext(db,identity,undefined,true,now);if(input.companyId!==ctx.empresaId)throw new PlatformError(403,'A empresa da tela mudou.');
 const signature=hash(input);
 return db.runTransaction(async tx=>{
  const latest=await financeOwnerContext(db,identity,ref=>tx.get(ref),true,now);if(latest.empresaId!==ctx.empresaId)throw new PlatformError(403,'A empresa mudou.');
  const receiptRef=db.doc(returnPathV970(ctx.empresaId)+'/'+input.id),old=data(await tx.get(receiptRef));
  if(old){
   if(old.requestSignature!==signature)throw new PlatformError(409,'Esta confirmação já foi usada com outros dados. Consulte o comprovante.');
   let extra={};
   try{
    const source=await readSource(db,ctx.empresaId,input.kind,input.sourceId,ref=>tx.get(ref));
    const state=data(await tx.get(db.doc(returnPathV970(ctx.empresaId)+'Origens/'+source.originKey)))||{revision:0,returned:{}};
    const financial=await readReturnFinanceV976(db,ctx.empresaId,source,state,ref=>tx.get(ref),now);
    extra={state:{revision:state.revision,returned:state.returned,...(state.servicesReturnedV992?{servicesReturnedV992:state.servicesReturnedV992}:{})},financial:financial.view};
   }catch{extra={refreshRequired:true};}
   return {companyId:ctx.empresaId,receipt:old,repeated:true,...extra};
  }
  const source=await readSource(db,ctx.empresaId,input.kind,input.sourceId,ref=>tx.get(ref));
  const stateRef=db.doc(returnPathV970(ctx.empresaId)+'Origens/'+source.originKey),state=data(await tx.get(stateRef))||{revision:0,returned:{}};
  if(input.refundProcessingV992&&input.processingSignature!==source.processingSignature)throw new PlatformError(409,'Os serviços originais mudaram. Reabra a entrega antes de devolver serviços.');
  if(source.signature!==input.signature||state.signature&&state.signature!==source.signature||state.revision!==input.revision)throw new PlatformError(409,'A entrega ou as devoluções mudaram. Consulte novamente antes de confirmar.');
  if(input.date<source.date)throw new PlatformError(400,'A devolução não pode ser anterior à entrega.');
  const financial=await readReturnFinanceV976(db,ctx.empresaId,source,state,ref=>tx.get(ref),now);
  if(input.financialSignature&&input.financialSignature!==financial.view.signature)throw new PlatformError(409,'Os recebimentos mudaram. Consulte a entrega novamente antes de devolver.');
  source.financial=financial.view;
  let projection;try{projection=materialReturnV970(source,state,input);}catch(error){throw new PlatformError(400,error.message);}
  const catalogReads=new Map();
  const stockLines=projection.lines.flatMap(line=>line.physicalRows?line.physicalRows.map(physical=>({...line,physical})):[line]);
  if(stockLines.length>(input.all?200:50))throw new PlatformError(400,'Registre no máximo 50 medidas por devolução.');
  const stocks=await Promise.all([...stockLines.entries()].filter(([,line])=>line.condition==='available').map(async([index,line])=>{
   const target=input.destinationV993?input.stock:input.calculator?(source.stockOrigins[line.key]||line.stock||input.stock):projection.stock;
   if(!input.destinationV993&&input.calculator&&!input.all&&source.stockOrigins[line.key]&&input.stock!==target)throw new PlatformError(409,'O material deve voltar ao estoque de origem. Consulte a entrega novamente.');
   const stockId='devolucao-'+input.id+'-'+index,movementId='devolucao-mov-'+input.id+'-'+index;
   const stockRef=db.doc('empresas/'+ctx.empresaId+'/dados/sm2_'+target+'/registros/'+stockId),movementRef=db.doc('empresas/'+ctx.empresaId+'/dados/sm2_movimentos/registros/'+movementId);
   const catalogId=line.physical.madeiraId;
   if(!catalogReads.has(catalogId))catalogReads.set(catalogId,tx.get(db.doc('empresas/'+ctx.empresaId+'/dados/sm2_madeiras/registros/'+catalogId)));
   const [stock,movement,catalogSnap]=await Promise.all([tx.get(stockRef),tx.get(movementRef),catalogReads.get(catalogId)]);if(stock.exists||movement.exists)throw new PlatformError(409,'Entrada da devolução já existente. Consulte o comprovante.');
   const catalog=data(catalogSnap);
   if(!catalog||catalog.excluido||line.physical.tipoMedida==='unidade'&&catalog.qualidade!==line.physical.qualidade||(catalog.tipoCadastro||'m3')!==(line.physical.tipoMedida||line.physical.tipoCadastro||'m3'))throw new PlatformError(409,'O produto mudou no cadastro. Selecione Em avaliação para conferir antes de disponibilizar.');
   const physicalRow={...line.physical,...(source.processing?.[line.key]?.aplainado?{acabamentoV992:'aplainado',endireitadoV992:source.processing[line.key].endireitado}:{}),preco:0,valor:0,valorMaterial:0,valorServicos:0,endireitamento:false,aplainamento:false,encaixe:false,friso:false,compensarPerda:false,returnReceiptV970:input.id,atualizadoEm:now};
   return {stockRef,movementRef,stock:{...physicalRow,id:stockId,destino:target,fornecedorOrigem:source.customer.name},movement:{...physicalRow,id:movementId,tipoCadastro:line.physical.tipoMedida||'m3',tipo:'entrada',origem:target==='estoque2'?'Estoque 2':'Estoque 1',origemMovimentacao:'Devolução de cliente',data:new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'short',timeStyle:'medium'}).format(new Date(now)),costRecordedAtV728:now}};
  }));
  const receipt={id:input.id,companyId:ctx.empresaId,originKey:source.originKey,kind:source.kind,sourceId:source.id,sourceSignature:source.signature,requestSignature:signature,date:input.date,customer:source.customer,lines:projection.lines.map(({physical,physicalRows,...line})=>line),creditCents:projection.creditCents,materialCents:projection.materialCents,...(projection.servicesCents?{servicesCents:projection.servicesCents,returnCents:projection.returnCents,refundProcessingV992:true}:{}),debtReductionCents:projection.debtReductionCents,paymentSnapshot:projection.financial,financialPolicy:976,reason:projection.reason,...(input.destinationV993?{destinationV993:true}:{}),refundServices:projection.refundServices,stock:projection.stock,pickupCents:input.pickupCents,status:'confirmed',creditStatus:projection.creditCents?'reserved':'none',...(input.all?{fullReturn:true}:{}),createdAt:now,updatedAt:now,createdBy:identity.uid};
  const nextFinancial=writeReturnFinanceV976(tx,db,ctx.empresaId,source,financial,input,projection,identity,now);
  for(const row of stocks){tx.create(row.stockRef,row.stock);tx.create(row.movementRef,row.movement);}
  tx.create(receiptRef,receipt);tx.set(stateRef,{companyId:ctx.empresaId,signature:source.signature,revision:state.revision+1,returned:projection.returned,...(Object.keys(projection.servicesReturnedV992||{}).length?{servicesReturnedV992:projection.servicesReturnedV992}:{}),updatedAt:now});
  return {companyId:ctx.empresaId,receipt,state:{revision:state.revision+1,returned:projection.returned,...(projection.servicesReturnedV992?{servicesReturnedV992:projection.servicesReturnedV992}:{})},financial:nextFinancial,repeated:false};
 });
}
// Read-only annotation of the original delivery; commercial values and signature stay intact.
export async function readReturnDocumentSummaryV991(db,identity,input,now=Date.now()){
 return db.runTransaction(async tx=>{
  const ctx=await financeOwnerContext(db,identity,ref=>tx.get(ref),false,now);if(input.companyId!==ctx.empresaId)throw new PlatformError(403,'A empresa mudou.');
  const source=await readSource(db,ctx.empresaId,input.kind,input.sourceId,ref=>tx.get(ref));
  const state=data(await tx.get(db.doc(returnPathV970(ctx.empresaId)+'Origens/'+source.originKey)))||{returned:{}};
  if(state.signature&&state.signature!==source.signature)throw new PlatformError(409,'O documento mudou após uma devolução. Confira o histórico antes de usar as quantidades.');
  const number=value=>Number(value).toLocaleString('pt-BR',{maximumFractionDigits:6});
  const lines=source.lines.map(line=>{
   const units=state.returned[line.key]||0;
   if(!Number.isSafeInteger(units)||units<0||units>line.soldUnits)throw new PlatformError(409,'As quantidades devolvidas precisam de conferência.');
   const p=line.physical,closed=p.vendaFechadaM3||p.lastroM3V825,measures=closed?[p.espessura?number(p.espessura)+' cm esp.':'',p.largura?number(p.largura)+' cm larg.':'largura mista',p.comprimento?number(p.comprimento)+' m':'','Volume fechado'].filter(Boolean).join(' · '):'';
   return {key:line.key,description:line.description,measures,unit:line.unit,sold:line.soldUnits/line.scale,returned:units/line.scale,remaining:(line.soldUnits-units)/line.scale};
  });
  return {companyId:ctx.empresaId,kind:source.kind,sourceId:source.id,status:lines.some(l=>l.returned>0)?lines.every(l=>l.remaining===0)?'total':'partial':'none',lines};
 });
}

export async function returnOriginalProcessingV995(db,company,receipt,read){
 if(receipt.lines.every(line=>typeof line.endireitadoV992==='boolean'))return {};
 try{const source=await readSource(db,company,receipt.kind,receipt.sourceId,read);return source.signature===receipt.sourceSignature?source.processing:{};}catch{return {};}
}
