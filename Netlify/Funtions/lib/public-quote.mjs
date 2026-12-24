import {normalizePricePolicy} from '../../../public/document-pricing.mjs';
import {createHash,randomUUID} from 'node:crypto';
import {resolveCompanyMemberRole} from './company-session.mjs';
import {crmContext,crmCollection} from './crm.mjs';
import {crmReduce,crmPhone,crmToday,crmId} from '../../../public/crm.mjs';
import {publicWood,publicQuote,publicServiceRates} from '../../../public/public-quote.mjs';
import {billingAccessRef,billingAccessState} from './billing-access.mjs';
import {employeeCan} from '../../../public/employee-permissions.mjs';
import {PlatformError} from './platform.mjs';
const configPath=company=>`empresas/${company}/crmPortalPreviaV915/config`;
const tokenPath=token=>`crmPortaisPreviaV915/${token}`;
const value=s=>s.exists?s.data():null;
const hash=x=>createHash('sha256').update(x).digest('hex');
const uuid=x=>typeof x==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(x);
const woodsPath=company=>`empresas/${company}/dados/sm2_madeiras/registros`;
async function selectedWoods(db,read,company,ids,policy={}){return Promise.all(ids.map(async id=>{const s=await read(db.doc(woodsPath(company)+'/'+id));if(s.exists&&s.data().empresaId&&s.data().empresaId!==company)throw new PlatformError(403,'Produto de outra empresa.');if(!s.exists)throw new PlatformError(409,'Um produto publicado não está mais disponível. Peça à madeireira para conferir o catálogo.');try{return publicWood(id,s.data(),policy);}catch(error){throw new PlatformError(409,error.message);}}));}
async function selectedServices(db,read,company){
 const keys=['endireitamento','aplainamento'];const snapshots=await Promise.all(keys.map(key=>read(db.doc(`empresas/${company}/dados/sm2_servicos/registros/${key}`))));
 for(const snap of snapshots)if(snap.exists&&snap.data().empresaId&&snap.data().empresaId!==company)throw new PlatformError(403,'Serviço de outra empresa.');
 try{return publicServiceRates(Object.fromEntries(snapshots.map((snap,index)=>[keys[index],snap.exists?snap.data().valor:null])));}catch(error){throw new PlatformError(409,error.message);}
}
export async function adminPortal(db,identity,input,{now=Date.now()}={}){
 const ctx=await crmContext(db,identity,input.companyId,{write:input.action==='save',now}),ref=db.doc(configPath(ctx.companyId));
 if(input.action==='read'){
  const config=value(await ref.get()),canManage=ctx.member.papel==='admin';let products=[];
  if(canManage){const rows=await db.collection(woodsPath(ctx.companyId)).limit(501).get();if(rows.docs.length>500)throw new PlatformError(409,'A seleção pública suporta até 500 produtos no cadastro nesta prévia.');products=rows.docs.flatMap(s=>{try{return [{id:s.id,name:publicWood(s.id,s.data()).nome}];}catch{return [];}});}
  return {companyId:ctx.companyId,canManage,config:config||null,products};
 }
 if(input.action!=='save'||ctx.member.papel!=='admin')throw new PlatformError(403,'Somente o administrador pode publicar o catálogo.');
 if(typeof input.enabled!=='boolean'||typeof input.name!=='string'||!input.name.trim()||input.name.length>160||!crmId(input.assigneeUid)||!Array.isArray(input.productIds)||input.productIds.length>30||input.productIds.some(id=>!crmId(id))||new Set(input.productIds).size!==input.productIds.length||input.enabled&&!input.productIds.length)throw new PlatformError(400,'Confira nome, responsável e de 1 a 30 produtos publicados.');
 return db.runTransaction(async tx=>{
  const verified=await crmContext(db,identity,input.companyId,{write:true,read:r=>tx.get(r),now});if(verified.member.papel!=='admin')throw new PlatformError(403,'Acesso alterado.');
  const existing=value(await tx.get(ref)),rawMember=value(await tx.get(db.doc('membros/'+input.assigneeUid))),companyData=value(await tx.get(db.doc('empresas/'+ctx.companyId))),member=rawMember?resolveCompanyMemberRole(rawMember,companyData,{uid:input.assigneeUid,email:rawMember.email||''}).member:null;
  if(!member||member.empresaId!==ctx.companyId||!employeeCan(member,'crm',true))throw new PlatformError(400,'Escolha um responsável ativo com acesso de alteração ao CRM.');
  if(input.enabled)await selectedWoods(db,r=>tx.get(r),ctx.companyId,input.productIds);
  const token=existing?.token||randomUUID().replaceAll('-',''),config={companyId:ctx.companyId,token,enabled:input.enabled,name:input.name.trim(),assigneeUid:input.assigneeUid,productIds:input.productIds,updatedAt:now};
  tx.set(ref,config);tx.set(db.doc(tokenPath(token)),{companyId:ctx.companyId});return {companyId:ctx.companyId,config};
 });
}
async function publicContext(db,token,read,now){
 if(typeof token!=='string'||!/^[a-f0-9]{32}$/.test(token))throw new PlatformError(404,'Orçamento público indisponível.');
 const index=value(await read(db.doc(tokenPath(token))));if(!crmId(index?.companyId))throw new PlatformError(404,'Orçamento público indisponível.');
 const company=index.companyId,[config,plan,companyData]=await Promise.all([read(db.doc(configPath(company))),read(billingAccessRef(db,company)),read(db.doc('empresas/'+company))]);const cfg=value(config);
 if(!companyData.exists||!cfg?.enabled||cfg.token!==token||!billingAccessState(value(plan),now).write)throw new PlatformError(404,'Orçamento público indisponível.');
 const rawMember=value(await read(db.doc('membros/'+cfg.assigneeUid))),member=rawMember?resolveCompanyMemberRole(rawMember,value(companyData),{uid:cfg.assigneeUid,email:rawMember.email||''}).member:null;if(!member||member.empresaId!==company||!employeeCan(member,'crm',true))throw new PlatformError(404,'A madeireira precisa atualizar o responsável pelo atendimento.');
 return {company,cfg,member};
}
async function selectedPricePolicy(db,read,company){try{return normalizePricePolicy(value(await read(db.doc('empresas/'+company+'/configuracao/precos')))||{});}catch(error){throw new PlatformError(409,error.message);}}
export async function publicCatalog(db,token,{now=Date.now()}={}){const ctx=await publicContext(db,token,r=>r.get(),now),pricePolicy=await selectedPricePolicy(db,r=>r.get(),ctx.company);return {name:ctx.cfg.name,pricePolicy,products:await selectedWoods(db,r=>r.get(),ctx.company,ctx.cfg.productIds,pricePolicy),services:await selectedServices(db,r=>r.get(),ctx.company),terms:'Estimativa de materiais secos, sujeita à conferência da madeireira. Os preços seguem os limites de varejo e atacado definidos pela madeireira. Os serviços selecionados estão incluídos. Quando habilitado pela madeireira, o CMDP já está considerado na estimativa. Frete, disponibilidade e condições finais serão tratados pelo vendedor.'};}
function dailyRetryAfter(now){const day=crmToday(now);let lo=now,hi=now+172800000;while(hi-lo>500){const mid=Math.floor((lo+hi)/2);if(crmToday(mid)===day)lo=mid;else hi=mid;}return Math.max(1,Math.ceil((hi-now)/1000));}
export async function submitPublicQuote(db,input,{now=Date.now(),ip='unknown'}={}){
 if(!uuid(input.requestId)||typeof input.name!=='string'||input.name.trim().length<2||input.name.length>160||!/^55[1-9]\d\d{8,9}$/.test(crmPhone(input.phone))||input.website||input.consent!==true)throw new PlatformError(400,'Confira nome, WhatsApp e autorização para contato.');
 const requestHash=hash(JSON.stringify({name:input.name.trim(),phone:crmPhone(input.phone),items:input.items,consent:true}));
 return db.runTransaction(async tx=>{
  const ctx=await publicContext(db,input.token,r=>tx.get(r),now),key=hash(input.token+':'+input.requestId),receiptRef=db.doc(`empresas/${ctx.company}/crmEntradasPreviaV915/${key}`),receipt=value(await tx.get(receiptRef));
  if(receipt){if(receipt.requestHash!==requestHash)throw new PlatformError(409,'Esta solicitação já foi enviada. Inicie outra simulação para mudar os dados.');return {ok:true,reference:receipt.reference,duplicate:true};}
  const pricePolicy=await selectedPricePolicy(db,r=>tx.get(r),ctx.company);
  const woods=await selectedWoods(db,r=>tx.get(r),ctx.company,ctx.cfg.productIds,pricePolicy),services=await selectedServices(db,r=>tx.get(r),ctx.company);let quote;try{quote=publicQuote(input.items,woods,services,pricePolicy);}catch(error){throw new PlatformError(400,error.message);}
  if(!Number.isSafeInteger(input.expectedCents)||input.expectedCents!==quote.totalCents)throw new PlatformError(409,'Os preços foram atualizados. Recarregue o catálogo e confira a estimativa antes de enviar.');
  const buckets=[['ip',hash(ip),Math.floor(now/3600000),20],['phone',hash(crmPhone(input.phone)),crmToday(now),5],['company','all',crmToday(now),200]];
  const refs=buckets.map(([kind,key,period])=>db.doc(`empresas/${ctx.company}/crmLimitesPreviaV915/${kind}_${key}_${period}`)),counts=await Promise.all(refs.map(ref=>tx.get(ref)));
  const exceeded=counts.flatMap((s,i)=>(value(s)?.count||0)>=buckets[i][3]?[buckets[i]]:[]);
  if(exceeded.length)throw Object.assign(new PlatformError(429,'Limite de solicitações atingido. Tente novamente mais tarde.'),{retryAfter:Math.max(...exceeded.map(([kind])=>{return kind==='ip'?Math.ceil((3600000-now%3600000)/1000):dailyRetryAfter(now);} ))});
  const hex=key.slice(0,12)+'4'+key.slice(13,16)+'8'+key.slice(17,32),opId=[hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-'),opRef=db.doc(crmCollection(ctx.company)+'/'+opId);
  const existing=await tx.get(opRef);if(existing.exists)throw new PlatformError(409,'Solicitação já recebida.');
  const command={type:'create',id:opId,opportunityId:opId,fields:{name:input.name.trim(),phone:input.phone,interest:[...new Set(quote.items.map(row=>row.madeira))].join(', ').slice(0,240),estimatedCents:quote.totalCents,assigneeUid:ctx.cfg.assigneeUid,nextAction:'Entrar em contato sobre o orçamento pelo site',nextDate:crmToday(now),notes:'Cliente solicitou contato pelo orçamento público. Estimativa de materiais sujeita à conferência.'}};
  const result=crmReduce(null,command,{companyId:ctx.company,actor:{uid:'public-site',name:'Cliente pelo site'},assignee:{uid:ctx.cfg.assigneeUid,name:ctx.member.nome||'Responsável'},now});
  result.row.source='site';result.row.publicQuote={items:quote.items,totalCents:quote.totalCents,at:now};
  tx.create(opRef,result.row);tx.create(db.doc(opRef.path+'/historico/'+opId),{...result.event,companyId:ctx.company,source:'site'});
  const reference=opId.slice(0,8);tx.create(receiptRef,{requestHash,reference,at:now,opportunityId:opId});counts.forEach((s,i)=>tx.set(refs[i],{count:(value(s)?.count||0)+1,expiresAt:now+172800000}));
  return {ok:true,reference};
 });
}
