import {returnFinishTextV995,returnUnpaidV995,returnServicesCreditV995} from '../../../public/return-presentation.mjs';
import {returnOriginalProcessingV995} from './material-returns.mjs';
import {exchangeProofV990} from './material-exchanges.mjs';
import {createHash,randomBytes} from 'node:crypto';
import {financeOwnerContext,financeCollectionPath} from './finance-access.mjs';
import {saleReceiptPathV807} from './sale-receipts.mjs';
import {hydrateSaleReturnsV976} from './return-finance.mjs';
import {loadSaleKeys} from './load-sales.mjs';
import {saleBalanceV976} from '../../../public/sale-receipts.mjs';
import {persistentLinkRefV979} from './persistent-document.mjs';
import {PlatformError} from './platform.mjs';
export function publicReturnMeasuresV981(value){return String(value||'').replace(/(?:Retorno|Origem|Destino):\s*Estoque\s*[12]\s*(?:[·•]\s*)?/gi,'').trim();}
const money=n=>(n/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}),day=s=>s.split('-').reverse().join('/');
export function returnSettlementV980(financial){
 if(!financial)return {status:'Acerto a conferir',availableCents:null,events:[]};
 const balance=saleBalanceV976(financial),events=(financial.settlement?.creditDispositions||[]).filter(e=>!e.voidedAt).map(e=>({id:e.id,type:e.type,amountCents:e.amountCents,date:e.date,method:e.method||null}));
 return {status:balance.spentCents?(balance.creditCents?'Acerto parcial':'Acerto concluído'):balance.creditCents?'Crédito disponível':'Sem crédito disponível',availableCents:balance.creditCents,refundCents:events.filter(e=>e.type==='refund').reduce((s,e)=>s+e.amountCents,0),appliedCents:events.filter(e=>e.type==='apply').reduce((s,e)=>s+e.amountCents,0),events};
}
export async function returnProofV980(db,identity,input,now=Date.now()){
 if(!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(input.id||'')||!['settlement','proof-link'].includes(input.action))throw new PlatformError(400,'Comprovante inválido.');
 const link=input.action==='proof-link',mode=input.mode||'reuse';
 if(link&&!['reuse','update','disable'].includes(mode))throw new PlatformError(400,'Ação de link inválida.');
 return db.runTransaction(async tx=>{
  const {empresaId}=await financeOwnerContext(db,identity,r=>tx.get(r),link,now);
  if(input.companyId!==empresaId)throw new PlatformError(403,'A empresa mudou.');
  const receipt=(await tx.get(db.doc(financeCollectionPath(empresaId)+'DevolucoesV970/'+input.id))).data();
  if(!receipt||receipt.status!=='confirmed'||!['order','load'].includes(receipt.kind))throw new PlatformError(404,'Devolução confirmada não encontrada.');
  const originId=loadSaleKeys(receipt.kind==='order'?'order-sale:'+receipt.sourceId:receipt.sourceId).entryId;
  const financial=(await tx.get(db.doc(saleReceiptPathV807(empresaId)+'/'+originId))).data();
  let summary;
  if(financial){
   if(financial.status!=='active')throw new PlatformError(409,'Confira o financeiro do documento original.');
   const entry={amountCents:financial.amountCents,source:receipt.kind==='order'?{type:'order-sale',orderId:receipt.sourceId}:{type:'load-sale',loadId:receipt.sourceId}};
   const settlement=await hydrateSaleReturnsV976(db,empresaId,entry,financial,r=>tx.get(r));summary=returnSettlementV980({...financial,settlement:settlement||financial.settlement});
  }else summary=returnSettlementV980(null);
  const processing=await returnOriginalProcessingV995(db,empresaId,receipt,r=>tx.get(r));
  const appliedBefore=(financial?.settlement?.creditApplications||[]).filter(event=>!event.createdAt||event.createdAt<=receipt.createdAt).reduce((sum,event)=>sum+event.amountCents,0);
  const unpaid=returnUnpaidV995(receipt,appliedBefore),presentation={unpaid,note:unpaid?'Documento em aberto: não havia pagamento registrado na data da devolução. Não houve valor a reembolsar nem crédito gerado; a devolução foi abatida do saldo a pagar.':'',lines:receipt.lines.map(line=>({...line,...(line.acabamentoV992?{}:processing[line.key]?.aplainado?{acabamentoV992:'aplainado'}:{}),endireitadoV992:line.endireitadoV992??processing[line.key]?.endireitado??false})),servicesCreditCents:returnServicesCreditV995(receipt)};
  const exchange=await exchangeProofV990(db,empresaId,input.id,r=>tx.get(r));
  if(!link)return {companyId:empresaId,summary,exchange,presentation};
  const company=(await tx.get(db.doc('empresas/'+empresaId))).data()||{};
  const companyName=String(typeof input.companyName==='string'?input.companyName:'').trim().slice(0,150)||String(company.nome||'').trim().slice(0,150);
  const indexKey=createHash('sha256').update(JSON.stringify([empresaId,'return-proof',input.id])).digest('hex'),index=db.doc('documentosCompartilhadosPreviaIndices/'+indexKey),saved=(await tx.get(index)).data();
  const old=saved?(await tx.get(persistentLinkRefV979(db,saved.token))).data():null;
  if(saved&&(!old||old.empresaId!==empresaId))throw new PlatformError(409,'Confira o vínculo do comprovante.');
  const info=row=>({companyId:empresaId,token:saved?.token||row.token,revision:row.revision,disabled:!!row.disabled,updatedAt:row.updatedAt});
  if(saved&&mode==='reuse'){
   if(!old.disabled&&old.presentationV981!==981){const next={...old,presentationV981:981,revision:old.revision+1,document:{...old.document,nome:companyName||'',itens:old.document.itens.map(item=>({...item,medidas:publicReturnMeasuresV981(item.medidas),volume:item.volume==='Estoque disponível'?'Material aprovado':item.volume}))}};tx.set(persistentLinkRefV979(db,saved.token),next);tx.create(db.doc(persistentLinkRefV979(db,saved.token).path+'/versoes/'+next.revision),{action:'return-proof.presentation',at:now,by:identity.uid,previous:old,next});return info(next);}
   if(!old.disabled&&old.presentationV995!==995&&old.document.tipo==='devolucao'){
    const items=old.document.itens.map((item,index)=>{const finish=returnFinishTextV995(presentation.lines[index]||{});return {...item,medidas:[finish,item.medidas].filter(Boolean).join(' · ')};});
    const totals=old.document.totais.filter(row=>!(presentation.servicesCreditCents===0&&/^Serviços devolvidos/.test(row.rotulo))).map(row=>/^Serviços devolvidos/.test(row.rotulo)?{...row,rotulo:'Serviços incluídos no crédito',valor:money(presentation.servicesCreditCents)}:row);
    const next={...old,presentationV995:995,revision:old.revision+1,document:{...old.document,itens:items,totais:totals,clienteDetalhes:old.document.clienteDetalhes+(presentation.note?' · '+presentation.note:'')}};
    tx.set(persistentLinkRefV979(db,saved.token),next);tx.create(db.doc(persistentLinkRefV979(db,saved.token).path+'/versoes/'+next.revision),{action:'return-proof.wording',at:now,by:identity.uid,previous:old,next});return info(next);
   }
   return info(old);
  }
  if(mode!=='reuse'&&(!old||!Number.isSafeInteger(input.revision)||old.revision!==input.revision))throw new PlatformError(409,'O link mudou. Confira o link novamente.');
  if(old?.disabled)throw new PlatformError(409,'Este link foi desativado.');
  const originLabel=receipt.kind==='order'?'pedido':'carregamento';
  const document={tipo:'devolucao',nome:companyName,cliente:receipt.customer.name,clienteDetalhes:'Devolução: '+receipt.id+' · '+day(receipt.date)+' · '+originLabel+': '+receipt.sourceId+' · Motivo: '+receipt.reason,entrega:'',itens:presentation.lines.map(line=>({produto:line.description,quantidade:Number(line.quantity).toLocaleString('pt-BR')+' '+line.unit,medidas:[returnFinishTextV995(line),line.closed?'Volume fechado · largura conforme a venda original':'',...(line.pieces||[]).map(p=>p.quantidade+' pç · '+p.espessura+' × '+p.largura+' cm × '+p.comprimento+' m')].filter(Boolean).join(' · '),volume:({available:'Material aprovado',inspection:'Em avaliação',damaged:'Danificado'})[line.condition]||'',valor:money(line.creditCents||0)})),totais:[{rotulo:'Crédito registrado nesta devolução',valor:money(receipt.creditCents||0)},{rotulo:'Situação dos acertos do '+originLabel+' de origem',valor:summary.status},...(summary.availableCents!==null?[{rotulo:'Crédito disponível no '+originLabel,valor:money(summary.availableCents)},{rotulo:'Dinheiro devolvido neste '+originLabel,valor:money(summary.refundCents)},{rotulo:'Crédito usado em outros pedidos',valor:money(summary.appliedCents)}]:[])],totaisProdutos:[],acertos:summary.events.slice(-50).map(e=>({descricao:e.type==='refund'?'Dinheiro devolvido':'Crédito usado em outro pedido',valor:money(e.amountCents),data:day(e.date),forma:({pix:'Pix',cash:'Dinheiro',transfer:'Transferência'})[e.method]||'',referencia:e.id})),acertosNota:summary.events.length>50?'Exibindo os 50 acertos mais recentes do documento de origem.':'Acertos do documento de origem. Os valores podem abranger outras devoluções deste mesmo documento.'};
  if(exchange){
   document.tipo='troca';document.clienteDetalhes+=' · Troca confirmada · Pedido substituto: '+exchange.orderId;
   document.itens=exchange.returned.map(line=>({produto:'Devolvido: '+line.description,quantidade:Number(line.quantity).toLocaleString('pt-BR')+' '+line.unit,medidas:(line.pieces||[]).map(p=>p.quantidade+' pç · '+p.espessura+' × '+p.largura+' cm × '+p.comprimento+' m').join(' · '),volume:({available:'Material aprovado',inspection:'Em avaliação',damaged:'Danificado'})[line.condition]||'',valor:money(line.materialCents??line.creditCents??0)})).concat(exchange.items.map(item=>({produto:'Substituto: '+String(item.madeira||item.especie||item.produto||'Material'),quantidade:item.vendaFechadaM3?Number(item.volume||item.volumeFechado).toLocaleString('pt-BR')+' m³':Number(item.quantidade||0).toLocaleString('pt-BR')+(item.tipoMedida==='unidade'?' un.':' pç'),medidas:[item.espessura?item.espessura+' cm esp.':'',item.largura?item.largura+' cm larg.':item.vendaFechadaM3?'largura mista':'',item.comprimento?item.comprimento+' m':'',item.vendaFechadaM3?'Volume fechado':''].filter(Boolean).join(' · '),volume:item.tipoMedida==='linear'?Number(item.volume||0).toLocaleString('pt-BR')+' m':item.tipoMedida==='m2'?Number(item.volume||0).toLocaleString('pt-BR')+' m²':item.tipoMedida==='unidade'?'':Number(item.volume||0).toLocaleString('pt-BR')+' m³',valor:money(Math.round(Number(item.valor||0)*100))})));
   document.totais.unshift({rotulo:'Material devolvido nesta troca',valor:money(exchange.materialCents)},...(exchange.servicesCents?[{rotulo:'Serviços devolvidos nesta troca',valor:money(exchange.servicesCents)}]:[]),{rotulo:'Dívida original abatida pela devolução',valor:money(exchange.debtReductionCents)},{rotulo:'Total do pedido substituto',valor:money(exchange.replacementCents)},{rotulo:'Crédito usado nesta troca',valor:money(exchange.appliedCents)},{rotulo:'Diferença a pagar na confirmação',valor:money(exchange.differenceCents)},...(exchange.balanceCents!==null?[{rotulo:'Saldo atual do pedido substituto',valor:money(exchange.balanceCents)}]:[]));
  }
  if(!unpaid&&presentation.servicesCreditCents)document.totais.unshift({rotulo:'Serviços incluídos no crédito',valor:money(presentation.servicesCreditCents)});
  if(presentation.note)document.clienteDetalhes+=' · '+presentation.note;
  const token=saved?.token||randomBytes(32).toString('base64url'),ref=persistentLinkRefV979(db,token),next={...(old||{}),empresaId,createdBy:old?.createdBy||identity.uid,createdAt:old?.createdAt||now,updatedAt:now,revision:(old?.revision||0)+1,presentationV981:981,presentationV995:995,persistent:true,expiresAt:null,disabled:mode==='disable',document:mode==='disable'?old.document:document};
  if(old)tx.set(ref,next);else{tx.create(ref,next);tx.create(index,{empresaId,token,returnId:input.id});}
  tx.create(db.doc(ref.path+'/versoes/'+next.revision),{action:'return-proof.'+mode,at:now,by:identity.uid,previous:old||null,next});
  return {...info(next),token};
 });
}
