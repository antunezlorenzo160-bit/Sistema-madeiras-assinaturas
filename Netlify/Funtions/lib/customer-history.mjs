import {returnPathV970} from './material-returns.mjs';
import {FINANCE_PREVIEW} from './finance-context.mjs';
import {historySyncSecretV941,historyBaselineCheckpointV941,readHistoryCheckpointV941,signHistoryCheckpointV941,listenHistoryDeltaV941} from './customer-history-sync.mjs';
import {createHash} from 'node:crypto';
import {companySession} from './company-session.mjs';
import {billingAccessRef,billingAccessState} from './billing-access.mjs';
import {employeeCan} from '../../../public/employee-permissions.mjs';
import {chProjectV938,chContactV938} from '../../../public/customer-history.mjs';
import {financeCollectionPath} from './finance-access.mjs';
import {logPurchaseRecordsPath,logPurchaseEntryId} from './log-purchase.mjs';
import {logLabourRecordsV804,logLabourEntryIdV804} from './log-labour.mjs';
import {loadSaleKeys} from './load-sales.mjs';
import {PlatformError} from './platform.mjs';
const valid=v=>typeof v==='string'&&/^[-\w]{1,180}$/.test(v);
const data=s=>s.exists?s.data():null;
export async function customerHistoryContextV938(db,identity,companyId){
 if(!valid(companyId))throw new PlatformError(400,'Empresa inválida.');
 const ctx=await companySession(db,identity);if(ctx.empresaId!==companyId)throw new PlatformError(403,'A empresa ativa mudou.');
 const policy=await billingAccessRef(db,companyId).get(),access=billingAccessState(data(policy),Date.now());
 if(!employeeCan(ctx.member,'clients')||!access.read)throw new PlatformError(403,'Sem permissão para consultar clientes.');
 const finance=ctx.roleContext.isCompanyOwner&&identity.emailVerified===true,orders=employeeCan(ctx.member,'orders'),loads=ctx.roleContext.isCompanyOwner&&employeeCan(ctx.member,'loads'),crm=employeeCan(ctx.member,'crm');
 const sources=['clients',...(orders?['orders','deliveries']:[]),...(loads?['loads','bundles']:[]),...(crm?['crm']:[]),...(finance?['finance','receipts','notes','cash','loadConfigs','logPurchases','logLabour','returns']:[]),'links'];
 const writable=sources.filter(s=>access.write&&employeeCan(ctx.member,'clients',true)&&(s==='orders'?employeeCan(ctx.member,'orders',true):s==='crm'?employeeCan(ctx.member,'crm',true):['loads','finance','cash','notes','logPurchases','logLabour'].includes(s)?ctx.roleContext.isCompanyOwner:false));
 const fingerprintFor=(sources,writable)=>JSON.stringify([companyId,identity.uid,sources,finance,writable,'history-cache-v941',FINANCE_PREVIEW]);
 const previousVersions=[
  sources.filter(source=>!['logPurchases','logLabour','returns'].includes(source)),
  sources.filter(source=>source!=='returns')
 ];
 const aliases=new Map();
 for(const previous of previousVersions)if(previous.length!==sources.length){const writes=writable.filter(source=>previous.includes(source));aliases.set(JSON.stringify(previous),{sources:previous,fingerprint:fingerprintFor(previous,writes)});}
 const cacheAliases=[...aliases.values()];
 return {...ctx,companyId,sources,finance,writable,cacheAliases,creditsProjection:978,returnsProjection:977,fingerprint:fingerprintFor(sources,writable)};
}
function pathFor(db,company,source){
 const base='empresas/'+company+'/',finance=financeCollectionPath(company);
 return ({returns:returnPathV970(company),clients:base+'dados/sm2_clientes/registros',orders:base+'dados/sm2_orcamentos_guardados/registros',loads:base+'dados/sm2_carregamentos/registros',deliveries:base+'dados/sm2_entrega_assinaturas/registros',crm:base+'crmPreviaV913',bundles:base+'documentosCargaPedidosV767',finance,logPurchases:logPurchaseRecordsPath(company),logLabour:logLabourRecordsV804(company),receipts:finance+'VendasRecebimentos',notes:'promissoriasAssinaturaPrevia',cash:finance+'CaixaMovimentos',loadConfigs:finance+'VendasCarga',links:base+'consultaClientesPreviaV938'})[source];
}
const fields={
 returns:['companyId','customer','kind','sourceId','date','reason','lines','creditCents','materialCents','servicesCents','returnCents','debtReductionCents','financialPolicy','creditStatus','pickupCents','status','createdAt','updatedAt'],
 clients:['nome','telefone','documento','cidade','uf','email','logradouro','numero','bairro','cep','complemento','enderecoEntrega','observacoes','excluido','empresaId'],
 orders:['clienteIdV938','clienteId','customerId','dadosCliente','clienteDados','contato','cliente','telefone','documento','itens','desconto','acrescimoV950','frete','outras','status','criadoEm','atualizadoEm','confirmadoEm','entregueEm','dataEntrega','numeroPedido','observacoes','assinaturaStatus','assinadoEm','assinadoNome','excluido','empresaId'],
 loads:['clienteIdV938','dadosClienteCargaV407','compradorDestino','grupoCargaId','producaoPendenteV388','pedidoOrigemCargaV930','madeiraId','madeira','tipoMedida','tipoCadastro','produto','quantidade','volume','largura','espessura','comprimento','valor','valorMaterial','valorServicos','valorEndireitamento','valorAplainamento','endireitamento','aplainamento','encaixe','friso','cargaBaixadaEm','cargaFechadaEm','cargaStatus','cargaArquivadaInconsistenteEm','atualizadoEm','financeiroOriginalV403','lastroM3V825','lastrosV826','vendaFechadaM3','empresaId'],
 notes:['empresaId','orderId','loadId','createdAt','signedAt','status','document.numeroPedido','document.snapshot.cliente','document.snapshot.total','document.snapshot.totalPedidos','document.vencimento','document.parcelas'],
 deliveries:['orderId','signedAt','signedName','status','empresaId'],
 finance:['clienteIdV938','clienteId','partner','type','description','reference','amountCents','date','status','settlement','source.type','source.receiptId','source.receivedCents','source.orderId','source.loadId','source.separateConfirmed','updatedAt','createdAt','empresaId'],
 logPurchases:['companyId','clienteIdV938','clienteId','supplier','date','reference','entryId','status','lines','totalCents','totalVolume','totalQuantity','goodsCents','addedCents','freightCents','otherCents','freightIncluded','otherIncluded','createdAt','updatedAt'],
 logLabour:['companyId','clienteIdV938','clienteId','client','date','description','reference','entryId','status','lines','totalCents','totalVolume','totalQuantity','payment','payments','createdAt','updatedAt'],
 receipts:['loadId','orderId','amountCents','settlement','updatedAt','createdAt','empresaId'],
 cash:['clienteIdV938','clienteId','partner','direction','description','reference','amountCents','date','status','source.entryId','source.orderId','source.loadId','source.type','source.receiptId','updatedAt','createdAt','empresaId'],
 loadConfigs:['loadId','include','resolution','manualEntryId','updatedAt'],
 bundles:['loadId','orders','updatedAt','createdAt','empresaId'],
 links:['source','recordId','clientId','active','revision','actorName','updatedAt'],
 // Read only the identity links needed by existing customer associations.
 crm:['contact','companyId','document.id','quoteSource.id']
};
function historyProjectRowV941(ctx,source,id,row){
 if(source==='links'&&!ctx.sources.includes(row.source)||row.empresaId&&row.empresaId!==ctx.companyId||row.companyId&&row.companyId!==ctx.companyId)return null;
 // Watch returns full documents internally; apply the exact same field mask
 // as the paged read before projecting any delta into the browser cache.
 const masked={};
 for(const path of fields[source]){
  const parts=path.split('.');let value=row;for(const key of parts)value=value?.[key];if(value===undefined)continue;
  let target=masked;for(const key of parts.slice(0,-1))target=target[key]??={};target[parts.at(-1)]=value;
 }
 row=masked;
 const group=row.grupoCargaId||'legado-'+id,saleId=source==='orders'?loadSaleKeys('order-sale:'+id).entryId:source==='loads'?loadSaleKeys(group).entryId:source==='notes'&&(row.orderId||row.loadId)?loadSaleKeys(row.orderId?'order-sale:'+row.orderId:row.loadId).entryId:null;
 const accountId=source==='logPurchases'?logPurchaseEntryId(id):source==='logLabour'?logLabourEntryIdV804(id):saleId;
 const projected=chProjectV938(source,id,row,{finance:ctx.finance,saleId:accountId});
 if(source==='logLabour')projected.cashIds=(row.payments||[]).slice(0,201).map(p=>logLabourEntryIdV804(id+':'+p.id,'cash'));
 return projected;
}
export async function readCustomerHistoryV938(db,identity,input,options={}){
 const ctx=await customerHistoryContextV938(db,identity,input.companyId);
 if(input.action==='link-target'){
  if(input.source!=='orders'||!ctx.sources.includes('orders')||!valid(input.recordId))throw new PlatformError(403,'Pedido indisponível para vínculo.');
  const key=createHash('sha256').update('orders:'+input.recordId).digest('hex');
  const [source,previous]=await Promise.all([db.doc(pathFor(db,ctx.companyId,'orders')+'/'+input.recordId).get(),db.doc(pathFor(db,ctx.companyId,'links')+'/'+key).get()]);
  const row=data(source),old=data(previous);if(!row||row.excluido||row.empresaId&&row.empresaId!==ctx.companyId)throw new PlatformError(404,'Pedido não encontrado nesta empresa.');
  const direct=chContactV938(row).clientId,clientId=direct||(old?.active?old.clientId:null)||null;
  return {companyId:ctx.companyId,recordId:input.recordId,source:'orders',name:chContactV938(row).name,status:row.status||'',clientId,revision:old?.revision||0,canLink:ctx.writable.includes('orders')};
 }
 if(input.action==='context')return {companyId:ctx.companyId,sources:ctx.sources,finance:ctx.finance,writable:ctx.writable,fingerprint:ctx.fingerprint,cacheAliases:ctx.cacheAliases,creditsProjection:ctx.creditsProjection,returnsProjection:ctx.returnsProjection};
 if(!['page','delta'].includes(input.action)||!ctx.sources.includes(input.source))throw new PlatformError(403,'Consulta indisponível para esta conta.');
 const secret=options.secret??historySyncSecretV941();
 if(input.action==='delta'){
  const checkpoint=readHistoryCheckpointV941(ctx,input.source,input.checkpoint,secret);
  if(!checkpoint)return {companyId:ctx.companyId,fingerprint:ctx.fingerprint,resetRequired:true,reason:'expired'};
  const delta=await listenHistoryDeltaV941({path:pathFor(db,ctx.companyId,input.source),company:ctx.companyId,checkpoint,knownCount:input.knownCount,streamFactory:options.streamFactory});
  const latest=await customerHistoryContextV938(db,identity,input.companyId);if(latest.fingerprint!==ctx.fingerprint)throw new PlatformError(403,'As permissões mudaram. Reabra a consulta.');
  if(delta.resetRequired)return {companyId:ctx.companyId,fingerprint:ctx.fingerprint,...delta};
  const rows=[],removedIds=[...delta.removedIds];
  for(const item of delta.rows){const row=historyProjectRowV941(ctx,input.source,item.id,item.row);if(row)rows.push(row);else removedIds.push(item.id);}
  return {companyId:ctx.companyId,fingerprint:ctx.fingerprint,rows,removedIds,seenUpserts:delta.rows.map(r=>r.id),seenRemoved:delta.removedIds,expectedCount:delta.filterCount,checkpoint:signHistoryCheckpointV941(ctx,input.source,delta.state,secret)};
 }
 if(input.cursor&&!valid(input.cursor))throw new PlatformError(400,'Página inválida.');
 let query=db.collection(pathFor(db,ctx.companyId,input.source));
 if(input.source==='notes')query=query.where('empresaId','==',ctx.companyId);
 query=query.select(...fields[input.source]).orderBy('__name__');if(input.cursor)query=query.startAfter(input.cursor);
 const limit=['logPurchases','logLabour'].includes(input.source)?20:input.source==='orders'?35:100,snapshot=await query.limit(limit+1).get(),docs=snapshot.docs.slice(0,limit);
 const rows=docs.flatMap(doc=>{const row=historyProjectRowV941(ctx,input.source,doc.id,doc.data());return row?[row]:[];});
 const latest=await customerHistoryContextV938(db,identity,input.companyId);if(latest.fingerprint!==ctx.fingerprint)throw new PlatformError(403,'As permissões mudaram. Reabra a consulta.');
 return {companyId:ctx.companyId,fingerprint:ctx.fingerprint,rows,seenIds:docs.map(d=>d.id),baselineCheckpoint:!input.cursor?historyBaselineCheckpointV941(ctx,input.source,snapshot.readTime,secret):null,nextCursor:snapshot.docs.length>limit?docs.at(-1).id:null};
}
export async function linkCustomerHistoryV938(db,identity,input){
 const ctx=await customerHistoryContextV938(db,identity,input.companyId);
 if(!ctx.writable.includes(input.source)||!valid(input.recordId)||!valid(input.clientId)||!Number.isSafeInteger(input.revision)||input.revision<0)throw new PlatformError(403,'Vínculo indisponível.');
 // A carga reúne várias linhas: sua identidade vem do cadastro da carga ou do pedido original.
 if(input.source==='loads')throw new PlatformError(400,'Confira o cliente no cadastro do carregamento original.');
 const key=createHash('sha256').update(input.source+':'+input.recordId).digest('hex'),ref=db.doc(pathFor(db,ctx.companyId,'links')+'/'+key);
 return db.runTransaction(async tx=>{
  const [member,company,policy,source,client,previous]=await Promise.all([tx.get(db.doc('membros/'+identity.uid)),tx.get(db.doc('empresas/'+ctx.companyId)),tx.get(billingAccessRef(db,ctx.companyId)),tx.get(db.doc(pathFor(db,ctx.companyId,input.source)+'/'+input.recordId)),tx.get(db.doc(pathFor(db,ctx.companyId,'clients')+'/'+input.clientId)),tx.get(ref)]);
  const m=data(member),c=data(company),access=billingAccessState(data(policy),Date.now()),owner=c&&Object.hasOwn(c,'ownerUid')?c.ownerUid===identity.uid:m?.papel==='admin';
  if(m?.ativo!==true||m.empresaId!==ctx.companyId||!access.write||!employeeCan({...m,papel:owner?'admin':m.papel==='admin'?'employee':m.papel},'clients',true)||['finance','cash','loads','notes','logPurchases','logLabour'].includes(input.source)&&(!owner||!identity.emailVerified)||!owner&&!employeeCan({...m,papel:m.papel==='admin'?'employee':m.papel},input.source==='crm'?'crm':'orders',true))throw new PlatformError(403,'Sem permissão de alterar o vínculo.');
  const row=data(source),customer=data(client),old=data(previous);if(!row||!customer||customer.excluido||customer.empresaId&&customer.empresaId!==ctx.companyId||row.empresaId&&row.empresaId!==ctx.companyId||row.companyId&&row.companyId!==ctx.companyId||input.source==='notes'&&row.empresaId!==ctx.companyId)throw new PlatformError(404,'Registro ou cliente indisponível.');
  if(chContactV938(row).clientId&&chContactV938(row).clientId!==input.clientId)throw new PlatformError(409,'O registro já possui outro cliente. Confira o documento original.');
  const active=input.active!==false;if(old?.clientId===input.clientId&&old.active===active)return {row:chProjectV938('links',key,old),duplicate:true};
  if((old?.revision||0)!==input.revision)throw new PlatformError(409,'O vínculo mudou. Atualize a consulta.');
  const next={source:input.source,recordId:input.recordId,clientId:input.clientId,active,revision:input.revision+1,actorUid:identity.uid,actorName:ctx.member.nome||identity.email||identity.uid,updatedAt:Date.now()};
  tx.set(ref,next);tx.create(db.doc(ref.path+'/historico/'+next.revision),{previous:old||null,next});return {row:chProjectV938('links',key,next)};
 });
}
