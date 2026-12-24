import {publicRateLimit,boundedPublicText} from './lib/public-rate-limit.mjs';
import {readDeliveryReceiptV765,deliveryReadContextV765} from './lib/delivery-receipt.mjs';
import {sessionVerificationError} from './lib/session-verification.mjs';
import {assertRemoteSession} from './lib/session-state.mjs';
import { createHash, randomBytes, createCipheriv, createDecipheriv } from 'node:crypto';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';

const COLLECTION = 'sm2_entrega_assinaturas';
const TOKEN_INDEX = 'sm2_entrega_tokens';
const ORDER_COLLECTION = 'sm2_orcamentos_guardados';

class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

function services() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  const secret = process.env.DELIVERY_SIGNATURE_SECRET;
  if (!raw || !secret || secret.length < 32) {
    throw new ApiError(503, 'Assinatura ainda não configurada no servidor.');
  }
  let serviceAccount;
  try { serviceAccount = JSON.parse(raw); }
  catch { throw new ApiError(503, 'A credencial segura do servidor está inválida.'); }
  if (serviceAccount.project_id !== 'estoque-madeiras-cc4d7') throw new ApiError(503, 'A credencial aponta para outro projeto Firebase.');
  if (!getApps().length) initializeApp({ credential: cert(serviceAccount), projectId: serviceAccount.project_id });
  return { auth: getAuth(), db: getFirestore(), key: createHash('sha256').update(secret).digest() };
}

function digest(value) { return createHash('sha256').update(value).digest('hex'); }
function seal(key, value) {
  const iv = randomBytes(12), cipher = createCipheriv('aes-256-gcm', key, iv);
  const body = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64url');
}
function unseal(key, value) {
  const raw = Buffer.from(value, 'base64url'), iv = raw.subarray(0, 12), tag = raw.subarray(12, 28), body = raw.subarray(28);
  const decipher = createDecipheriv('aes-256-gcm', key, iv); decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(body), decipher.final()]).toString('utf8');
}
function json(statusCode, body, retryAfter=60) {
  return new Response(JSON.stringify(body), { status: statusCode, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store',...(statusCode===429?{'retry-after':String(retryAfter)}:{}) } });
}
function bodyOf(req) { return req.json().catch(() => { throw new ApiError(400, 'Pedido inválido.'); }); }
function refs(db, empresaId, orderId) {
  const inviteId = digest(`${empresaId}:${orderId}`);
  return {
    inviteId,
    order: db.doc(`empresas/${empresaId}/dados/${ORDER_COLLECTION}/registros/${orderId}`),
    invitation: db.doc(`empresas/${empresaId}/dados/${COLLECTION}/registros/${inviteId}`),
  };
}
async function authorizedCompany(auth, db, req) {
  const header = req.headers.get('authorization') || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) throw new ApiError(401, 'Entre no sistema para registrar a entrega.');
  let decoded;
  try { decoded = await auth.verifyIdToken(match[1],true); }
  catch(error) { throw sessionVerificationError(error); }
  await assertRemoteSession(db,decoded);
  const member = await db.doc(`membros/${decoded.uid}`).get();
  const data = member.data();
  if (!member.exists || data?.ativo !== true || typeof data?.empresaId !== 'string') {
    throw new ApiError(403, 'Usuário sem vínculo ativo com uma empresa.');
  }
  return { uid: decoded.uid, empresaId: data.empresaId };
}
async function markDelivered({ db, uid, empresaId, orderId }) {
  if (!/^[A-Za-z0-9_-]{1,180}$/.test(orderId)) throw new ApiError(400, 'Identificador do pedido inválido.');
  const { inviteId, order, invitation } = refs(db, empresaId, orderId);
  const now = Date.now();
  return db.runTransaction(async tx => {
    const context=await deliveryReadContextV765(db,uid,ref=>tx.get(ref),now,true).catch(error=>{throw new ApiError(403,error.message);});
    if(context.empresaId!==empresaId)throw new ApiError(409,'A empresa mudou. Entre novamente.');
    const [orderSnap, inviteSnap] = await Promise.all([tx.get(order), tx.get(invitation)]);
    if (!orderSnap.exists) throw new ApiError(404, 'Pedido não encontrado na empresa vinculada.');
    const current = orderSnap.data(),inv=inviteSnap.data();
    if (current.excluido||!['confirmado', 'entregue'].includes(current.status)) throw new ApiError(409, 'Só é possível registrar a entrega de um pedido confirmado.');
    if (current.assinaturaStatus === 'assinado'||inv?.status==='signed') throw new ApiError(409, 'Este pedido já foi assinado.');
    if(inv&&inv.status!=='pending')throw new ApiError(409,'O status da confirmação de entrega mudou. Atualize o pedido.');
    const entregueEm=Number(current.entregueEm||now);
    if(!inv)tx.create(invitation,{orderId,empresaId,status:'pending',createdAt:now,createdBy:uid});
    if(current.status!=='entregue'||current.assinaturaStatus!=='pendente')tx.update(order,{status:'entregue',entregueEm,assinaturaStatus:'pendente',assinaturaConviteId:inviteId,atualizadoEm:now});
    return {entregueEm};
  });
}

export async function previewDelivery({db,token}){
 if(typeof token!=='string'||!/^[A-Za-z0-9_-]{40,60}$/.test(token))throw new ApiError(404,'Link inválido ou já utilizado.');
 const index=await db.doc(`${TOKEN_INDEX}/${digest(token)}`).get();
 if(!index.exists)throw new ApiError(404,'Link inválido ou já utilizado.');
 const {empresaId,inviteId}=index.data();
 if(typeof empresaId!=='string'||typeof inviteId!=='string')throw new ApiError(404,'Link inválido.');
 const convite=await db.doc(`empresas/${empresaId}/dados/${COLLECTION}/registros/${inviteId}`).get();
 const inv=convite.data();
 if(!convite.exists||inv.empresaId!==empresaId||typeof inv.orderId!=='string'||!['pending','signed'].includes(inv.status))throw new ApiError(404,'Link inválido ou já utilizado.');
 if(index.data().receiptOnly===true&&inv.status!=='signed')throw new ApiError(404,'Comprovante indisponível.');
 if(inv.status==='signed'&&inv.receiptV765){let receipt;try{receipt=readDeliveryReceiptV765(inv);}catch(e){throw new ApiError(409,e.message);}return {pedido:receipt.pedido,receipt,alreadySigned:true};}
 if(inv.status!=='signed')throw new ApiError(410,'A confirmação da entrega é feita pelo link da promissória. Este endereço consulta apenas comprovantes já assinados.');
 const registro=await db.doc(`empresas/${empresaId}/dados/${ORDER_COLLECTION}/registros/${inv.orderId}`).get();
 if(!registro.exists||registro.data().status!=='entregue')throw new ApiError(409,'O pedido não está marcado como entregue.');
 const profile=await db.doc(`empresas/${empresaId}/dados/sm2_empresas_perfis_dev/registros/${empresaId}`).get(),company=profile.exists?profile.data():{};
 if(inv.status==='signed'){let receipt;try{receipt=readDeliveryReceiptV765(inv,registro.data(),company);}catch(e){throw new ApiError(409,e.message);}return {pedido:receipt.pedido,receipt,alreadySigned:true};}
 throw new ApiError(404,'Comprovante indisponível.');
}


export async function receiptLinkV765({db,key,uid,orderId,siteUrl}){
 if(!/^[A-Za-z0-9_-]{1,180}$/.test(orderId||''))throw new ApiError(400,'Pedido inválido.');
 const initial=await deliveryReadContextV765(db,uid).catch(e=>{throw new ApiError(403,e.message);});
 const result=await db.runTransaction(async tx=>{
  const context=await deliveryReadContextV765(db,uid,r=>tx.get(r)).catch(e=>{throw new ApiError(403,e.message);});if(context.empresaId!==initial.empresaId)throw new ApiError(409,'A empresa mudou. Entre novamente.');
  const {invitation}=refs(db,context.empresaId,orderId),snap=await tx.get(invitation),inv=snap.exists?snap.data():null;
  if(!inv||inv.empresaId!==context.empresaId||inv.orderId!==orderId||inv.status!=='signed')throw new ApiError(409,'O pedido ainda não tem confirmação de assinatura.');
  let token=null;
  // Old invitations can have an absent cipher or a cipher from an earlier secret.
  // Keep all existing links untouched; a replacement can only read a signed receipt.
  for(const cipher of [inv.receiptTokenCipherV766,inv.tokenCipher]){
   let candidate;try{candidate=unseal(key,cipher);}catch{continue;}
   if(!/^[A-Za-z0-9_-]{40,60}$/.test(candidate))continue;
   const index=await tx.get(db.doc(`${TOKEN_INDEX}/${digest(candidate)}`));
   if(index.exists&&index.data().empresaId===context.empresaId&&index.data().inviteId===snap.id){token=candidate;break;}
  }
  if(!token){
   try{if(inv.receiptV765)readDeliveryReceiptV765(inv);else{
    const order=await tx.get(db.doc(`empresas/${context.empresaId}/dados/${ORDER_COLLECTION}/registros/${orderId}`));
    if(!order.exists||order.data().status!=='entregue')throw Error('Pedido assinado não disponível para conferência.');
    readDeliveryReceiptV765(inv,order.data());
   }}catch(e){throw new ApiError(409,e.message);}
   token=randomBytes(32).toString('base64url');
   tx.create(db.doc(`${TOKEN_INDEX}/${digest(token)}`),{empresaId:context.empresaId,inviteId:snap.id,status:'signed',receiptOnly:true,createdAt:Date.now(),createdBy:uid});
   tx.update(invitation,{receiptTokenCipherV766:seal(key,token)});
  }
  return {...context,link:siteUrl+'/?assinar='+encodeURIComponent(token)};
 });
 const fresh=await deliveryReadContextV765(db,uid).catch(e=>{throw new ApiError(403,e.message);});if(fresh.empresaId!==result.empresaId)throw new ApiError(409,'A empresa mudou.');return result;
}

export default async function handler(req) {
  if (req.method !== 'POST') return json(405, { error: 'Método não permitido.' });
  try {
    await publicRateLimit(req,'ingress',()=>services().db,{action:'assinatura-entrega'});
    let input;try{input=JSON.parse(await boundedPublicText(req,650000));}catch(error){if(error.status)throw error;throw new ApiError(400,'Pedido inválido.');}
    if(!input||typeof input!=='object'||Array.isArray(input))throw new ApiError(400,'Pedido inválido.');
    if(input.action==='create'||input.action==='sign')throw new ApiError(410,'A assinatura de entrega avulsa foi retirada. Use o link da promissória.');
    const { auth, db, key } = services();
    if (input.action === 'mark-delivered') {
      const member = await authorizedCompany(auth, db, req);
      if (typeof input.orderId !== 'string') throw new ApiError(400, 'Pedido inválido.');
      return json(200, await markDelivered({ db, uid: member.uid, empresaId: member.empresaId, orderId: input.orderId }));
    }
    if(input.action==='receipt-link'){const member=await authorizedCompany(auth,db,req);return json(200,await receiptLinkV765({db,key,uid:member.uid,orderId:input.orderId,siteUrl:new URL(req.url).origin}));}
    if(input.action==='preview'){await publicRateLimit(req,'receipt',()=>db);return json(200,await previewDelivery({db,token:input.token}));}
    throw new ApiError(400, 'Ação inválida.');
  } catch (error) {
    const status = Number(error?.status) || 500;
    return json(status, { error: status === 500 ? 'Falha ao processar a assinatura. Tente novamente.' : error.message,...(error.sessionRequired===true?{sessionRequired:true}:{}) },error.retryAfter||60);
  }
}
