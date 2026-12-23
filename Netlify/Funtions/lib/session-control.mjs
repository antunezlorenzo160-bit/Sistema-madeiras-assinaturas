import {PlatformError} from './platform.mjs';
import {employeeOwnerContext} from './employees.mjs';
import {assertRemoteSession,sessionStatePath,validSessionState} from './session-state.mjs';
import {randomUUID} from 'node:crypto';
export const sessionControlEnabled=()=>process.env.SESSION_REVOCATION_CONTROL_ENABLED==='true';
const operationId=x=>typeof x==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(x);
function authWatermark(user){const time=Date.parse(user.tokensValidAfterTime);if(!Number.isFinite(time)||time<0)throw new PlatformError(503,'O serviço não confirmou a data da sessão.');return Math.floor(time/1000);}
export async function controlSessions(db,identity,input,{auth,enabled=sessionControlEnabled(),verifyRules,platformAdmin=false,now=Date.now()}={}){
 if(!enabled)throw new PlatformError(503,'O controle coordenado de sessões ainda não foi ativado.');
 if(!['sessions.revoke','sessions.sync'].includes(input?.action)||!operationId(input.operationId)||!Number.isSafeInteger(now)||now<0)throw new PlatformError(400,'Confira a ação e a referência da operação.');
 const path=sessionStatePath(input.uid),ref=db.doc(path),operation=db.doc(path+'/operacoes/'+input.operationId);
 const authorize=async read=>{
  await assertRemoteSession(db,identity,read);
  if(platformAdmin)return;
  const ctx=await employeeOwnerContext(db,identity,read,input.action!=='sessions.revoke'),target=await read(db.doc('membros/'+input.uid)),company=await read(db.doc('empresas/'+ctx.empresaId));
  if(input.uid===identity.uid||!target.exists||target.data().empresaId!==ctx.empresaId||target.data().papel!=='employee'||company.data()?.ownerUid===input.uid)throw new PlatformError(403,'Só é possível gerenciar sessões de funcionários desta empresa.');
 };
 await authorize(r=>r.get());
 if(typeof verifyRules!=='function')throw new PlatformError(503,'A verificação das regras não está disponível.');
 await verifyRules();
 const observed=await ref.get(),observedRevision=observed.exists?observed.data().revision||0:0,leaseId=randomUUID();
 let user;try{user=await auth.getUser(input.uid);if(user.uid!==input.uid)throw Error();}catch{throw new PlatformError(503,'Não foi possível consultar a conta no serviço de autenticação. Nenhuma confirmação de revogação foi obtida.');}
 const authCutoff=authWatermark(user);
 const saved=await db.runTransaction(async tx=>{
  const read=r=>tx.get(r);await authorize(read);
  const oldSnap=await tx.get(ref),opSnap=await tx.get(operation),old=oldSnap.exists?oldSnap.data():null,previous=opSnap.exists?opSnap.data():null;
  if(old&&!validSessionState(old))throw new PlatformError(409,'O estado de segurança precisa de conferência administrativa.');
  if(previous){
   if(!old||!Number.isSafeInteger(previous.cutoff)||previous.cutoff<0||previous.cutoff>old.revokedAfterAuthTimeS||!['complete','auth-pending'].includes(previous.status))throw new PlatformError(409,'A referência de segurança precisa de conferência administrativa.');
   if(previous.actorUid!==identity.uid||previous.action!==input.action||previous.platformAdmin!==platformAdmin)throw new PlatformError(409,'A referência já foi usada por outra operação.');
   if(previous.status==='complete'||previous.leaseUntil>now)return previous;
   const claimed={...previous,leaseOwner:leaseId,leaseUntil:now+180000};tx.set(operation,claimed);return claimed;
  }
  if((old?.revision||0)!==observedRevision)throw new PlatformError(409,'O bloqueio mudou durante a consulta ao Auth. Confira novamente.');
  const cutoff=Math.max(old?.revokedAfterAuthTimeS||0,authCutoff,input.action==='sessions.revoke'||user.disabled===true||old?.disabled===true?Math.floor(now/1000):0);
  const revision=(old?.revision||0)+1;if(!Number.isSafeInteger(revision))throw new PlatformError(409,'O histórico de segurança precisa de conferência administrativa.');
  const state={...(old||{}),version:1,revision,revokedAfterAuthTimeS:cutoff,disabled:input.action==='sessions.sync'?user.disabled===true:old?.disabled===true||user.disabled===true,updatedAt:now,updatedBy:identity.uid};
  const record={actorUid:identity.uid,action:input.action,platformAdmin,cutoff,createdAt:now,status:input.action==='sessions.sync'?'complete':'auth-pending',leaseOwner:leaseId,leaseUntil:now+180000};
  tx.set(ref,state);tx.create(operation,record);tx.create(db.doc('plataforma_admin/audit/events/'+input.operationId+'-'+input.uid),{...record,targetUid:input.uid});return record;
 });
 if(saved.status==='complete')return {uid:input.uid,operationId:input.operationId,status:'complete',cutoff:saved.cutoff,repeated:saved.leaseOwner!==leaseId};
 if(saved.leaseOwner!==leaseId)return {uid:input.uid,operationId:input.operationId,status:'auth-pending',cutoff:saved.cutoff,warning:'Esta operação já está em andamento. Confira novamente com a mesma referência.'};
 // The marker is already enforced by rules/API even if Auth is unavailable.
 try{
  let current=await auth.getUser(input.uid);
  if(authWatermark(current)<saved.cutoff){await auth.revokeRefreshTokens(input.uid);current=await auth.getUser(input.uid);}
  if(authWatermark(current)<saved.cutoff)throw Error('auth-not-confirmed');
 }catch{
  try{await db.runTransaction(async tx=>{const latest=await tx.get(operation);if(latest.data()?.leaseOwner===leaseId)tx.set(operation,{...latest.data(),leaseUntil:0,leaseOwner:null});});}catch{}
  return {uid:input.uid,operationId:input.operationId,status:'auth-pending',cutoff:saved.cutoff,warning:'Bloqueio aplicado. Falta confirmar a revogação no Auth; repita com a mesma referência.'};
 }
 await db.runTransaction(async tx=>{
  // Record only the completion of the already-authorized immutable operation.
  // This must also work when the request intentionally revoked its own session.
  const latest=await tx.get(operation);
  if(!latest.exists||latest.data().actorUid!==identity.uid||latest.data().leaseOwner!==leaseId)throw new PlatformError(409,'A operação mudou.');
  if(latest.data().status==='complete')return;
  tx.set(operation,{...latest.data(),status:'complete',completedAt:Date.now(),leaseUntil:0});
  tx.create(db.doc('plataforma_admin/audit/events/'+input.operationId+'-'+input.uid+'-complete'),{action:'sessions.complete',actorUid:identity.uid,targetUid:input.uid,operationId:input.operationId,at:Date.now()});
 });
 return {uid:input.uid,operationId:input.operationId,status:'complete',cutoff:saved.cutoff};
}
