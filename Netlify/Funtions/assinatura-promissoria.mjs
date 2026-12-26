import {businessRateIdentity,businessRateLimit} from './lib/business-rate-limit.mjs';
import {publicRateLimit,publicRateEnabled,boundedPublicText} from './lib/public-rate-limit.mjs';
import {readPromissoriaPaymentOptions,confirmPromissoriaPayment,linkExistingPromissoriaPayment,saleReceiptPathV807} from './lib/sale-receipts.mjs';
import {orderReceiptAction,readOrderReceipt} from './lib/order-receipts.mjs';
import {orderBindingPathV767,orderBundlePathV767} from './lib/order-document.mjs';
import {promissoriaDelivery} from './lib/promissoria-delivery.mjs';
import {calcularParcelasPromissoria} from '../../public/promissoria-parcelas.mjs';
import {orderCommercialV767,orderPromissoriaItems,orderCustomerIdentifiedV768,orderCustomerLabelV768,orderCustomerNameV767} from '../../public/order-document.mjs';
import {createHash,createHmac} from 'node:crypto';
import {authenticate,failure,json,PlatformError,serverDb} from './lib/platform-auth.mjs';
import {financeOwnerContext} from './lib/finance-access.mjs';
import {FINANCE_PREVIEW} from './lib/finance-context.mjs';
import {validateSignatureImage} from './assinatura-imagem.mjs';

const collection='promissoriasAssinaturaPrevia';
const validToken=/^[A-Za-z0-9_-]{43}$/;
const day=24*60*60*1000;
const linkDays=30;

function invitationToken(empresaId,{loadId,orderId}){
  const secret=process.env.DELIVERY_SIGNATURE_SECRET;
  if(!secret||secret.length<32)throw new PlatformError(503,'O servidor da prévia ainda precisa da configuração de assinatura.');
  const source=orderId?[collection,empresaId,'pedido',orderId]:[collection,empresaId,loadId];
  return createHmac('sha256',secret).update(JSON.stringify(source)).digest('base64url');
}

function invitationRef(db,token){
  return db.doc(collection+'/'+createHash('sha256').update(token).digest('hex'));
}

function validDate(value){
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
  const date=new Date(value+'T00:00:00Z');
  return Number.isFinite(+date)&&date.toISOString().slice(0,10)===value;
}

function invitationExpiry(document,minimum){
  const dueDates=document.parcelas?.length?document.parcelas.map(row=>row.vencimento):[document.vencimento];
  const lastDue=dueDates.filter(validDate).sort().at(-1);
  // Include the full last due date and the following 30 calendar days in Brazil.
  return lastDue?Math.max(minimum,Date.parse(lastDue+'T00:00:00-03:00')+(linkDays+1)*day):minimum;
}

function documentFrom(input){
  const {numeroPedido,vencimento,local,snapshot}=input;
  const invalid=()=>{throw new PlatformError(400,'Confira os dados e o vencimento da promissória.');};
  if(typeof numeroPedido!=='string'||!/^\d{5}$/.test(numeroPedido)||!validDate(vencimento)||typeof local!=='string'||!local.trim()||local.length>120)invalid();
  const text=(value,max=250)=>typeof value==='string'?value.slice(0,max):'';
  const fields=(source,keys)=>Object.fromEntries(keys.map(key=>[key,text(source?.[key])]));
  const cliente=fields(snapshot?.cliente,['nome','telefone','documento','logradouro','numero','complemento','bairro','cep','cidade','uf']);
  const empresa=fields(snapshot?.empresa,['nome','cnpj','logradouro','numero','bairro','cidade','uf','telefone','email','site']);
  empresa.logoDataUrl=text(snapshot?.empresa?.logoDataUrl,400000);
  const calc=Object.fromEntries(['subtotal','desconto','frete','outras'].map(key=>[key,snapshot?.calc?.[key]]));
  const total=snapshot?.total,totalPedidos=snapshot?.totalPedidos;
  if(!cliente.nome||!empresa.nome||!Number.isSafeInteger(total)||total<=0||
    !Number.isSafeInteger(totalPedidos)||totalPedidos<0||Object.values(calc).some(value=>!Number.isFinite(value)||value<0||value>1e12)||
    total!==Math.round((calc.subtotal-calc.desconto+calc.frete+calc.outras)*100)+totalPedidos||
    !Array.isArray(snapshot?.produtos)||snapshot.produtos.length>(input.orderId?400:800))invalid();
  const produtos=input.orderId?[]:snapshot.produtos.map(product=>{
    const titulo=text(product?.titulo),volume=product?.volume,centavos=product?.centavos;
    const detailed=product?.medidas!==undefined;
    const unitText=detailed&&typeof volume==='string'&&/^(?:—|[\d.,]+\s+m[²³]?)$/.test(volume)&&volume.length<=40;
    if(!titulo||!(volume===null||Number.isFinite(volume)&&volume>=0||unitText)||!Number.isSafeInteger(centavos))invalid();
    if(detailed){
      const {madeiraCentavos,servicos}=product;
      if(typeof product.medidas!=='string'||!Array.isArray(servicos)||servicos.length>5||
        madeiraCentavos!==undefined&&(!Number.isSafeInteger(madeiraCentavos)||madeiraCentavos<0))invalid();
      return {titulo,volume,centavos,medidas:text(product.medidas,120),quantidade:text(product.quantidade,40),
        servicos:servicos.map(service=>text(service,80)).filter(Boolean),...(madeiraCentavos===undefined?{}:{madeiraCentavos})};
    }
    return {titulo,volume,centavos};
  });
  const emissao=new Date().toLocaleDateString('pt-BR',{timeZone:'America/Sao_Paulo'});
  let parcelas;
  if(input.parcelas!==undefined){
    if(!Array.isArray(input.parcelas)||input.parcelas.some(row=>!validDate(row?.vencimento)))invalid();
    let centavos;
    try{centavos=calcularParcelasPromissoria(input.parcelas.map(row=>row.percentual),total);}
    catch(error){throw new PlatformError(400,error.message);}
    parcelas=input.parcelas.map((row,index)=>({numero:index+1,percentual:Number(String(row.percentual).replace(',','.')),vencimento:row.vencimento,centavos:centavos[index]}));
  }
  return {numeroPedido,vencimento,local:local.trim(),emissao,...(parcelas?{parcelas}:{}),snapshot:{...(input.orderId?{origem:'pedido'}:{}),cliente,empresa,calc,total,totalPedidos,produtos,transporte:text(snapshot.transporte)}};
}

function parcelaSelecionada(record,numero){
  const parcelas=record.document.parcelas;
  if(!parcelas){
    if(numero!==undefined)throw new PlatformError(404,'Parcela não encontrada.');
    return null;
  }
  const index=numero??1;
  if(!Number.isInteger(index)||index<1||index>parcelas.length)throw new PlatformError(404,'Parcela não encontrada.');
  return parcelas[index-1];
}

function recordView(record,parcela=null,assinatura=record){
  return {document:record.document,parcela,...(record.noteCreditsV1011?{issuedCreditCentsV1011:record.noteCreditsV1011[String(parcela?.numero??0)]||0}:{}),signature:assinatura?.signature??null,signedAt:assinatura?.signedAt??null,expiresAt:record.expiresAt};
}

async function readParcela(db,ref,record,numero,read){
  const parcela=parcelaSelecionada(record,numero);
  if(!parcela)return recordView(record);
  const signed=await read(db.doc(ref.path+'/parcelas/'+parcela.numero));
  return recordView(record,parcela,signed.data());
}

async function readOrderPricing(db,tx,empresaId,orderId,document){
  const order=(await tx.get(db.doc(`empresas/${empresaId}/dados/sm2_orcamentos_guardados/registros/${orderId}`))).data();
  if(!order||order.excluido||!['confirmado','entregue'].includes(order.status))throw new PlatformError(404,'Pedido confirmado ou entregue não encontrado.');
  const name=orderCustomerLabelV768(order);
  let pricing;
  try{pricing=orderCommercialV767({...order,status:'confirmado'},true);}
  catch(error){throw new PlatformError(409,error.message);}
  const {snapshot}=document;
  if(!orderCustomerIdentifiedV768(name)||orderCustomerNameV767(name)!==orderCustomerNameV767(snapshot.cliente.nome)||
    snapshot.total!==pricing.totalCents||snapshot.totalPedidos!==0||snapshot.calc.frete!==0||snapshot.calc.outras!==(pricing.surchargeCents||0)/100||
    Math.round(snapshot.calc.subtotal*100)!==pricing.subtotalCents||Math.round(snapshot.calc.desconto*100)!==pricing.discountCents)
    throw new PlatformError(409,'Os dados do pedido mudaram. Abra o pedido novamente antes de gerar a promissória.');
  return {order,pricing};
}

function matchesOriginalOrderGroups(produtos,order,pricing){
  const grupos=new Map();
  order.itens.forEach((line,index)=>{
    const tipo=line.tipoMedida||line.tipoCadastro||'m3';
    const titulo=[line.madeira||line.especie,line.produto||line.tipoLinear,line.tipoBitolaV829,line.qualidade].filter(Boolean).join(' · ')||'Madeira';
    const key=JSON.stringify([tipo,titulo]);
    if(!grupos.has(key))grupos.set(key,{titulo:titulo.slice(0,250),volume:['m3','granel'].includes(tipo)?0:null,centavos:0});
    const grupo=grupos.get(key);
    if(grupo.volume!==null)grupo.volume+=Number(line.volume||0);
    grupo.centavos+=pricing.lines[index].grossCents;
  });
  return grupos.size===produtos.length&&[...grupos.values()].every((grupo,i)=>['titulo','volume','centavos'].every(key=>grupo[key]===produtos[i][key]));
}

async function loadDocumentOrders(db,empresaId,loadId,read){
  const bundle=(await read(db.doc(orderBundlePathV767(empresaId,loadId)))).data();
  return {orders:bundle?.orders||[],updatedAt:bundle?.updatedAt||0};
}

const orderLoadRows=(db,empresaId,orderId)=>db.collection(`empresas/${empresaId}/dados/sm2_carregamentos/registros`)
  .where('producaoPendenteV388.pedidoId','==',orderId).limit(401);
const issuedLoadRow=row=>!row.excluido&&!row.cargaArquivadaInconsistenteEm&&
  !['montagem','cancelado','cancelled','excluido','incompleto'].includes(row.cargaStatus);

async function linkedIssuedNotes(db,empresaId,orderId,read){
  const [orderSnap,bindingSnap,physical]=await Promise.all([
    read(db.doc(`empresas/${empresaId}/dados/sm2_orcamentos_guardados/registros/${orderId}`)),
    read(db.doc(orderBindingPathV767(empresaId,orderId))),
    read(orderLoadRows(db,empresaId,orderId))
  ]);
  const order=orderSnap.data();
  if(!order||order.excluido)return [];
  if(physical.docs.length>400)throw new PlatformError(409,'Há muitos carregamentos vinculados. Abra a promissória pelos Carregamentos.');
  const rows=physical.docs.map(doc=>doc.data()).filter(issuedLoadRow);
  const binding=bindingSnap.data();
  const ids=[...new Set([binding?.loadId,...rows.map(row=>row.grupoCargaId)].filter(id=>typeof id==='string'&&/^[-\w]{1,180}$/.test(id)))];
  if(ids.length>40)throw new PlatformError(409,'Há muitos carregamentos vinculados. Abra a promissória pelos Carregamentos.');
  const notes=await Promise.all(ids.map(async loadId=>{
    const record=(await read(invitationRef(db,invitationToken(empresaId,{loadId})))).data();
    if(record?.loadId!==loadId||record.empresaId!==empresaId)return null;
    const explicit=record.orders?.some(row=>row.orderId===orderId)||record.physicalOrderIds?.includes(orderId);
    let legacyAttached=false;
    if(!explicit&&!record.orders&&record.document.snapshot.totalPedidos>0&&binding?.loadId===loadId){
      const bundle=await loadDocumentOrders(db,empresaId,loadId,read);
      legacyAttached=bundle.updatedAt<=record.createdAt&&bundle.orders.some(row=>row.orderId===orderId);
    }
    const sameCustomer=orderCustomerNameV767(orderCustomerLabelV768(order))===orderCustomerNameV767(record.document.snapshot.cliente.nome);
    const legacyPhysical=!record.physicalOrderIds&&sameCustomer&&rows.some(row=>{
      const closedAt=Number(row.cargaFechadaEm||row.cargaBaixadaEm);
      return row.grupoCargaId===loadId&&closedAt>0&&closedAt<=record.createdAt&&Number(row.criadoEm||0)<=record.createdAt;
    });
    return explicit||legacyAttached||legacyPhysical?{loadId,numeroPedido:record.document.numeroPedido,emissao:record.document.emissao}:null;
  }));
  return notes.filter(Boolean);
}

async function loadPhysicalOrderIds(db,empresaId,loadId,read){
  const rows=await read(db.collection(`empresas/${empresaId}/dados/sm2_carregamentos/registros`).where('grupoCargaId','==',loadId).limit(401));
  if(rows.docs.length>400)return null;
  return [...new Set(rows.docs.map(doc=>doc.data()).filter(issuedLoadRow)
    .map(row=>row.producaoPendenteV388?.pedidoId).filter(id=>typeof id==='string'&&/^[-\w]{1,180}$/.test(id)))];
}

async function settledOrderCredit(db,empresaId,orders,read){
  const receipts=await Promise.all(orders.map(row=>readOrderReceipt(db,empresaId,row.orderId,read)));
  const paid=receipts.filter((receipt,index)=>receipt&&(receipt.amountCents>0||receipt.returnedCents>0||receipt.appliedIncomingCents>0)&&receipt.totalCents===orders[index].totalCents);
  return {amountCents:paid.reduce((sum,row)=>sum+row.amountCents,0),appliedIncomingCents:paid.reduce((sum,row)=>sum+(row.appliedIncomingCents||0),0),returnReductionCents:paid.reduce((sum,row)=>sum+Math.min(row.returnedCents||0,Math.max(0,row.totalCents-row.amountCents-(row.appliedIncomingCents||0))),0),totalCents:orders.reduce((sum,row)=>sum+row.totalCents,0),date:paid.reduce((last,row)=>row.date>last?row.date:last,'')};
}

async function notePaymentOptions(db,record,parcela,read=ref=>ref.get()){
  const {empresaId,orderId,loadId,document}=record;
  const amountCents=parcela?.centavos??document.snapshot.total;
  const numero=parcela?.numero??0;
  if(orderId){
    const receipt=await readOrderReceipt(db,empresaId,orderId,read,document.parcelas,numero);
    const selected=receipt?.installment??receipt;
    const matches=!receipt||receipt.totalCents===document.snapshot.total;
    const remainingCents=matches?(selected?.balanceCents??Math.max(0,amountCents-(selected?.amountCents??0))):0;
    const paid=matches&&selected?.amountCents===amountCents;
    return {payment:paid?{date:selected.date,amountCents}:null,remainingCents,...((selected?.creditAppliedCents||selected?.appliedIncomingCents)?{orderCreditCents:selected.creditAppliedCents||selected.appliedIncomingCents}:{}),...(selected?.returnedCents?{returnReductionCents:selected.returnedCents}:{})};
  }
  let orders=record.orders;
  if(!orders&&document.snapshot.totalPedidos){
    const bundle=await loadDocumentOrders(db,empresaId,loadId,read);
    if(bundle.updatedAt<=record.createdAt)orders=bundle.orders;
  }
  const {amountCents:paidOrders,returnReductionCents=0,appliedIncomingCents=0,totalCents,date}=await settledOrderCredit(db,empresaId,orders||[],read);
  let credit=totalCents===document.snapshot.totalPedidos?paidOrders+appliedIncomingCents+returnReductionCents:0;
  const options=await readPromissoriaPaymentOptions(db,empresaId,loadId,numero,amountCents,read);
  if(!credit)return options;
  for(const installment of document.parcelas||[{numero:0,centavos:amountCents}]){
    const prior=installment.numero===numero?options.payment:(await readPromissoriaPaymentOptions(db,empresaId,loadId,installment.numero,installment.centavos,read)).payment;
    const received=prior&&!prior.voided?prior.amountCents:0;
    const fromOrders=Math.min(credit,Math.max(0,installment.centavos-received));
    if(installment.numero===numero){
      const remainingCents=installment.centavos-received-fromOrders;
      if(remainingCents<=0)return {payment:returnReductionCents||appliedIncomingCents?null:{date:prior?.date>date?prior.date:date,amountCents},orderCreditCents:fromOrders,remainingCents:0,matchingPayments:[],...(returnReductionCents?{settledByReturn:true}:{})};
      const remaining=await readPromissoriaPaymentOptions(db,empresaId,loadId,numero,remainingCents,read);
      return {...remaining,orderCreditCents:fromOrders,remainingCents:Math.min(remainingCents,remaining.remainingCents??remainingCents)};
    }
    credit-=fromOrders;
  }
  return options;
}

async function noteIssuedCreditsV1011(db,record,read){
  const current=record.orderId?await readOrderReceipt(db,record.empresaId,record.orderId,read):null;
  if(current&&current.totalCents!==record.document.snapshot.total)throw new PlatformError(409,'O valor original mudou. Confira o pedido antes de emitir a promissória.');
  const result={};for(const part of record.document.parcelas||[null]){
    const options=await notePaymentOptions(db,record,part,read),amount=part?.centavos??record.document.snapshot.total;
    const credit=options.orderCreditCents||0;if(!Number.isSafeInteger(credit)||credit<0||credit>amount)throw new PlatformError(409,'Confira o crédito da promissória.');
    result[String(part?.numero??0)]=credit;
  }return result;
}

function paymentLinkView(record,parcela,options,links=record.paymentLinks){
  const chargeAmountCents=options.payment?0:(options.remainingCents??parcela?.centavos??record.document.snapshot.total);
  const saved=links?.[String(parcela?.numero??0)];
  return {chargeAmountCents,paymentLinkConfigured:!!saved,paymentLink:chargeAmountCents>0&&saved?.amountCents===chargeAmountCents?saved:null};
}

function paymentLinkUrl(value){
  if(typeof value==='string'&&value.length<=2048){
    try{
      const url=new URL(value.trim());
      if(url.protocol==='https:'&&!url.username&&!url.password&&url.hostname.includes('.'))return url.href;
    }catch{}
  }
  throw new PlatformError(400,'Cole um link de cobrança que comece com https://.');
}

export default async function handler(req){
  if(!FINANCE_PREVIEW)return json(404,{error:'Recurso disponível na prévia.'});
  if(req.method!=='POST')return json(405,{error:'Método não permitido.'});
  try{
    await publicRateLimit(req,'ingress',serverDb,{action:'assinatura-promissoria'});
    const raw=await boundedPublicText(req,650000);
    if(raw.length>650000)throw new PlatformError(413,'Arquivo grande demais para enviar.');
    let input;
    try{input=JSON.parse(raw);}catch{throw new PlatformError(400,'Pedido inválido.');}
    if(!input||typeof input!=='object')throw new PlatformError(400,'Pedido inválido.');
    const now=Date.now();
    if(input.action==='resolve-order-promissoria'){
      if(typeof input.orderId!=='string'||!/^[-\w]{1,180}$/.test(input.orderId))throw new PlatformError(400,'Pedido inválido.');
      const identity=await businessRateIdentity(await authenticate(req,false,{requireMembership:false}),'assinatura-promissoria',req,input),{db}=identity;
      const result=await db.runTransaction(async tx=>{
        const read=ref=>tx.get(ref);
        const {empresaId}=await financeOwnerContext(db,identity,read,false,now);
        const direct=await read(invitationRef(db,invitationToken(empresaId,{orderId:input.orderId})));
        return {empresaId,notes:direct.exists?[]:await linkedIssuedNotes(db,empresaId,input.orderId,read)};
      });
      return json(200,result);
    }
    if(['order-payment-read','order-paid'].includes(input.action)){
      if(typeof input.orderId!=='string'||!/^[-\w]{1,180}$/.test(input.orderId))throw new PlatformError(400,'Pedido inválido.');
      const identity=await businessRateIdentity(await authenticate(req,false,{requireMembership:false}),'assinatura-promissoria',req,input);
      const db=identity.db;
      return json(200,await orderReceiptAction(db,identity,input,now,async(tx,empresaId,orderId)=>{
        const saved=await tx.get(invitationRef(db,invitationToken(empresaId,{orderId})));
        return saved.data()?.document??null;
      }));
    }
    if(['owner-read','create','confirm-payment','link-payment','save-payment-link'].includes(input.action)){
      const orderId=input.orderId,loadId=input.loadId,id=orderId??loadId;
      if((orderId!==undefined)===(loadId!==undefined)||typeof id!=='string'||!/^[-\w]{1,180}$/.test(id))throw new PlatformError(400,'Pedido ou carregamento inválido.');
      const identity=await businessRateIdentity(await authenticate(req,false,{requireMembership:false}),'assinatura-promissoria',req,input);
      const {db}=identity;
      if(input.action==='confirm-payment'||input.action==='link-payment'){
        if(input.action==='confirm-payment'&&input.acknowledged!==true)throw new PlatformError(400,'Confirme que o valor foi recebido e ainda não foi lançado no caixa.');
        const {empresaId}=await financeOwnerContext(db,identity,undefined,true,now);
        if(orderId)throw new PlatformError(409,'O recebimento pelo caixa está disponível na promissória do carregamento.');
        const saved=await invitationRef(db,invitationToken(empresaId,{loadId})).get();
        if(!saved.exists)throw new PlatformError(404,'Promissória não encontrada.');
        const record=saved.data();
        if(record.document.parcelas&&input.parcela===undefined)throw new PlatformError(400,'Selecione a parcela recebida.');
        const parcela=parcelaSelecionada(record,input.parcela);
        const view=await notePaymentOptions(db,record,parcela);
        if(view.payment&&!view.payment.voided)return json(200,{empresaId,...view,...paymentLinkView(record,parcela,view)});
        const details={empresaId,loadId:input.loadId,numero:parcela?.numero??0,amountCents:view.remainingCents??parcela?.centavos??record.document.snapshot.total};
        if(input.amountCents!==undefined&&input.amountCents!==details.amountCents)throw new PlatformError(409,'O saldo mudou. Consulte a promissória antes de confirmar.');
        const payment=input.action==='link-payment'
          ?await linkExistingPromissoriaPayment(db,identity,{...details,paymentId:input.paymentId},now)
          :await confirmPromissoriaPayment(db,identity,{
            ...details,date:input.date,dueDate:record.document.parcelas?.reduce((last,row)=>row.vencimento>last?row.vencimento:last,record.document.vencimento)??record.document.vencimento
          },now);
        const options=await notePaymentOptions(db,record,parcela);
        return json(200,{empresaId,payment,...options,...paymentLinkView(record,parcela,options)});
      }
      const result=await db.runTransaction(async tx=>{
        const editingLink=input.action==='save-payment-link';
        const {empresaId,canWrite}=await financeOwnerContext(db,identity,ref=>tx.get(ref),editingLink||input.action==='create',now);
        const token=invitationToken(empresaId,{loadId,orderId}),ref=invitationRef(db,token);
        const saved=await tx.get(ref);
        if(saved.exists){
          const record=saved.data();
          const updates={};
          const snapshot=record.document.snapshot;
          // Preserve the version agreed to by the signer, including partially signed plans.
          if(orderId&&canWrite&&!record.signedAt&&snapshot.produtos.every(row=>row.madeiraCentavos===undefined)&&
            (!record.document.parcelas||(await tx.get(db.collection(ref.path+'/parcelas').limit(1))).empty)){
            try{
              const {order,pricing}=await readOrderPricing(db,tx,empresaId,orderId,record.document);
              if(matchesOriginalOrderGroups(snapshot.produtos,order,pricing)){
                snapshot.produtos=orderPromissoriaItems(order,pricing);
                updates.document=record.document;
                updates.orderItemsDetailedAt=now;
              }
            }catch(error){if(!(error instanceof PlatformError)||![404,409].includes(error.status))throw error;}
          }
          const view=await readParcela(db,ref,record,input.parcela,child=>tx.get(child));
          const paymentOptions=await notePaymentOptions(db,record,view.parcela,child=>tx.get(child));
          if(orderId&&canWrite&&!record.noteCreditsV1011&&!record.signedAt&&(!record.document.parcelas||(await tx.get(db.collection(ref.path+'/parcelas').limit(1))).empty)){
            record.noteCreditsV1011=await noteIssuedCreditsV1011(db,record,child=>tx.get(child));updates.noteCreditsV1011=record.noteCreditsV1011;
            view.issuedCreditCentsV1011=record.noteCreditsV1011[String(view.parcela?.numero??0)]||0;
          }
          if(editingLink){
            if(record.document.parcelas&&input.parcela===undefined)throw new PlatformError(400,'Selecione a parcela da cobrança.');
            const key=String(view.parcela?.numero??0);
            const links={...record.paymentLinks};
            if(input.paymentUrl===null)delete links[key];
            else{
              const {chargeAmountCents}=paymentLinkView(record,view.parcela,paymentOptions);
              if(chargeAmountCents<=0||input.amountCents!==chargeAmountCents)throw new PlatformError(409,'O saldo da cobrança mudou. Atualize a promissória e confira o valor.');
              links[key]={url:paymentLinkUrl(input.paymentUrl),amountCents:chargeAmountCents};
            }
            updates.paymentLinks=links;
          }
          record.expiresAt=invitationExpiry(record.document,record.expiresAt);
          if(input.action==='create'&&record.expiresAt<=now){
            record.expiresAt=invitationExpiry(record.document,now+linkDays*day);
            updates.expiresAt=record.expiresAt;
          }
          if(Object.keys(updates).length)tx.update(ref,updates);
          return {...view,expiresAt:record.expiresAt,token,empresaId,...paymentOptions,...paymentLinkView(record,view.parcela,paymentOptions,updates.paymentLinks)};
        }
        if(editingLink)throw new PlatformError(404,'Gere o link da promissória antes de informar a cobrança.');
        if(input.action==='owner-read'){
          const read=child=>tx.get(child);
          if(orderId)return {document:null,empresaId,orderReceipt:await readOrderReceipt(db,empresaId,orderId,read)};
          const {orders}=await loadDocumentOrders(db,empresaId,loadId,read);
          return {document:null,empresaId,orderCredit:await settledOrderCredit(db,empresaId,orders,read)};
        }
        const document=documentFrom(input);
        if(orderId){
          if((await linkedIssuedNotes(db,empresaId,orderId,child=>tx.get(child))).length)
            throw new PlatformError(409,'Já existe uma promissória do carregamento para este pedido. Feche e abra a promissória novamente.');
          const {order,pricing}=await readOrderPricing(db,tx,empresaId,orderId,document);
          document.snapshot.produtos=orderPromissoriaItems(order,pricing);
        }
        const record={empresaId,...(orderId?{orderId}:{loadId}),document,createdAt:now,createdBy:identity.uid,expiresAt:invitationExpiry(document,now+linkDays*day)};
        if(loadId){
          const physical=await loadPhysicalOrderIds(db,empresaId,loadId,child=>tx.get(child));
          if(physical)record.physicalOrderIds=physical;
        }
        if(loadId&&document.snapshot.totalPedidos)record.orders=(await loadDocumentOrders(db,empresaId,loadId,child=>tx.get(child))).orders.map(({orderId,totalCents})=>({orderId,totalCents}));
        const parcela=parcelaSelecionada(record,input.parcela);
        const paymentOptions=await notePaymentOptions(db,record,parcela,child=>tx.get(child));
        if(orderId)record.noteCreditsV1011=await noteIssuedCreditsV1011(db,record,child=>tx.get(child));
        tx.create(ref,record);
        return {...recordView(record,parcela,null),token,empresaId,...paymentOptions,...paymentLinkView(record,parcela,paymentOptions)};
      });
      return json(200,result);
    }
    if(!['view','sign','payment-status','confirm-delivery'].includes(input.action)||typeof input.token!=='string'||!validToken.test(input.token))throw new PlatformError(404,'Link inválido.');
    await publicRateLimit(req,input.action==='payment-status'?'status':['sign','confirm-delivery'].includes(input.action)?'mutation':'promissoria',serverDb);
    const db=serverDb(),ref=invitationRef(db,input.token);
    const read=saved=>{
      if(!saved.exists)throw new PlatformError(404,'Link inválido ou expirado. Peça à empresa para renovar o link.');
      const record=saved.data(),expiresAt=invitationExpiry(record.document,record.expiresAt);
      if(expiresAt<=now)throw new PlatformError(404,'Link inválido ou expirado. Peça à empresa para renovar o link.');
      return {...record,expiresAt};
    };
    if(publicRateEnabled()&&['sign','confirm-delivery'].includes(input.action)){read(await ref.get());await publicRateLimit(req,input.action,()=>db,{token:input.token,action:input.action});}
    if(input.action==='confirm-delivery'){
      if(input.accepted!==true)throw new PlatformError(400,'Confirme o recebimento da madeira e o uso da sua assinatura no comprovante.');
      const delivery=await db.runTransaction(async tx=>{
        const record=read(await tx.get(ref)),readRef=child=>tx.get(child);
        const view=await readParcela(db,ref,record,input.parcela,readRef);
        return promissoriaDelivery(db,record,view,readRef,{tx,now});
      });
      if(!delivery?.confirmedAt)throw new PlatformError(409,'A confirmação pelo mesmo link não está disponível para este pedido.');
      return json(200,{delivery});
    }
    if(input.action!=='sign'){
      const record=read(await ref.get());
      const parcela=parcelaSelecionada(record,input.parcela);
      const options=await notePaymentOptions(db,record,parcela);
      const {payment:receipt,orderCreditCents=0}=options;
      const payment=receipt&&!receipt.voided?{date:receipt.date}:null;
      const {paymentLink}=paymentLinkView(record,parcela,options);
      const view=await readParcela(db,ref,record,input.parcela,child=>child.get());
      const delivery=await promissoriaDelivery(db,record,view);
      if(input.action==='payment-status')return json(200,{payment,orderCreditCents,paymentLink,delivery});
      return json(200,{...view,payment,orderCreditCents,paymentLink,delivery});
    }
    if(input.accepted!==true)throw new PlatformError(400,'Confirme que você leu e concorda com o documento.');
    try{validateSignatureImage(input.signature);}catch(error){throw new PlatformError(400,error.message);}
    const result=await db.runTransaction(async tx=>{
      const record=read(await tx.get(ref));
      if(record.orderItemsDetailedAt&&input.reviewedDetailedItems!==true)
        throw new PlatformError(409,'Recarregue a página e confira os itens detalhados antes de assinar.');
      const parcela=parcelaSelecionada(record,input.parcela);
      const child=parcela?db.doc(ref.path+'/parcelas/'+parcela.numero):null;
      const existing=child?(await tx.get(child)).data():(record.signedAt?record:null);
      const signed=existing||{signature:input.signature,signedAt:now};
      const view=recordView(record,parcela,signed);
      let delivery;
      if(input.acceptedDelivery===true){
        if(existing&&existing.signature!==input.signature)
          throw new PlatformError(409,'A promissória já foi assinada. Recarregue a página para confirmar a entrega.');
        delivery=await promissoriaDelivery(db,record,view,childRef=>tx.get(childRef),{tx,now});
        if(!delivery?.confirmedAt)throw new PlatformError(409,'A entrega não está disponível para confirmação. Desmarque a entrega para assinar só a promissória.');
      }
      if(!existing){
        if(child)tx.create(child,signed);
        else tx.update(ref,signed);
      }
      return {...view,...(delivery?{delivery}:{})};
    });
    return json(200,result);
  }catch(error){return failure(error);}
}

