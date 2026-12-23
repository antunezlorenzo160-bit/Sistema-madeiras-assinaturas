import {crmProposalSnapshotV953,crmPrepareProposalV953,crmRestoreUnlinkedValueV953} from './crm-proposal.mjs';
import {createHash} from 'node:crypto';
import {employeeCan} from '../../../public/employee-permissions.mjs';
import {crmCompletedV963,crmId,crmReduce,crmApplyDocument,crmDocumentProjection,crmToday,crmPhone,crmProcessChangesV940} from '../../../public/crm.mjs';
import {resolveCompanyMemberRole} from './company-session.mjs';
import {billingAccessRef,billingAccessState} from './billing-access.mjs';
import {PlatformError} from './platform.mjs';
const uuid=v=>typeof v==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(v);
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const digest=v=>createHash('sha256').update(JSON.stringify(canonical(v))).digest('hex');
export const crmCollection=(company,preview=true)=>{if(!crmId(company))throw new PlatformError(400,'Empresa inválida.');return `empresas/${company}/${preview?'crmPreviaV913':'crmV913'}`;};
const orderRef=(db,company,id)=>db.doc(`empresas/${company}/dados/sm2_orcamentos_guardados/registros/${id}`);
const clientRef=(db,company,id)=>db.doc(`empresas/${company}/dados/sm2_clientes/registros/${id}`);
const indexRef=(db,company,id,preview)=>db.doc(`empresas/${company}/${preview?'crmDocumentosPreviaV913':'crmDocumentosV913'}/${id}`);
const data=s=>s?.exists?s.data():null;
export function crmVisibleRow(row,member){
 if(!row||employeeCan(member,'orders'))return row;
 const clean={...row};
 for(const key of Object.keys(clean))if(/^(document|previousDocument|quoteSource|proposal)/.test(key))delete clean[key];
 if(Array.isArray(clean.changes))clean.changes=clean.changes.filter(change=>! /^(document|quoteSource|proposal)(\.|$)/.test(change.field||''));
 return clean;
}
export async function crmContext(db,identity,companyId,{write=false,read=r=>r.get(),now=Date.now()}={}){
 if(!crmId(companyId))throw new PlatformError(400,'Empresa ativa inválida.');
 const m=data(await read(db.doc('membros/'+identity.uid)));if(m?.ativo!==true||m.empresaId!==companyId)throw new PlatformError(403,'A empresa ativa mudou. Reabra o CRM.');
 const [company,plan]=await Promise.all([read(db.doc('empresas/'+companyId)),read(billingAccessRef(db,companyId))]);
 const member=resolveCompanyMemberRole(m,data(company),identity).member;
 if(!employeeCan(member,'crm',write)||!billingAccessState(data(plan),now)[write?'write':'read'])throw new PlatformError(403,'Sem permissão de '+(write?'alterar':'consultar')+' o CRM nesta empresa.');
 return {companyId,member,actor:{uid:identity.uid,name:member.nome||identity.email||identity.uid}};
}
async function loadDocument(db,read,company,id){
 if(!crmId(id))throw new PlatformError(400,'Documento inválido.');
 const value=data(await read(orderRef(db,company,id)));if(value?.empresaId&&value.empresaId!==company)throw new PlatformError(403,'Documento não pertence à empresa ativa.');if(!value)throw new PlatformError(404,'Orçamento ainda não sincronizado ou indisponível nesta empresa.');
 try{const projected=crmDocumentProjection(id,value);Object.defineProperty(projected,'proposalV953',{value:crmProposalSnapshotV953(id,value,projected),enumerable:false});return projected;}catch(error){if(error instanceof PlatformError)throw error;throw new PlatformError(400,error.message);}
}
const signature=doc=>digest([Object.fromEntries(Object.entries(doc).filter(([key])=>key!=='updatedAt')),doc.proposalV953||null]);
export async function mutateCrm(db,identity,input,{preview=true,now=Date.now()}={}){
 const command=input.command;if(!['create','edit','move','sent','start','lost','reopen','link','unlink'].includes(command?.type)||command.type==='link'&&!crmId(command.documentId))throw new PlatformError(400,'Ação ou documento inválido.');if(!uuid(command?.id)||!uuid(command?.opportunityId)||!Number.isSafeInteger(command.expectedRevision)||command.expectedRevision<0)throw new PlatformError(400,'Operação do CRM inválida.');
 return db.runTransaction(async tx=>{
  const ctx=await crmContext(db,identity,input.companyId,{write:true,read:r=>tx.get(r),now}),ref=db.doc(crmCollection(ctx.companyId,preview)+'/'+command.opportunityId),eventRef=db.doc(ref.path+'/historico/'+command.id),operationRef=db.doc(ref.path+'/operacoes/'+command.id);
  const [saved,event,operation]=await Promise.all([tx.get(ref),tx.get(eventRef),tx.get(operationRef)]),hash=digest(command);let current=data(saved);const rawCurrent=current;current=await crmRestoreUnlinkedValueV953(db,ref,current,r=>tx.get(r));
  if(event.exists||operation.exists){if((event.exists?event:operation).data().commandHash!==hash)throw new PlatformError(409,'Identificador de operação já utilizado.');return {companyId:ctx.companyId,row:crmVisibleRow(current,ctx.member),duplicate:true};}
  if((current?.revision||0)!==command.expectedRevision)throw new PlatformError(409,'O atendimento mudou em outro aparelho. Atualize e revise a alteração.');
  let assignee=null,client=null,document=null;
  const assigneeUid=command.fields?.assigneeUid||current?.assigneeUid;
  if(!crmId(assigneeUid))throw new PlatformError(400,'Escolha um responsável.');
  const member=data(await tx.get(db.doc('membros/'+assigneeUid)));
  if(member?.ativo!==true||member.empresaId!==ctx.companyId)throw new PlatformError(403,'Responsável inativo ou de outra empresa. Reatribua este atendimento.');
  assignee={uid:assigneeUid,name:String(member.nome||member.email||assigneeUid).slice(0,160)};
  const selectedClient=command.fields?command.fields.clientId:current?.contact?.clientId;
  if(selectedClient){
   if(!crmId(selectedClient))throw new PlatformError(400,'Cliente inválido.');
   const c=data(await tx.get(clientRef(db,ctx.companyId,selectedClient)));if(!c||c.excluido||c.empresaId&&c.empresaId!==ctx.companyId)throw new PlatformError(403,'Cliente indisponível nesta empresa.');client={id:selectedClient,nome:String(c.nome||''),telefone:String(c.telefone||'')};
  }
  const documentId=command.type==='link'?command.documentId:current?.document?.id||(['reopen','unlink','lost'].includes(command.type)?current?.quoteSource?.id:null);
  if(documentId){
   if(!employeeCan(ctx.member,'orders'))throw new PlatformError(403,'Libere a consulta de Pedidos para alterar atendimentos vinculados.');
   try{document=await loadDocument(db,r=>tx.get(r),ctx.companyId,documentId);}catch(error){if(command.type==='link')throw error;}
  }
  if(crmCompletedV963(current)||(command.type!=='link'&&document?.status==='entregue'))throw new PlatformError(409,'Atendimento finalizado: disponível somente para consulta. Confira correções no documento original.');
  if(command.type==='link'){
   const oldIndex=data(await tx.get(indexRef(db,ctx.companyId,documentId,preview)));
   if(oldIndex&&oldIndex.opportunityId!==command.opportunityId)throw new PlatformError(409,'Este documento já está vinculado a outro atendimento.');
   const phone=client?crmPhone(client.telefone):current?.contact?.phone;
   if(phone&&document.phone&&phone!==document.phone)throw new PlatformError(400,'O WhatsApp do orçamento é diferente do contato. Confira o vínculo.');
  }
  if(command.type==='reopen'&&(current?.document?.status==='pendente'||current?.quoteSource)){
   if(!employeeCan(ctx.member,'orders')||!employeeCan(ctx.member,'budgets',true))throw new PlatformError(403,'Libere Pedidos e Orçamentos para atualizar a proposta.');
   if(!document||document.status!=='pendente'||command.requote?.sourceUpdatedAt!==document.updatedAt)throw new PlatformError(409,'O orçamento anterior mudou. Sincronize e confira a proposta antes de reabrir.');
  }
  let result;try{result=crmReduce(current,command,{companyId:ctx.companyId,actor:ctx.actor,assignee,client,document,now:Math.max(now,(current?.updatedAt||0)+1)});}catch(error){throw new PlatformError(400,error.message);}
  if(result.row.document&&document)result.row.documentSignature=signature(document);else if(!result.row.document)result.row.documentSignature=null;
  const archive=await crmPrepareProposalV953(db,tx,ref,document,ctx.companyId,ctx.actor,result.row.updatedAt);
  if(archive)result.row.proposalArchiveV953=archive.pointer;
  const historical=archive?.pointer||current?.proposalArchiveV953;
  if(historical)result.event.proposalArchiveV953=historical;
  if(rawCurrent&&rawCurrent.estimatedCents!==current.estimatedCents&&result.row.estimatedCents===current.estimatedCents)result.event.changes.push({field:'estimatedCents',label:'Valor da última proposta recuperado',before:rawCurrent.estimatedCents,after:current.estimatedCents});
  const previousId=current?.document?.id,nextId=result.row.document?.id;
  // All reads precede writes; these indexes enforce one active opportunity per document.
  let previousIndex=null;if(previousId&&previousId!==nextId)previousIndex=data(await tx.get(indexRef(db,ctx.companyId,previousId,preview)));
  if(archive&&!archive.exists)tx.create(archive.ref,archive.value);
  if(previousId&&previousId!==nextId&&previousIndex?.opportunityId===command.opportunityId)tx.delete(indexRef(db,ctx.companyId,previousId,preview));
  if(nextId&&command.type==='link')tx.set(indexRef(db,ctx.companyId,nextId,preview),{opportunityId:command.opportunityId,companyId:ctx.companyId});
  tx.set(ref,result.row);
  if(command.type==='create'||result.event.changes.length)tx.create(eventRef,{...result.event,companyId:ctx.companyId,commandHash:hash});
  else tx.create(operationRef,{commandHash:hash,at:result.row.updatedAt});
  return {companyId:ctx.companyId,row:crmVisibleRow(result.row,ctx.member)};
 });
}
export async function syncCrmDocument(db,identity,input,{preview=true,now=Date.now()}={}){
 if(!uuid(input.opportunityId))throw new PlatformError(400,'Atendimento inválido.');
 return db.runTransaction(async tx=>{
  const ctx=await crmContext(db,identity,input.companyId,{write:true,read:r=>tx.get(r),now});
  if(!employeeCan(ctx.member,'orders'))throw new PlatformError(403,'Sem permissão de consultar Pedidos para sincronizar o CRM.');
  const ref=db.doc(crmCollection(ctx.companyId,preview)+'/'+input.opportunityId),current=data(await tx.get(ref));
  if(!current||current.companyId!==ctx.companyId)throw new PlatformError(404,'Atendimento indisponível.');
  if(!current.document)return {companyId:ctx.companyId,row:current};
  let document;try{document=await loadDocument(db,r=>tx.get(r),ctx.companyId,current.document.id);}catch{return {companyId:ctx.companyId,row:current,documentUnavailable:true};}
  const hash=signature(document);if(current.documentSignature===hash)return {companyId:ctx.companyId,row:current};
  const at=Math.max(now,current.updatedAt+1),row={...crmApplyDocument(current,document,crmToday(now)),documentSignature:hash,revision:current.revision+1,updatedAt:at},id='sync_'+digest([hash,current.revision]);
  const archive=await crmPrepareProposalV953(db,tx,ref,document,ctx.companyId,ctx.actor,at);if(archive){row.proposalArchiveV953=archive.pointer;if(!archive.exists)tx.create(archive.ref,archive.value);}
  const changes=crmProcessChangesV940(current,row);if(current.proposalArchiveV953&&archive&&current.proposalArchiveV953.id!==archive.pointer.id&&!changes.length)changes.push({field:'proposal',label:'Peças da proposta',before:'Versão anterior',after:'Nova versão preservada'});
  if(!changes.length){const quiet={...row,revision:current.revision,updatedAt:current.updatedAt,lastActivity:current.lastActivity||null};tx.set(ref,quiet);return {companyId:ctx.companyId,row:quiet};}
  row.lastActivity={type:'document-sync',at,actorName:'Sistema — documento original',from:current.stage,to:row.stage};
  tx.set(ref,row);tx.create(db.doc(ref.path+'/historico/'+id),{id,type:'document-sync',changes,at,actorUid:'system',actorName:'Sistema — documento original',from:current.stage,to:row.stage,...(row.proposalArchiveV953?{proposalArchiveV953:row.proposalArchiveV953}:{}),status:row.status,assigneeUid:row.assigneeUid,assigneeName:row.assigneeName,previousAssigneeUid:current.assigneeUid,loss:row.loss||null,documentId:document.id,confirmedAt:document.confirmedAt,deliveredAt:document.deliveredAt,companyId:ctx.companyId});
  return {companyId:ctx.companyId,row};
 });
}
export async function readCrm(db,identity,input,{preview=true,now=Date.now()}={}){
 const ctx=await crmContext(db,identity,input.companyId,{now});
 if(input.action==='context'){
  const members=await db.collection('membros').where('empresaId','==',ctx.companyId).limit(201).get();if(members.docs.length>200)throw new PlatformError(409,'Atualize a lista de responsáveis com o administrador.');
  const policy=data(await billingAccessRef(db,ctx.companyId).get());
  return {companyId:ctx.companyId,canWrite:employeeCan(ctx.member,'crm',true)&&billingAccessState(policy,now).write,canReadClients:employeeCan(ctx.member,'clients'),canReadOrders:employeeCan(ctx.member,'orders'),assignees:members.docs.filter(x=>x.data().ativo===true).map(x=>({uid:x.id,name:String(x.data().nome||x.data().email||x.id).slice(0,160)}))};
 }
 if(input.action==='proposal'){
  if(!employeeCan(ctx.member,'orders'))throw new PlatformError(403,'Sem permissão de consultar as peças do documento.');
  if(!uuid(input.opportunityId)||typeof input.archiveId!=='string'||!/^[a-f0-9]{64}$/.test(input.archiveId))throw new PlatformError(400,'Cópia inválida.');
  const path=crmCollection(ctx.companyId,preview)+'/'+input.opportunityId,op=data(await db.doc(path).get()),archive=data(await db.doc(path+'/propostas/'+input.archiveId).get());
  if(!op||op.companyId!==ctx.companyId||!archive||archive.companyId!==ctx.companyId||archive.opportunityId!==input.opportunityId)throw new PlatformError(404,'Cópia preservada indisponível.');
  const latest=await crmContext(db,identity,input.companyId,{now});if(!employeeCan(latest.member,'orders'))throw new PlatformError(403,'A permissão de consultar pedidos mudou.');return {companyId:ctx.companyId,proposal:archive};
 }
 let path=crmCollection(ctx.companyId,preview),query;
 if(input.action==='clients'){
  if(!employeeCan(ctx.member,'clients'))throw new PlatformError(403,'Sem permissão de consultar clientes.');path=`empresas/${ctx.companyId}/dados/sm2_clientes/registros`;
 }else if(input.action==='history'){
  if(!uuid(input.opportunityId))throw new PlatformError(400,'Atendimento inválido.');const op=data(await db.doc(path+'/'+input.opportunityId).get());if(!op||op.companyId!==ctx.companyId)throw new PlatformError(404,'Atendimento indisponível.');path+='/'+input.opportunityId+'/historico';
 }else if(input.action!=='list')throw new PlatformError(400,'Consulta do CRM inválida.');
 if(input.cursor&&!crmId(input.cursor))throw new PlatformError(400,'Página inválida.');
 query=db.collection(path).orderBy('__name__');if(input.cursor)query=query.startAfter(input.cursor);const snapshot=await query.limit(201).get(),docs=snapshot.docs.slice(0,200);
 const filtered=docs.filter(doc=>input.action==='clients'?!doc.data().excluido&&(!doc.data().empresaId||doc.data().empresaId===ctx.companyId):doc.data().companyId===ctx.companyId);
 const rows=await Promise.all(filtered.map(async doc=>input.action==='clients'?{id:doc.id,companyId:ctx.companyId,name:String(doc.data().nome||''),phone:crmPhone(doc.data().telefone)}:input.action==='history'?Object.fromEntries(Object.entries(doc.data()).filter(([key])=>key!=='commandHash')):await crmRestoreUnlinkedValueV953(db,db.doc(path+'/'+doc.id),{...doc.data(),id:doc.id})));
 return {companyId:ctx.companyId,rows:input.action==='clients'?rows:rows.map(row=>crmVisibleRow(row,ctx.member)),nextCursor:snapshot.docs.length>200?docs.at(-1).id:null};
}
