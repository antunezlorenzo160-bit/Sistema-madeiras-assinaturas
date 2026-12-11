import {orderCommercialV767,orderSurchargeV950} from './order-document.mjs';
export const CRM_STAGES=Object.freeze({novo:'Novo atendimento',preparacao:'Orçamento em preparação',enviado:'Orçamento enviado',confirmado:'Pedido confirmado',entregue:'Entregue'});
export const CRM_LOSSES=Object.freeze({preco:'Preço',prazo:'Prazo de entrega',madeira:'Falta de madeira',concorrente:'Fechou com concorrente',sem_resposta:'Parou de responder',desistencia:'Desistência',outro:'Outro'});
export const crmId=value=>typeof value==='string'&&/^[-\w]{1,128}$/.test(value);
export const crmPhone=value=>{let n=String(value||'').replace(/\D/g,'');if([10,11].includes(n.length))n='55'+n;return n;};
export function crmDate(value){if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;const d=new Date(value+'T12:00:00Z');return Number.isFinite(+d)&&d.toISOString().slice(0,10)===value;}
export function crmToday(now=Date.now()){const values=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(now)).map(x=>[x.type,x.value]));return values.year+'-'+values.month+'-'+values.day;}
const text=(v,max,required=false)=>{if(typeof v!=='string'||v.trim().length>max||required&&!v.trim())throw Error('Confira os campos do atendimento.');return v.trim();};
export function crmFields(input){
 if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Atendimento inválido.');
 const contact={clientId:input.clientId||null,name:text(input.name||'',160,true),phone:crmPhone(input.phone)};
 if(contact.clientId!==null&&!crmId(contact.clientId)||contact.phone&&!/^\d{10,15}$/.test(contact.phone))throw Error('Confira o cliente e o WhatsApp.');
 if(!contact.clientId&&!contact.phone)throw Error('Informe o WhatsApp do novo contato.');
 if(!crmId(input.assigneeUid))throw Error('Escolha o responsável pelo atendimento.');
 const deliveryDate=input.deliveryDate??'';if(deliveryDate&&!crmDate(deliveryDate))throw Error('Informe uma previsão de entrega válida.');
 const estimatedCents=Number(input.estimatedCents??0);if(!Number.isSafeInteger(estimatedCents)||estimatedCents<0||estimatedCents>100000000000000)throw Error('Valor estimado inválido.');
 return {contact,deliveryDate,interest:text(input.interest||'',240,true),estimatedCents,assigneeUid:input.assigneeUid,nextAction:text(input.nextAction||'',240),nextDate:input.nextDate||'',notes:text(input.notes||'',3000)};
}
export function crmRequireAction(row){if(row.status==='aberta'&&(!row.nextAction||!crmDate(row.nextDate)))throw Error('Toda oportunidade aberta precisa de próxima ação e data.');return row;}
export function crmDocumentValue(document){
 if(!Array.isArray(document.itens)||!document.itens.length)throw Error('O orçamento está sem itens.');
 const discount=Number(document.desconto||0);if(!Number.isFinite(discount)||discount<0||discount>100)throw Error('Desconto inválido no orçamento.');
 if(document.itens.some(item=>(item.tipoMedida||'m3')==='m3'&&!item.vendaFechadaM3&&(item.endireitamento||item.aplainamento))){
  const itens=document.itens.map(item=>item.publicEstimateV916&&(item.tipoMedida||'m3')==='m3'?{...item,valor:item.valorMaterial}:item);
  return orderCommercialV767({...document,status:'confirmado',itens},true).totalCents;
 }
 let total=0;for(const item of document.itens){const value=item.valor!==undefined?Number(item.valor):Number(item.valorMaterial)+Number(item.valorEndireitamento||0)+Number(item.valorAplainamento||0);if(!Number.isFinite(value)||value<0)throw Error('Confira os valores do orçamento.');total+=value;}
 const grossCents=Math.round(total*100),cents=grossCents-Math.round(grossCents*discount/100)+orderSurchargeV950(document,grossCents-Math.round(grossCents*discount/100)).centavos;if(!Number.isSafeInteger(cents)||cents<0||cents>100000000000000)throw Error('Valor do orçamento acima do limite.');return cents;
}
export function crmDocumentProjection(id,document){
 if(!crmId(id)||!['pendente','confirmado','entregue'].includes(document?.status)||document.excluido)throw Error('Orçamento ou pedido indisponível.');
 return {id,status:document.status,totalCents:crmDocumentValue(document),customer:String(document.cliente||document.clienteBusca||''),phone:crmPhone(document.telefone),updatedAt:Number(document.atualizadoEm||document.criadoEm||0),confirmedAt:Number(document.confirmadoEm||0),deliveredAt:Number(document.entregueEm||0),deliveryDate:crmDate(document.dataEntrega)?document.dataEntrega:''};
}
export function crmApplyDocument(row,document,today){
 const next={...row,estimatedCents:document.totalCents,document};
 if(row.status==='perdida')return next;
 const target={pendente:'preparacao',confirmado:'confirmado',entregue:'entregue'}[document.status];
 const rank={novo:0,preparacao:1,enviado:2,confirmado:3,entregue:4};
 if(rank[target]>rank[row.stage]){next.stage=target;if(target==='confirmado'){next.nextAction='Combinar e acompanhar a entrega';next.nextDate=document.deliveryDate||today;}}
 if(target==='entregue'){next.status='concluida';next.nextAction='';next.nextDate='';}
 return crmRequireAction(next);
}
// Compare business facts only. Refresh timestamps and technical revisions are not process changes.
export function crmProcessChangesV940(before,after){
 if(!before)return [];
 const fields=[
  ['contact.clientId','Cadastro do cliente'],['contact.name','Cliente'],['contact.phone','WhatsApp'],
  ['interest','Interesse'],['estimatedCents','Valor estimado'],['assigneeUid','Responsável'],
  ['stage','Etapa'],['status','Situação'],['nextAction','Próxima ação'],['nextDate','Data da próxima ação'],
  ['deliveryDate','Previsão de entrega'],['notes','Observações'],['loss.reason','Motivo da perda'],['loss.detail','Descrição da perda'],
  ['document.id','Documento vinculado'],['document.status','Situação do documento'],['document.customer','Cliente do documento'],
  ['document.phone','WhatsApp do documento'],['document.confirmedAt','Confirmação do pedido'],['document.deliveredAt','Entrega registrada'],
  ['document.deliveryDate','Entrega prevista no documento'],['quoteSource.id','Proposta anterior'],['sentAt','Envio confirmado em']
 ];
 const get=(row,key)=>{let value=row;for(const part of key.split('.'))value=value?.[part];return value??'';};
 return fields.flatMap(([field,label])=>{const previous=get(before,field),next=get(after,field);return previous===next?[]:[{field,label,before:field==='assigneeUid'?(before.assigneeName||previous):previous,after:field==='assigneeUid'?(after.assigneeName||next):next}];});
}
export function crmProcessHistoryV940(rows){return rows.filter(event=>!Array.isArray(event.changes)||event.changes.length>0||event.type==='create');}
export function crmDetachedValueV952(row){return row;}
export const crmCompletedV963=row=>Boolean(row&&(row.status==='concluida'||row.stage==='entregue'||row.document?.status==='entregue'));
export function crmReduce(current,command,{companyId,actor,assignee,client,document,now=Date.now()}={}){
 const type=command.type,today=crmToday(now);let next;
 if(crmCompletedV963(current))throw Error('Atendimento finalizado: disponível somente para consulta. Confira correções no documento original.');
 if(type==='create'){
  if(current)throw Error('Atendimento já existe.');const fields=crmFields(command.fields);next={id:command.opportunityId,companyId,...fields,stage:'novo',status:'aberta',document:null,createdAt:now,revision:0};
 }else{
  if(!current||current.companyId!==companyId)throw Error('Atendimento não pertence à empresa ativa.');next={...crmDetachedValueV952(current)};
  if(type==='edit'){
   const fields=crmFields({...command.fields,deliveryDate:command.fields?.deliveryDate??current.deliveryDate});next={...next,...fields};if(current.document)next.estimatedCents=current.estimatedCents;
  }else if(type==='move'||type==='sent'||type==='start'){
   if(current.status!=='aberta')throw Error('Reabra a negociação antes de movimentar.');
   const stage=type==='sent'?'enviado':type==='start'?'preparacao':command.stage;
   if(!['novo','preparacao','enviado'].includes(stage))throw Error('Confirmação e entrega devem ser registradas no documento original.');
   if(stage==='enviado'&&command.sentConfirmed!==true)throw Error('Confirme explicitamente o envio da proposta ao cliente.');
   if(current.document&&['confirmado','entregue'].includes(current.document.status))throw Error('A etapa acompanha o pedido registrado no sistema.');
   if(current.document&&stage==='novo')throw Error('Desvincule o documento antes de voltar para novo atendimento.');
   next.stage=stage;next.nextAction=text(command.nextAction||'',240,true);next.nextDate=command.nextDate;
   if(stage==='enviado')next.sentAt=now;
  }else if(type==='lost'){
   if(!Object.hasOwn(CRM_LOSSES,command.reason))throw Error('Escolha um motivo de perda.');const detail=text(command.reasonText||'',600,command.reason==='outro');next.status='perdida';next.loss={reason:command.reason,detail,at:now,by:actor.uid};next.nextAction='';next.nextDate='';
  }else if(type==='reopen'){
   if(current.status!=='perdida')throw Error('Esta negociação não está perdida.');next.status='aberta';next.loss=null;next.nextAction=text(command.nextAction||'',240,true);next.nextDate=command.nextDate;
   if(current.document?.status==='entregue'){next.document=null;next.stage='novo';next.sentAt=null;}
   if(current.document?.status==='pendente'||current.quoteSource){
    const source=current.document||current.quoteSource;
    const quote=command.requote;
    if(!quote||quote.sourceId!==source.id||!Number.isSafeInteger(quote.estimatedCents)||quote.estimatedCents<0||quote.estimatedCents>100000000000000)throw Error('Confira a atualização dos preços antes de reabrir o orçamento.');
    next.quoteSource=document||source;next.document=null;next.stage='preparacao';next.sentAt=null;next.estimatedCents=quote.estimatedCents;next.requotedAt=now;
   }

  }else if(type==='link'){
   if(!document)throw Error('Sincronize o orçamento antes de vincular.');if(current.document&&current.document.id!==document.id)throw Error('Desvincule o documento atual primeiro.');
   next=crmApplyDocument(next,document,today);next.quoteSource=null;
  }else if(type==='unlink'){
   if(!current.document&&!current.quoteSource)throw Error('Este atendimento não tem documento vinculado.');
   next.document=null;next.quoteSource=null;next.requotedAt=null;next.sentAt=null;if(current.status==='aberta')next.stage='novo';
  }else throw Error('Ação do CRM inválida.');
 }
 if(client){next.contact={clientId:client.id,name:client.nome,phone:crmPhone(client.telefone)};}
 if(assignee){next.assigneeUid=assignee.uid;next.assigneeName=assignee.name;}
 if(document&&next.document?.id===document.id)next=crmApplyDocument(next,document,today);
 const changes=crmProcessChangesV940(current,next);
 next.lastActivity=current&&!changes.length?(current.lastActivity||null):crmActivitySummary({type,at:now,actorName:actor.name,from:current?.stage||null,to:next.stage});
 next.updatedAt=now;next.revision=(current?.revision||0)+1;
 crmRequireAction(next);
 return {row:next,event:{id:command.id,type,changes,at:now,actorUid:actor.uid,actorName:actor.name,from:current?.stage||null,to:next.stage,status:next.status,assigneeUid:next.assigneeUid,assigneeName:next.assigneeName||'',previousAssigneeUid:current?.assigneeUid||null,loss:next.loss||null,documentId:next.document?.id||null,previousDocumentId:current?.document?.id||current?.quoteSource?.id||null,nextAction:next.nextAction,nextDate:next.nextDate,estimatedCents:next.estimatedCents,previousLoss:current?.loss||null,previousEstimatedCents:current?.estimatedCents??null,quoteSourceId:next.quoteSource?.id||null,confirmedAt:document?.confirmedAt||0,deliveredAt:document?.deliveredAt||0}};
}
export const CRM_ACTIVITY_LABELS=Object.freeze({
 create:'Atendimento criado',edit:'Dados atualizados',move:'Etapa alterada',sent:'Envio confirmado',
 start:'Orçamento iniciado',lost:'Negociação perdida',reopen:'Negociação reaberta',
 link:'Documento vinculado',unlink:'Documento desvinculado','document-sync':'Documento atualizado'
});
export function crmActivitySummary({type,at,actorName,from,to}){
 return {type,at,actorName,from,to};
}
export function crmOverdue(row,today=crmToday()){return row.status==='aberta'&&crmDate(row.nextDate)&&row.nextDate<today;}
export function crmFilter(rows,{search='',stage='',assignee='',overdue=false,lost=false,today=crmToday()}={}){
 const normalize=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
 const needle=normalize(search),digits=String(search||'').replace(/\D/g,''),phoneQuery=digits.length>=4&&/^[+\d\s().-]+$/.test(String(search).trim());
 const phones=value=>{const full=String(value||'').replace(/\D/g,'');const local=full.startsWith('55')&&[12,13].includes(full.length)?full.slice(2):full;return [full,local,...(local.length===11&&local[2]==='9'?[local.slice(0,2)+local.slice(3)]:[])];};
 return rows.filter(row=>(lost==='all'||(lost?row.status==='perdida':row.status!=='perdida'))&&(!stage||row.stage===stage)&&(!assignee||row.assigneeUid===assignee)&&(!overdue||crmOverdue(row,today))&&(!needle||normalize(row.contact.name).includes(needle)||phoneQuery&&phones(row.contact.phone).some(phone=>phone.includes(digits)||phones(digits).some(query=>query.length>=10&&phone===query))));
}
export function crmStageTotals(rows){return Object.fromEntries(Object.keys(CRM_STAGES).map(stage=>{const group=rows.filter(row=>row.stage===stage&&row.status!=='perdida');return [stage,{count:group.length,cents:group.reduce((sum,row)=>sum+crmDetachedValueV952(row).estimatedCents,0)}];}));}

// Prefill only an unambiguous registered species available in the calculator.
export function crmSuggestedWood(interest,woods){
 const norm=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 const text=' '+norm(interest)+' ';const matches=woods.filter(wood=>{const name=norm(wood.nome);return name&&text.includes(' '+name+' ');});
 return matches.length===1?String(matches[0].id):'';
}
