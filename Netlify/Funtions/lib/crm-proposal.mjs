import {createHash} from 'node:crypto';
import {PlatformError} from './platform.mjs';
const proposalFieldsV953=['tipoMedida','tipoCadastro','madeira','especie','produto','codigoProduto','bitolaUnidadeV910','tipoBitolaV829','qualidade','quantidade','pacotes','volume','largura','espessura','comprimento','comprimentoCobrado','compensarPerda','acrescimoComprimento','vendaFechadaM3','volumeFechado','lastroM3V825','lastrosV826','linearTotalV744','preco','valor','valorMaterial','valorEndireitamento','valorAplainamento','valorServicos','endireitamento','aplainamento','encaixe','friso','encaixePercentual','frisoPercentual','precoEndireitamento','precoAplainamento'];
export function crmProposalSnapshotV953(id,order,document){
 if(order.itens.length>400)throw new PlatformError(409,'A proposta excede 400 itens. Confira o documento antes de preservar a cópia.');
 const items=order.itens.map(item=>Object.fromEntries(proposalFieldsV953.flatMap(key=>{
  const value=item[key];return typeof value==='string'?[[key,value.slice(0,300)]]:typeof value==='boolean'||typeof value==='number'&&Number.isFinite(value)&&Math.abs(value)<=1e12?[[key,value]]:[];
 })));
 const proposal={version:953,documentId:id,customer:document.customer,phone:document.phone,status:document.status,deliveryDate:document.deliveryDate,totalCents:document.totalCents,discountPercent:Number(order.desconto||0),items};
 if(order.acrescimoV950)proposal.surcharge={descricao:String(order.acrescimoV950.descricao||'').slice(0,300),...(order.acrescimoV950.tipo==='percentual'?{tipo:'percentual',percentual:order.acrescimoV950.percentual}:{tipo:'valor',centavos:order.acrescimoV950.centavos})};
 if(Buffer.byteLength(JSON.stringify(proposal))>500000)throw new PlatformError(409,'A proposta é muito grande para preservar no histórico. Confira os itens.');return proposal;
}
export async function crmPrepareProposalV953(db,tx,opRef,document,companyId,actor,at){
 if(!document?.proposalV953)return null;
 const snapshot=document.proposalV953,id=createHash('sha256').update(JSON.stringify(snapshot)).digest('hex'),archiveRef=db.doc(opRef.path+'/propostas/'+id),old=await tx.get(archiveRef);
 if(old.exists&&(old.data().companyId!==companyId||old.data().opportunityId!==opRef.path.split('/').at(-1)))throw new PlatformError(409,'A cópia preservada precisa de conferência.');
 return {ref:archiveRef,exists:old.exists,value:{companyId,opportunityId:opRef.path.split('/').at(-1),capturedAt:at,capturedBy:actor.uid,snapshot},pointer:{id,documentId:document.id,totalCents:snapshot.totalCents,capturedAt:old.exists?old.data().capturedAt:at}};
}
export async function crmRestoreUnlinkedValueV953(db,opRef,row,read=ref=>ref.get()){
 if(!row||row.document||row.quoteSource||row.lastActivity?.type!=='unlink'||row.estimatedCents!==0||!Number.isFinite(row.lastActivity.at))return row;
 const events=await read(db.collection(opRef.path+'/historico').where('at','==',row.lastActivity.at).limit(3));
 const event=events.docs.map(d=>d.data()).find(e=>e.type==='unlink'&&e.companyId===row.companyId&&Number.isSafeInteger(e.previousEstimatedCents)&&e.previousEstimatedCents>0&&e.previousEstimatedCents<=100000000000000);
 return event?{...row,estimatedCents:event.previousEstimatedCents}:row;
}
