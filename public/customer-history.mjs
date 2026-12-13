import {crmPhone,crmToday} from './crm.mjs';
import {orderCommercialV767} from './order-document.mjs';
import {completedLoadSale,reviewLoadSaleDuplicates} from './load-sales.mjs';
import {saleReceivedCentsV807,saleBalanceV976,saleInstallmentsV976} from './sale-receipts.mjs';
import {purchasePaidCentsV757} from './purchase-payments.mjs';
export const CH_LABELS_V938=Object.freeze({returns:'Devoluções e créditos',logPurchases:'Compras de toras',logLabour:'Mão de obra de toras',orders:'Orçamentos e pedidos',loads:'Carregamentos',finance:'Financeiro',receipts:'Recebimentos',notes:'Promissórias',deliveries:'Comprovantes de entrega',cash:'Movimentos de caixa',bundles:'Pedidos incluídos na carga'});
const chSituacoesPtV943=Object.freeze({
 active:'Ativo',ativo:'Ativo',pending:'Pendente',pendente:'Pendente',
 signed:'Assinado',assinado:'Assinado',expired:'Prazo expirado',expirado:'Prazo expirado',
 cancelled:'Cancelado',canceled:'Cancelado',cancelado:'Cancelado',revoked:'Revogado',revogado:'Revogado',
 paid:'Pago',pago:'Pago',unpaid:'Aguardando pagamento',partial:'Pagamento parcial',
 confirmed:'Confirmado',confirmado:'Confirmado',delivered:'Entregue',entregue:'Entregue',
 draft:'Rascunho',rascunho:'Rascunho',issued:'Emitido',emitido:'Emitido',
 voided:'Estornado',estornado:'Estornado',deleted:'Excluído',excluido:'Excluído',
 pending_review:'Aguardando conferência',aguardando_conferencia:'Aguardando conferência',
 montagem:'Em montagem',em_montagem:'Em montagem',em_producao:'Em produção',
 baixado:'Baixado do estoque',completed:'Concluído',concluido:'Concluído',closed:'Fechado',fechado:'Fechado',
 archived:'Arquivado',arquivado:'Arquivado',aberta:'Aberta',concluida:'Concluída',perdida:'Perdida'
});
export function chStatusLabelV943(source,value){
 const key=String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase().replace(/[\s-]+/g,'_');
 if(!key)return '';
 if(source==='orders'&&key==='pendente')return 'Orçamento em preparação';
 if(source==='orders'&&['confirmed','confirmado'].includes(key))return 'Pedido confirmado';
 if(['notes','deliveries'].includes(source)&&['pending','pendente'].includes(key))return 'Aguardando assinatura';
 if(source==='notes'){
  const feminine={signed:'Assinada',assinado:'Assinada',cancelled:'Cancelada',canceled:'Cancelada',cancelado:'Cancelada',revoked:'Revogada',revogado:'Revogada',paid:'Paga',pago:'Paga',issued:'Emitida',emitido:'Emitida'};
  if(feminine[key])return feminine[key];
 }
 return chSituacoesPtV943[key]||'Situação a conferir';
}
export function chDateLabelV943(value){
 if(!value)return '';
 const match=String(value).match(/^(\d{4})-(\d{2})-(\d{2})$/);
 if(!match)return 'Data a conferir';
 const parsed=new Date(String(value)+'T12:00:00Z');
 if(!Number.isFinite(+parsed)||parsed.toISOString().slice(0,10)!==String(value))return 'Data a conferir';
 return match[3]+'/'+match[2]+'/'+match[1];
}
export function chTimestampLabelV943(value,dateOnly=false){
 if(!value)return '';
 const date=new Date(Number(value));
 if(!Number.isFinite(+date))return 'Data a conferir';
 return dateOnly?date.toLocaleDateString('pt-BR'):date.toLocaleString('pt-BR');
}
export const chNameV938=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/\s+/g,' ').toLocaleLowerCase('pt-BR');
export const chDigitsV938=v=>String(v||'').replace(/\D/g,'');
export const chDocV938=v=>{const n=chDigitsV938(v);return [11,14].includes(n.length)?n:'';};
export const chTextV938=(v,n=240)=>typeof v==='string'?v.slice(0,n):'';
export function chContactV938(row){
 const c=row.contact||row.dadosClienteCargaV407||row.dadosCliente||row.clienteDados||row.contato||row.document?.snapshot?.cliente||{};
 return {clientId:chTextV938(row.clienteIdV938||row.clienteId||row.customerId||c.clientId||c.clienteIdV938||c.clienteId,180)||null,
 name:chTextV938(c.name||c.nome||row.cliente||row.nomeCliente||row.clienteNome||row.compradorDestino||row.partner||row.supplier||row.client,180),
 phone:crmPhone(c.phone||c.telefone||row.telefone||''),document:chDocV938(c.documento||c.cpfCnpj||row.documento),city:chTextV938(c.cidade||row.cidade,100)};
}
const chCentsV938=v=>Number.isSafeInteger(v)&&v>=0?v:null;
const chDateV938=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)?v:'';
const chAtV938=v=>{const n=Number(v);return Number.isFinite(n)&&n>0?n:0;};
export function chProjectV938(source,id,row,{finance=true,saleId=null}={}){
 const contact=chContactV938(row),base={source,id,key:source+':'+id,contact,at:chAtV938(row.atualizadoEm||row.updatedAt||row.criadoEm||row.createdAt),parents:[],status:chTextV938(row.status||row.cargaStatus,60)};
 if(source==='clients')return {...base,client:{id,nome:chTextV938(row.nome,180),telefone:crmPhone(row.telefone),documento:chDocV938(row.documento),cidade:chTextV938(row.cidade,100),uf:chTextV938(row.uf,2),email:chTextV938(row.email,160),logradouro:chTextV938(row.logradouro,180),numero:chTextV938(row.numero,30),bairro:chTextV938(row.bairro,100),cep:chTextV938(row.cep,12),complemento:chTextV938(row.complemento,100),enderecoEntrega:chTextV938(row.enderecoEntrega,250),observacoes:chTextV938(row.observacoes,500),excluded:row.excluido===true}};
 if(source==='orders'){
  let amountCents=null;try{amountCents=orderCommercialV767({...row,status:'confirmado'},true).totalCents;}catch{}
  return {...base,accountId:saleId,amountCents,reference:chTextV938(row.numeroPedido||row.numero||id,180),createdAt:chAtV938(row.criadoEm),confirmedAt:chAtV938(row.confirmadoEm),deliveredAt:chAtV938(row.entregueEm||row.entregaRegistradaEm),deliveryDate:chDateV938(row.dataEntrega),signatureStatus:chTextV938(row.assinaturaStatus,40),signedAt:chAtV938(row.assinadoEm),signedName:chTextV938(row.assinadoNome||row.nomeRecebedor,160),notes:chTextV938(row.observacoes||row.obs,3000),excluded:row.excluido===true};
 }
 if(source==='loads'){
  const entityId=chTextV938(row.grupoCargaId,180)||'legado-'+id,parents=[row.producaoPendenteV388?.pedidoId,row.pedidoOrigemCargaV930?.pedidoId].filter(Boolean).map(x=>'orders:'+x),fields=['id','madeiraId','madeira','tipoMedida','tipoCadastro','produto','quantidade','volume','largura','espessura','comprimento','valor','valorMaterial','valorServicos','valorEndireitamento','valorAplainamento','endireitamento','aplainamento','encaixe','friso','cargaBaixadaEm','cargaFechadaEm','cargaStatus','cargaArquivadaInconsistenteEm','atualizadoEm','compradorDestino','dadosClienteCargaV407','financeiroOriginalV403','lastroM3V825','lastrosV826','vendaFechadaM3'];
  const physical=Object.fromEntries(fields.filter(k=>row[k]!==undefined).map(k=>[k,row[k]]));physical.id=id;
  if(!finance)for(const k of ['valor','valorMaterial','valorServicos','valorEndireitamento','valorAplainamento','financeiroOriginalV403'])delete physical[k];
  return {...base,key:'loadRows:'+id,entityId,accountId:saleId,parents,row:physical};
 }
 if(source==='crm')return {...base,parents:[row.document?.id,row.quoteSource?.id].filter(Boolean).map(x=>'orders:'+x),stage:chTextV938(row.stage,50),interest:chTextV938(row.interest,240),amountCents:chCentsV938(row.estimatedCents),assignee:chTextV938(row.assigneeName||row.assigneeUid,180),nextAction:chTextV938(row.nextAction,240),nextDate:chDateV938(row.nextDate),notes:chTextV938(row.notes,3000),loss:row.loss?{reason:chTextV938(row.loss.reason,50),detail:chTextV938(row.loss.detail,1000)}:null};
 if(source==='deliveries')return {...base,parents:row.orderId?['orders:'+row.orderId]:[],orderId:row.orderId||null,signedAt:chAtV938(row.signedAt),signedName:chTextV938(row.signedName,180),status:chTextV938(row.status,40)};
 if(source==='notes'){
  const d=row.document||{},orderId=chTextV938(row.orderId,180),loadId=chTextV938(row.loadId,180);
  return {...base,accountId:saleId,parents:[orderId?'orders:'+orderId:null,loadId?'loads:'+loadId:null].filter(Boolean),orderId,loadId,reference:chTextV938(d.numeroPedido,80),amountCents:chCentsV938(d.snapshot?.total),combined:Number(d.snapshot?.totalPedidos)>0,dueDate:chDateV938(d.vencimento),signedAt:chAtV938(row.signedAt),installments:(d.parcelas||[]).slice(0,12).map(p=>({number:p.numero,amountCents:chCentsV938(p.centavos),dueDate:chDateV938(p.vencimento)}))};
 }
 if(['logPurchases','logLabour'].includes(source)){
  const labour=source==='logLabour',settlement=labour&&row.payment?{mode:chTextV938(row.payment.mode,40),dueDate:chDateV938(row.payment.dueDate),payments:(row.payments||[]).slice(0,201).map(p=>({id:p.id,date:p.date,amountCents:p.amountCents,voidedAt:chAtV938(p.voidedAt),createdAt:chAtV938(p.createdAt)}))}:null;
  return {...base,accountId:saleId,entryMismatch:row.entryId!==saleId,type:labour?'sale':'purchase',amountCents:chCentsV938(row.totalCents),date:chDateV938(row.date),reference:chTextV938(row.reference,180),description:chTextV938(row.description,500),settlement,totalVolume:row.totalVolume,totalQuantity:row.totalQuantity,
   freightCents:chCentsV938(row.freightCents),otherCents:chCentsV938(row.otherCents),freightIncluded:row.freightIncluded===true,otherIncluded:row.otherIncluded===true,
   lines:(row.lines||[]).slice(0,200).map(l=>({especie:chTextV938(l.especie,180),diametro:l.diametro,comprimento:l.comprimento,quantidade:l.quantidade,formula:chTextV938(l.formula,40),...(labour?{precoMaoObra:l.precoMaoObra}:{volume:l.volume,unitCents:chCentsV938(l.unitCents),amountCents:chCentsV938(l.amountCents)})}))};
 }
 if(source==='returns')return {...base,contact:chContactV938({contact:row.customer}),parents:row.sourceId?[(row.kind==='order'?'orders:':'loads:')+row.sourceId]:[],amountCents:chCentsV938(row.creditCents),materialCents:chCentsV938(row.materialCents),returnCents:chCentsV938(row.returnCents),servicesCents:chCentsV938(row.servicesCents),debtReductionCents:chCentsV938(row.debtReductionCents),financialPolicy:row.financialPolicy||null,date:chDateV938(row.date),status:chTextV938(row.status,40),creditStatus:chTextV938(row.creditStatus,40),reason:chTextV938(row.reason,1000),pickupCents:chCentsV938(row.pickupCents),lines:(row.lines||[]).slice(0,200).map(line=>({description:chTextV938(line.description,240),quantity:Number(line.quantity||0),unit:chTextV938(line.unit,10),condition:chTextV938(line.condition,30),materialCents:chCentsV938(line.materialCents),debtReductionCents:chCentsV938(line.debtReductionCents),creditCents:chCentsV938(line.creditCents)}))};
 if(source==='links')return {...base,targetKey:chTextV938(row.source,40)+':'+chTextV938(row.recordId,180),clientId:chTextV938(row.clientId,180),active:row.active===true,revision:Number(row.revision)||0,actor:chTextV938(row.actorName,180)};
 if(source==='loadConfigs')return {...base,loadId:chTextV938(row.loadId,180),include:row.include!==false,resolution:chTextV938(row.resolution,30),manualEntryId:chTextV938(row.manualEntry?.id||row.manualEntryId,180)};
 if(source==='bundles')return {...base,parents:[row.loadId?'loads:'+row.loadId:null,...(row.orders||[]).map(o=>'orders:'+(o.orderId||o.id))].filter(Boolean),loadId:row.loadId||null,orderIds:(row.orders||[]).map(o=>o.orderId||o.id).filter(Boolean)};
 const refs=row.source||{},orderId=chTextV938(refs.orderId||row.orderId,180),loadId=chTextV938(refs.loadId||row.loadId,180),accountId=source==='cash'?chTextV938(refs.entryId,180):id;
 const settlement=row.settlement?{creditApplications:(row.settlement.creditApplications||[]).map(r=>({id:r.id,date:r.date,amountCents:r.amountCents,voidedAt:r.voidedAt||null,voidedDate:r.voidedDate||null})),creditDispositions:(row.settlement.creditDispositions||[]).map(r=>({id:r.id,type:r.type,date:r.date,amountCents:r.amountCents,voidedAt:r.voidedAt||null,voidedDate:r.voidedDate||null})),mode:chTextV938(row.settlement.mode,40),dueDate:chDateV938(row.settlement.dueDate),returnAdjustments:(row.settlement.returnAdjustments||[]).slice(0,501).map(r=>({id:r.id,date:r.date,amountCents:r.amountCents,voidedAt:r.voidedAt||null})),payments:(row.settlement.payments||[]).slice(0,201).map(p=>({id:p.id,date:p.date,amountCents:p.amountCents,voidedAt:chAtV938(p.voidedAt),createdAt:chAtV938(p.createdAt),source:p.source?{type:chTextV938(p.source.type,40),parcela:p.source.parcela}:null}))}:null;
 return {...base,accountId:accountId||null,parents:[orderId?'orders:'+orderId:null,loadId?'loads:'+loadId:null].filter(Boolean),orderId,loadId,type:chTextV938(row.type||row.direction,50),description:chTextV938(row.description,500),reference:chTextV938(row.reference,180),amountCents:chCentsV938(row.amountCents),date:chDateV938(row.date),settlement,signature:chTextV938(row.signature||refs.signature,80),sourceType:chTextV938(refs.type,50),receiptId:chTextV938(refs.receiptId,180),receivedCents:chCentsV938(refs.receivedCents),separateConfirmed:refs.separateConfirmed===true};
}
export function chRecordsV938(input){
 // Old cached cash rows did not include receiptId; their deterministic IDs still
 // let the original labour receipt identify them without rescanning the cash book.
 const cashParents=new Map(input.filter(r=>r.source==='logLabour').flatMap(r=>(r.cashIds||[]).map(id=>[id,r.key])));
 input=input.map(r=>{
  const parent=r.source==='cash'?(cashParents.get(r.id)||(r.sourceType==='log-labour-payment'&&r.receiptId?'logLabour:'+r.receiptId:null)):r.source==='finance'&&r.receiptId?(r.sourceType==='log-labour'?'logLabour:'+r.receiptId:r.sourceType==='log-purchase'?'logPurchases:'+r.receiptId:null):null;
  return parent?{...r,parents:[...new Set([...(r.parents||[]),parent])]}:r;
 });
 const records=input.filter(r=>!['clients','links','loadConfigs','loads'].includes(r.source)),groups=new Map(),configs=new Map(input.filter(r=>r.source==='loadConfigs').map(r=>[r.loadId,r]));
 for(const r of input.filter(r=>r.source==='loads')){
  if(!groups.has(r.entityId))groups.set(r.entityId,{source:'loads',id:r.entityId,key:'loads:'+r.entityId,accountId:r.accountId,contact:r.contact,contacts:[],at:0,parents:[],rows:[],status:'',amountCents:null});
  const g=groups.get(r.entityId);g.rows.push(r.row);g.contacts.push(r.contact);g.parents.push(...r.parents);if(r.at>=g.at){g.contact=r.contact;g.at=r.at;g.status=r.status;}
 }
 for(const g of groups.values()){
  g.parents=[...new Set(g.parents)];try{const sale=completedLoadSale(g.rows);if(sale){g.amountCents=sale.amountCents;g.date=sale.date;g.completed=true;}}catch(error){g.issue=error.message;}
  g.excluded=configs.get(g.id)?.include===false;g.config=configs.get(g.id)||null;records.push(g);
 }
 return records;
}
export function chProfilesV938(records,localClients=[]){
 const map=new Map(localClients.map(c=>[String(c.id),{...c,nome:c.nome||c.name,telefone:c.telefone||c.phone,documento:c.documento||'',archived:false}]));
 for(const r of records.filter(r=>r.source==='clients'))map.set(r.id,{...r.client,archived:r.client.excluded});
 const knownNames=new Set([...map.values()].map(c=>chNameV938(c.nome))),knownDocs=new Set([...map.values()].map(c=>chDocV938(c.documento)).filter(Boolean));
 for(const r of records){
  if(r.source==='crm')continue;
  const c=r.contact;if(!c?.name)continue;
  if(c.clientId&&!map.has(c.clientId))map.set(c.clientId,{id:c.clientId,nome:c.name,telefone:c.phone,documento:c.document,cidade:c.city,archived:true});
  if(!c.clientId&&!knownNames.has(chNameV938(c.name))&&!(chDocV938(c.document)&&knownDocs.has(chDocV938(c.document)))){const key='contato:'+JSON.stringify([chNameV938(c.name),c.phone,c.document]);if(!map.has(key))map.set(key,{id:key,nome:c.name,telefone:c.phone,documento:c.document,cidade:c.city,virtual:true});}
 }
 const profiles=[...map.values()].filter(c=>c.nome),links=records.filter(r=>r.source==='links'&&r.active);
 for(const profile of profiles)delete profile.historyAliasesV985;
 if(!links.length||!profiles.some(c=>c.virtual))return profiles;
 const normalized=chRecordsV938(records),resolved=chResolveV938(normalized,profiles,links,false),targets=new Map(profiles.filter(c=>!c.virtual&&!c.archived).map(c=>[c.id,c])),groups=new Map();
 const signature=c=>JSON.stringify([chNameV938(c.name||c.nome),crmPhone(c.phone||c.telefone),chDocV938(c.document||c.documento)]);
 for(const row of normalized){if(row.source==='crm')continue;for(const contact of row.contacts||[row.contact]){
  if(!contact?.name)continue;const key=signature(contact);if(!groups.has(key))groups.set(key,{owners:new Set(),uncertain:false});const group=groups.get(key),owners=resolved.owners.get(row.key);
  if(owners?.size===1&&targets.has([...owners][0]))group.owners.add([...owners][0]);else group.uncertain=true;
 }}
 return profiles.filter(c=>{
  if(!c.virtual)return true;const group=groups.get(signature(c));if(!group||group.uncertain||group.owners.size!==1)return true;
  const target=targets.get([...group.owners][0]);target.historyAliasesV985=[...(target.historyAliasesV985||[]),{nome:c.nome,telefone:c.telefone,documento:c.documento}];return false;
 });
}
export function chResolveV938(records,profiles,links=[],catalogComplete=true){
 const owners=new Map(),reason=new Map(),byDoc=new Map(),accounts=new Map(),manual=new Map(links.filter(l=>l.active).map(l=>[l.targetKey,l]));
 for(const c of profiles.filter(c=>!c.virtual)){const doc=chDocV938(c.documento);if(doc){if(!byDoc.has(doc))byDoc.set(doc,new Set());byDoc.get(doc).add(c.id);}}
 for(const r of records){
  const ids=new Set((r.contacts||[r.contact]).map(c=>c?.clientId).filter(Boolean));let set=ids;
  if(!set.size&&manual.has(r.key)){set=new Set([manual.get(r.key).clientId]);reason.set(r.key,'Vínculo conferido');}
  if(!set.size&&catalogComplete){const doc=chDocV938(r.contact?.document),found=byDoc.get(doc);if(found?.size===1){set=new Set(found);reason.set(r.key,'CPF / CNPJ');}}
  if(set.size){owners.set(r.key,set);if(!reason.has(r.key))reason.set(r.key,'Cadastro vinculado');}
  if(r.accountId){if(!accounts.has(r.accountId))accounts.set(r.accountId,[]);accounts.get(r.accountId).push(r);}
 }
 const graph=new Map(),connect=(a,b)=>{if(!graph.has(a))graph.set(a,new Set());if(!graph.has(b))graph.set(b,new Set());graph.get(a).add(b);graph.get(b).add(a);};
 for(const r of records){if(!graph.has(r.key))graph.set(r.key,new Set());for(const parent of r.parents||[])connect(r.key,parent);if(r.accountId)connect(r.key,'@account:'+r.accountId);}
 const visited=new Set();
 for(const key of graph.keys()){
  if(visited.has(key))continue;
  const component=[],ids=new Set(),pending=[key];visited.add(key);
  while(pending.length){const current=pending.pop();component.push(current);for(const id of owners.get(current)||[])ids.add(id);for(const next of graph.get(current)||[])if(!visited.has(next)){visited.add(next);pending.push(next);}}
  if(ids.size)for(const member of component){owners.set(member,new Set(ids));if(!reason.has(member))reason.set(member,'Documento vinculado');}
 }
 return {owners,reason,manual};
}
export function chMatchV938(record,client,resolved){
 const owners=resolved.owners.get(record.key);if(owners?.size===1)return owners.has(client.id)?{confirmed:true,reason:resolved.reason.get(record.key)}:null;
 if(owners?.size>1&&owners.has(client.id))return {confirmed:false,reason:'Identificações divergentes nos documentos vinculados'};
 const c=record.contact||{},doc=chDocV938(client.documento),phone=crmPhone(client.telefone),otherDoc=chDocV938(c.document),otherPhone=crmPhone(c.phone);
 if(doc&&otherDoc&&doc!==otherDoc)return null;
 const sameName=chNameV938(client.nome)&&chNameV938(client.nome)===chNameV938(c.name);
 if(phone&&otherPhone&&phone!==otherPhone&&!(doc&&doc===otherDoc))return sameName?{confirmed:false,reason:'Mesmo nome, telefone diferente — conferir'}:null;
 if(phone&&phone===otherPhone&&!sameName)return {confirmed:false,reason:'Mesmo telefone, nome diferente — conferir'};
 if(doc&&doc===otherDoc||phone&&phone===otherPhone&&sameName||sameName)return {confirmed:false,reason:owners?.size>1?'Identificações divergentes':otherPhone?'Telefone / nome — conferir':'Somente nome — conferir'};
 return null;
}
export function chSearchV938(profiles,query){
 const q=chNameV938(query),digits=chDigitsV938(query);if(!q)return [];
 return profiles.filter(c=>[c,...(c.historyAliasesV985||[])].some(alias=>chNameV938(alias.nome).includes(q)||digits.length>=3&&[alias.telefone,alias.documento].some(v=>chDigitsV938(v).includes(digits)))).sort((a,b)=>a.nome.localeCompare(b.nome,'pt-BR'));
}
export function chClientViewV938(input,client,{today=crmToday(),complete=false,finance=true}={}){
 const records=chRecordsV938(input),profiles=chProfilesV938(input),links=input.filter(r=>r.source==='links'),resolved=chResolveV938(records,profiles,links,complete),confirmed=[],possible=[];
 // CRM links retain the customer's confirmed document identity, but belong only to the sales funnel.
 for(const r of records){if(r.source==='crm')continue;const match=chMatchV938(r,client,resolved);if(match)(match.confirmed?confirmed:possible).push({...r,match});}
 const buckets=new Map();for(const r of confirmed){if(!r.accountId||!['orders','loads','finance','receipts','notes','logPurchases','logLabour'].includes(r.source))continue;if(!buckets.has(r.accountId))buckets.set(r.accountId,[]);buckets.get(r.accountId).push(r);}
 const recordByKey=new Map(records.map(r=>[r.key,r])),financialAccountIds=new Set(records.filter(r=>['receipts','notes','finance'].includes(r.source)).map(r=>r.accountId)),directed=records.filter(r=>r.source==='loads'&&r.parents?.some(k=>k.startsWith('orders:'))),directedIds=new Set(directed.map(r=>r.id)),ambiguousAccounts=new Set();
 for(const load of directed)if(financialAccountIds.has(load.accountId)){
  ambiguousAccounts.add(load.accountId);for(const parent of load.parents){const order=recordByKey.get(parent);if(order?.accountId)ambiguousAccounts.add(order.accountId);}
 }
 const summary={paidCents:0,receivableCents:0,overdueCents:0,payableCents:0,outgoingPaidCents:0,payableOverdueCents:0,unknownCount:0},accounts=[];
 const credits=confirmed.filter(row=>row.source==='returns'&&row.status==='confirmed'&&row.creditStatus==='reserved');
 if(credits.length||confirmed.some(row=>row.source==='returns'&&row.financialPolicy===976))summary.creditCents=credits.reduce((sum,row)=>sum+(Number.isSafeInteger(row.amountCents)?row.amountCents:0),0);
 const reviewed=reviewLoadSaleDuplicates(records.flatMap(r=>r.source==='finance'?[{id:r.accountId,type:r.type,status:r.status,date:r.date,amountCents:r.amountCents,...(r.sourceType?{source:{type:r.sourceType}}:{})}]:r.source==='loads'&&r.completed&&!r.excluded?[{id:r.accountId,type:'sale',status:'active',date:r.date,amountCents:r.amountCents,source:{type:'load-sale',separateConfirmed:r.config?.resolution==='separate'}}]:[]));
 const duplicateIds=new Set(reviewed.filter(r=>r.status==='pending-review').map(r=>r.id));
 for(const [id,bucket]of buckets){
  const receipt=bucket.find(r=>r.source==='receipts'),entry=bucket.find(r=>r.source==='finance'),order=bucket.find(r=>r.source==='orders'),load=bucket.find(r=>r.source==='loads'),notes=bucket.filter(r=>r.source==='notes'&&!['cancelled','cancelado','revoked','revogado'].includes(r.status)).sort((a,b)=>b.at-a.at),note=notes[0],log=bucket.find(r=>['logPurchases','logLabour'].includes(r.source)),base=entry||order||load||note||receipt||log;
  if(load&&directedIds.has(load.id)&&!ambiguousAccounts.has(id))continue;
  if(!base||order?.excluded||load?.excluded||['cancelled','cancelado','excluido'].includes(base.status))continue;
  if(order&&!['confirmado','entregue'].includes(order.status)&&!entry&&!receipt)continue;
  if(load&&!load.completed&&!entry&&!receipt)continue;
  if(entry&&!['sale','purchase'].includes(entry.type)&&!log)continue;
  const amountCents=entry?.amountCents??order?.amountCents??load?.amountCents??note?.amountCents??receipt?.amountCents??log?.amountCents;
  let settlement=log?.source==='logLabour'?log.settlement:receipt?.settlement||entry?.settlement;
  if(!log&&(!entry||entry.type==='sale')&&!settlement?.returnAdjustments?.length){
   const keys=new Set(bucket.flatMap(row=>[row.key,...(row.parents||[])]));
   const returns=confirmed.filter(row=>row.source==='returns'&&row.status==='confirmed'&&(row.parents||[]).some(key=>keys.has(key))&&(row.returnCents??row.materialCents??row.amountCents)>0);
   if(returns.length)settlement={...(settlement||{mode:'credit',dueDate:null,payments:[]}),returnAdjustments:returns.map(row=>({id:row.id,date:row.date,amountCents:row.returnCents??row.materialCents??row.amountCents}))};
  }
  const account={id,recordKey:base.key,type:(log?.type||entry?.type)==='purchase'?'purchase':'sale',amountCents,paidCents:null,balanceCents:null,overdueCents:null,payments:settlement?.payments||[],dueDate:settlement?.dueDate||note?.dueDate||'',issue:''};
  try{
   if(log){
    const sourceType=log.source==='logLabour'?'log-labour':'log-purchase';
    if(!entry||log.entryMismatch||entry.sourceType!==sourceType||entry.receiptId&&entry.receiptId!==log.id||entry.type!==log.type||entry.amountCents!==log.amountCents||entry.status!==log.status||bucket.filter(r=>['logPurchases','logLabour'].includes(r.source)).length!==1)throw Error('O registro de toras e o financeiro não conferem. Confira o lançamento original.');
    if(receipt)throw Error('Há outra condição de recebimento vinculada às toras. Confira os lançamentos.');
   }else if(['log-labour','log-purchase'].includes(entry?.sourceType))throw Error('O comprovante original de toras ainda não foi localizado. Confira a consulta.');
   if(ambiguousAccounts.has(id))throw Error('Recebimento ou promissória na carga vinculada a pedido: confira a composição para evitar duplicidade.');
   if(!Number.isSafeInteger(amountCents))throw Error('Valor indisponível.');
   if(duplicateIds.has(id))throw Error('Possível duplicidade com venda manual. Confira no financeiro.');
   if(note?.combined)throw Error('Promissória com pedidos anexados: confira a composição no documento original.');
   if(notes.length>1)throw Error('Há mais de uma promissória para a mesma venda. Confira os documentos.');
   if(note&&note.amountCents!==amountCents)throw Error('O valor da promissória difere da venda. Confira o documento.');
   if(receipt&&receipt.amountCents!==amountCents)throw Error('O valor da venda mudou. Confira os recebimentos.');
   if(!settlement&&!note)throw Error('Condição de pagamento ainda não registrada.');
   account.paidCents=(account.type==='purchase'?purchasePaidCentsV757:saleReceivedCentsV807)({amountCents,settlement},today);
   if(log?.source==='logLabour'&&entry.receivedCents!=null&&saleReceivedCentsV807({amountCents,settlement},'9999-12-31')!==entry.receivedCents)throw Error('Os recebimentos da mão de obra não conferem com o financeiro.');
   account.balanceCents=amountCents-account.paidCents;
   if(account.type==='sale'&&(settlement?.returnAdjustments?.length||settlement?.creditApplications?.length||settlement?.creditDispositions?.length)){
    const balance=saleBalanceV976({amountCents,settlement},today);account.balanceCents=balance.balanceCents;account.returnedCents=balance.returnedCents;account.creditCents=balance.creditCents;account.creditAppliedCents=balance.appliedIncomingCents;
    const keys=new Set(bucket.flatMap(row=>[row.key,...(row.parents||[])]));
    const priorCredit=credits.filter(row=>(row.parents||[]).some(key=>keys.has(key))).reduce((sum,row)=>sum+(row.amountCents||0),0);
    summary.creditCents=(summary.creditCents||0)-priorCredit+balance.creditCents;
   }
   const installments=note?.installments?.length?note.installments:note?.dueDate?[{number:1,amountCents,dueDate:note.dueDate}]:[];
   if(installments.length){
    if(installments.some(p=>!Number.isSafeInteger(p.amountCents)||!p.dueDate)||installments.reduce((sum,p)=>sum+p.amountCents,0)!==amountCents)throw Error('Parcelas não conferem com o total.');
    const used=new Set();let pool=account.paidCents;const rows=installments.map(p=>{const direct=account.payments.filter(x=>!x.voidedAt&&x.date<=today&&x.source?.parcela===p.number).reduce((sum,x)=>sum+x.amountCents,0);if(used.has(p.number)||direct>p.amountCents)throw Error('Confira a distribuição dos pagamentos nas parcelas.');used.add(p.number);pool-=direct;return {...p,remaining:p.amountCents-direct};});
    if(pool<0)throw Error('Confira os pagamentos das parcelas.');
    for(const p of rows){const paid=Math.min(pool,p.remaining);p.remaining-=paid;pool-=paid;}
    if(account.type==='sale'&&(settlement?.returnAdjustments?.length||settlement?.creditApplications?.length||settlement?.creditDispositions?.length)){account.installments=saleInstallmentsV976({amountCents,settlement},installments,today);account.overdueCents=account.installments.filter(p=>p.dueDate<today).reduce((sum,p)=>sum+p.remaining,0);}else{account.installments=rows;account.overdueCents=rows.filter(p=>p.dueDate<today).reduce((sum,p)=>sum+p.remaining,0);}
   }else account.overdueCents=account.dueDate&&account.dueDate<today?account.balanceCents:0;
   if(account.balanceCents&&!account.dueDate&&!installments.length&&!account.returnedCents)throw Error('Saldo registrado sem vencimento. Confira a condição de pagamento.');
   if(account.type==='sale'){summary.paidCents+=account.paidCents;summary.receivableCents+=account.balanceCents;summary.overdueCents+=account.overdueCents;}else{summary.payableCents+=account.balanceCents;summary.outgoingPaidCents+=account.paidCents;summary.payableOverdueCents+=account.overdueCents;}
  }catch(error){account.issue=error.message;summary.unknownCount++;account.balanceCents=null;account.overdueCents=null;}
  accounts.push(account);
 }
 const sort=(a,b)=>(b.at||b.signedAt||b.createdAt||0)-(a.at||a.signedAt||a.createdAt||0)||a.key.localeCompare(b.key);
 const unlinkedFinancialCount=possible.filter(r=>['orders','loads','finance','receipts','notes','logPurchases','logLabour'].includes(r.source)).length;
 return {confirmed:confirmed.sort(sort),possible:possible.sort(sort),accounts:finance?accounts:[],summary:finance?summary:null,unlinkedFinancialCount,complete};
}
