import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';import {createHash,randomBytes,createCipheriv,createDecipheriv} from 'node:crypto';import {deflateSync} from 'node:zlib';
import {validateSignatureImage} from '../Netlify/Funtions/assinatura-imagem.mjs';
import {deliveryProjectionV765,deliveryDigestV765,createDeliveryReceiptV765,readDeliveryReceiptV765,deliveryReadContextV765} from '../Netlify/Funtions/lib/delivery-receipt.mjs';
import {promissoriaDelivery} from '../Netlify/Funtions/lib/promissoria-delivery.mjs';
import {orderCommercialV767,orderPromissoriaItems} from '../public/order-document.mjs';
function png(){const chunk=(type,data)=>{const body=Buffer.concat([Buffer.from(type),data]),length=Buffer.alloc(4),crcBuf=Buffer.alloc(4);length.writeUInt32BE(data.length);let crc=0xffffffff;for(const byte of body){crc^=byte;for(let b=0;b<8;b++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}crcBuf.writeUInt32BE((crc^0xffffffff)>>>0);return Buffer.concat([length,body,crcBuf]);},header=Buffer.alloc(13);header.writeUInt32BE(100);header.writeUInt32BE(50,4);header[8]=8;header[9]=2;const raw=Buffer.alloc(301*50,255);for(let row=0;row<50;row++){raw[row*301]=0;if(row===20)raw.fill(0,row*301+31,row*301+151);}return 'data:image/png;base64,'+Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]).toString('base64');}
const image=png(),token='A'.repeat(43),company='tenant',orderId='order-1',inviteId=createHash('sha256').update(company+':'+orderId).digest('hex'),key=Buffer.alloc(32,7),orderPath=`empresas/${company}/dados/sm2_orcamentos_guardados/registros/${orderId}`,invitePath=`empresas/${company}/dados/sm2_entrega_assinaturas/registros/${inviteId}`,tokenPath='sm2_entrega_tokens/'+createHash('sha256').update(token).digest('hex');
function setup(){const iv=Buffer.alloc(12,3),cipher=createCipheriv('aes-256-gcm',key,iv),body=Buffer.concat([cipher.update(token,'utf8'),cipher.final()]),tokenCipher=Buffer.concat([iv,cipher.getAuthTag(),body]).toString('base64url');
 const records=new Map([['membros/owner',{ativo:true,empresaId:company,papel:'admin'}],['empresas/'+company,{ownerUid:'owner'}],[orderPath,{status:'entregue',assinaturaStatus:'pendente',cliente:'Cliente',desconto:10,itens:[{madeira:'Pinus',tipoMedida:'m3',quantidade:10,volume:2,valor:4000}]}],[invitePath,{empresaId:company,orderId,status:'pending',tokenCipher}],[tokenPath,{empresaId:company,inviteId,status:'pending'}],[`empresas/${company}/dados/sm2_empresas_perfis_dev/registros/${company}`,{nome:'Madeireira',cnpj:'123',segredo:'never project'}]]),writes=[];
 const snap=path=>({id:path.split('/').at(-1),exists:records.has(path),data:()=>structuredClone(records.get(path))});
 const db={doc:path=>({path,get:async()=>snap(path)}),collection:path=>({doc:id=>({path:path+'/'+id})}),runTransaction:async fn=>{db.before?.();let writing=false;const pending=[];const result=await fn({get:async ref=>{assert(!writing);return snap(ref.path);},update:(ref,data)=>{writing=true;pending.push([ref.path,data]);},set:(ref,data)=>{writing=true;pending.push([ref.path,data]);},create:(ref,data)=>{assert(!records.has(ref.path));writing=true;pending.push([ref.path,data]);}});for(const [p,v]of pending){records.set(p,{...records.get(p),...structuredClone(v)});writes.push(p);}return result;}};
 const c={Buffer,createHash,randomBytes,createCipheriv,createDecipheriv,validateSignatureImage,deliveryProjectionV765,deliveryDigestV765,createDeliveryReceiptV765,readDeliveryReceiptV765,deliveryReadContextV765,Date,Response,URL,console};vm.createContext(c);const code=readFileSync(new URL('../Netlify/Funtions/assinatura-entrega.mjs',import.meta.url),'utf8').replace(/^import .*;\n/gm,'').replaceAll('export default ','').replaceAll('export ','');vm.runInContext(code,c);return {db,records,writes,c};}
async function sign(s){
 const order=s.records.get(orderPath),pricing=orderCommercialV767({...order,status:'confirmado'});
 const record={empresaId:company,orderId,document:{numeroPedido:'12345',snapshot:{cliente:{nome:order.cliente},total:pricing.totalCents,produtos:orderPromissoriaItems(order,pricing)}}};
 return s.db.runTransaction(tx=>promissoriaDelivery(s.db,record,{signedAt:1000,signature:image,parcela:{numero:1}},ref=>tx.get(ref),{tx,now:2000}));
}
test('receipt freezes the confirmed data and signature privately; repeat and later public order changes cannot alter it',async()=>{const s=setup();await sign(s);const before=await s.c.previewDelivery({db:s.db,token});assert.equal(before.pedido.total,3600);assert(!JSON.stringify(before).includes('never project'));const count=s.writes.length,receipt=s.records.get(invitePath).receiptV765;assert(receipt.hash);assert.equal(receipt.signatureImage,image);assert.equal(receipt.pedido.total,3600);assert(!s.records.get(orderPath).receiptV765);await sign(s);assert.equal(s.writes.length,count);
 s.records.get(orderPath).itens[0].valor=99999;let after=await s.c.previewDelivery({db:s.db,token});assert.equal(after.pedido.total,3600);assert.equal(after.receipt.preservedAtSignature,true);s.records.delete(orderPath);after=await s.c.previewDelivery({db:s.db,token});assert.equal(after.pedido.total,3600);assert.equal(after.receipt.recipientName,'Cliente');assert(s.writes.every(p=>[orderPath,invitePath,tokenPath].includes(p)));
});
test('pending standalone links cannot reveal the order or accept an independent signature',async()=>{
 const s=setup();await assert.rejects(()=>s.c.previewDelivery({db:s.db,token}),/promissória/);
 assert.equal(typeof s.c.signDelivery,'undefined');assert.equal(s.writes.length,0);
});
test('signed link is tenant-authorized, read-only, uses existing token and allows orders read without granting write',async()=>{const s=setup();await sign(s);const count=s.writes.length;const result=await s.c.receiptLinkV765({db:s.db,key,uid:'owner',orderId,siteUrl:'https://preview.example'});assert.equal(result.link,'https://preview.example/?assinar='+token);assert.equal(s.writes.length,count);
 s.records.set('membros/reader',{ativo:true,empresaId:company,papel:'employee',permissionsVersion:2,permissoes:{orders:{read:true,write:false}}});assert.equal((await s.c.receiptLinkV765({db:s.db,key,uid:'reader',orderId,siteUrl:'https://preview.example'})).empresaId,company);
 s.records.set('membros/reader',{ativo:true,empresaId:company,papel:'admin',permissionsVersion:2});await assert.rejects(()=>s.c.receiptLinkV765({db:s.db,key,uid:'reader',orderId,siteUrl:'https://preview.example'}),/não tem acesso/);
 s.records.set('membros/other',{ativo:true,empresaId:'other',papel:'admin'});s.records.set('empresas/other',{ownerUid:'other'});await assert.rejects(()=>s.c.receiptLinkV765({db:s.db,key,uid:'other',orderId,siteUrl:'https://preview.example'}),/não tem confirmação/);assert.equal(s.writes.length,count);
});
test('legacy signed orders are available honestly as current-record copies; unsigned links never claim a receipt',async()=>{const s=setup();await assert.rejects(()=>s.c.receiptLinkV765({db:s.db,key,uid:'owner',orderId,siteUrl:'https://preview.example'}),/ainda não/);s.records.get(invitePath).status='signed';s.records.get(invitePath).signedName='Antigo';s.records.get(invitePath).signedAt=Date.UTC(2026,10,1);Object.assign(s.records.get(orderPath),{assinaturaStatus:'assinado',assinaturaImagem:image});const result=await s.c.previewDelivery({db:s.db,token});assert.equal(result.receipt.preservedAtSignature,false);assert.equal(result.receipt.recipientName,'Antigo');assert.equal(s.writes.length,0);});
test('invalid signature, token and snapshot integrity fail without replacing the signed receipt',async()=>{const s=setup();assert.throws(()=>validateSignatureImage('data:image/png;base64,AAA='),/PNG/);assert.equal(s.writes.length,0);await assert.rejects(()=>s.c.previewDelivery({db:s.db,token:'invalid'}),/Link inválido/);await sign(s);s.records.get(invitePath).receiptV765.pedido.total=5;await assert.rejects(()=>s.c.previewDelivery({db:s.db,token}),/conferir o comprovante/);});
test('all commercial units and linear totals remain distinct with no invented pieces',()=>{const p=deliveryProjectionV765({itens:[{tipoMedida:'m3',volume:1,valor:1},{tipoMedida:'m2',volume:2,valor:2},{tipoMedida:'linear',volume:70,quantidade:0,linearTotalV744:true,valor:728},{tipoMedida:'granel',volume:3,valor:3}]});assert.deepEqual(p.itens.map(i=>i.tipoMedida),['m3','m2','linear','granel']);assert.equal(p.itens[2].quantidade,0);assert.equal(p.itens[2].linearTotalV744,true);assert.equal(p.total,734);});
test('receipt integrity is stable when Firestore sorts nested map keys',()=>{const data=createDeliveryReceiptV765({orderId,pedido:deliveryProjectionV765({cliente:'Cliente',itens:[{madeira:'Pinus',tipoMedida:'m3',volume:1,valor:100}]}),recipientName:'Recebedor',signatureImage:image,signedAt:Date.UTC(2026,10,15)});const reorder=v=>Array.isArray(v)?v.map(reorder):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().reverse().map(k=>[k,reorder(v[k])])):v;assert.equal(readDeliveryReceiptV765({status:'signed',receiptV765:reorder(data)}).hash,data.hash);});
test('a signed promissory note confirms only the released delivery of the matching order',async()=>{
 const s=setup(),order=s.records.get(orderPath),pricing=orderCommercialV767({...order,status:'confirmado'});
 const record={empresaId:company,orderId,document:{numeroPedido:'12345',snapshot:{cliente:{nome:order.cliente},total:pricing.totalCents,produtos:orderPromissoriaItems(order,pricing)}}};
 const signed={signedAt:1000,signature:image,parcela:{numero:2}};
 assert.deepEqual(await promissoriaDelivery(s.db,record,{}),{canConfirm:true});
 assert.equal(await s.db.runTransaction(tx=>promissoriaDelivery(s.db,record,{},ref=>tx.get(ref),{tx,now:2000})),null);
 order.status='confirmado';assert.equal(await promissoriaDelivery(s.db,record,signed),null);
 order.status='entregue';order.itens[0].quantidade=9;
 assert.equal(await promissoriaDelivery(s.db,record,signed),null);assert.equal(s.writes.length,0);
 order.itens[0].quantidade=10;
 assert.deepEqual(await promissoriaDelivery(s.db,record,signed),{canConfirm:true});
 const confirm=now=>s.db.runTransaction(tx=>promissoriaDelivery(s.db,record,signed,ref=>tx.get(ref),{tx,now}));
 assert.deepEqual(await confirm(2000),{confirmedAt:2000});
 assert.deepEqual(await confirm(3000),{confirmedAt:2000});
 assert.equal(s.records.get(orderPath).assinaturaMetodo,'confirmacao_entrega_promissoria');
 assert.deepEqual(s.writes,[invitePath,orderPath]);
 const {receipt}=await s.c.previewDelivery({db:s.db,token});
 assert.equal(receipt.signatureImage,image);
 assert.equal(receipt.signedAt,2000);
 assert.deepEqual(receipt.signatureSource,{type:'promissoria',signedAt:1000,number:'12345',installment:2});
});
test('mark delivered releases the promissory receipt without generating a separate link',async()=>{
 const s=setup();
 const order=s.records.get(orderPath);
 order.status='confirmado';delete order.assinaturaStatus;
 s.records.delete(invitePath);s.records.delete(tokenPath);
 const mark={db:s.db,key,uid:'owner',empresaId:company,orderId,siteUrl:'https://preview.example'};
 const result=await s.c.markDelivered(mark);
 assert(result.entregueEm>0);assert.equal(result.link,undefined);
 assert.equal(s.records.get(orderPath).status,'entregue');
 assert.equal(s.records.get(invitePath).status,'pending');
 assert(!Object.hasOwn(s.records.get(invitePath),'tokenCipher'));
 assert.deepEqual(s.writes,[invitePath,orderPath]);
 const repeated=await s.c.markDelivered(mark);
 assert.equal(repeated.entregueEm,result.entregueEm);
 assert.equal(s.writes.length,2);
 const pricing=orderCommercialV767({...order,status:'confirmado'});
 const record={empresaId:company,orderId,document:{snapshot:{cliente:{nome:order.cliente},total:pricing.totalCents,produtos:orderPromissoriaItems(order,pricing)}}};
 assert.deepEqual(await promissoriaDelivery(s.db,record,{}),{canConfirm:true});
});
test('unrecoverable legacy cipher gets a reusable read-only link without re-signing, changing original invitation or order',async()=>{
 const s=setup();await sign(s);s.records.get(invitePath).tokenCipher='old-unrecoverable-cipher';const orderBefore=JSON.stringify(s.records.get(orderPath)),oldIndex=JSON.stringify(s.records.get(tokenPath)),invBefore={...s.records.get(invitePath)},count=s.writes.length;
 const result=await s.c.receiptLinkV765({db:s.db,key,uid:'owner',orderId,siteUrl:'https://preview.example'}),newToken=new URL(result.link).searchParams.get('assinar');assert.notEqual(newToken,token);assert.match(newToken,/^[A-Za-z0-9_-]{43}$/);const newIndex='sm2_entrega_tokens/'+createHash('sha256').update(newToken).digest('hex');assert.equal(s.records.get(newIndex).receiptOnly,true);assert.equal(s.records.get(invitePath).tokenCipher,invBefore.tokenCipher);assert.equal(s.records.get(invitePath).signedAt,invBefore.signedAt);assert.equal(JSON.stringify(s.records.get(orderPath)),orderBefore);assert.equal(JSON.stringify(s.records.get(tokenPath)),oldIndex);
 const preview=await s.c.previewDelivery({db:s.db,token:newToken});assert.equal(preview.alreadySigned,true);assert.equal(preview.receipt.preservedAtSignature,true);assert.equal(preview.receipt.signatureImage,image);
 assert.equal(typeof s.c.signDelivery,'undefined');
 const after=s.writes.length;assert.equal(after,count+2);const second=await s.c.receiptLinkV765({db:s.db,key,uid:'owner',orderId,siteUrl:'https://preview.example'});assert.equal(second.link,result.link);assert.equal(s.writes.length,after);
});
test('legacy signature with missing cipher or missing index recovers without inventing a historical snapshot',async()=>{
 for(const kind of ['missing-cipher','missing-index']){const s=setup();s.records.get(invitePath).status='signed';s.records.get(invitePath).signedName='Antigo';s.records.get(invitePath).signedAt=Date.UTC(2026,10,1);Object.assign(s.records.get(orderPath),{assinaturaStatus:'assinado',assinaturaImagem:image});if(kind==='missing-cipher')delete s.records.get(invitePath).tokenCipher;else s.records.delete(tokenPath);
 const before=JSON.stringify(s.records.get(orderPath)),result=await s.c.receiptLinkV765({db:s.db,key,uid:'owner',orderId,siteUrl:'https://preview.example'}),newToken=new URL(result.link).searchParams.get('assinar'),preview=await s.c.previewDelivery({db:s.db,token:newToken});assert.equal(preview.receipt.preservedAtSignature,false);assert.equal(preview.receipt.recipientName,'Antigo');assert(!s.records.get(invitePath).receiptV765);assert.equal(JSON.stringify(s.records.get(orderPath)),before);}
});
test('fallback cannot manufacture a signature for unsigned or missing-evidence orders',async()=>{
 const s=setup();delete s.records.get(invitePath).tokenCipher;await assert.rejects(()=>s.c.receiptLinkV765({db:s.db,key,uid:'owner',orderId,siteUrl:'https://preview.example'}),/ainda não/);assert.equal(s.writes.length,0);
 s.records.get(invitePath).status='signed';await assert.rejects(()=>s.c.receiptLinkV765({db:s.db,key,uid:'owner',orderId,siteUrl:'https://preview.example'}),/sem assinatura/);assert.equal(s.writes.length,0);
});

test('marking delivered enforces orders write, current company and active plan before any writes',async()=>{
 {
  for(const denied of ['read-only','no-orders','inactive','other-company','blocked-plan']){
   const s=setup();
   const member={ativo:true,empresaId:company,papel:'employee',permissionsVersion:2,permissoes:{orders:{read:true,write:true}}};
   if(denied==='read-only')member.permissoes.orders.write=false;
   if(denied==='no-orders')member.permissoes={};
   if(denied==='inactive')member.ativo=false;
   if(denied==='other-company'){member.empresaId='other';s.records.set('empresas/other',{ownerUid:'worker'});}
   s.records.set('membros/worker',member);
   if(denied==='blocked-plan')s.records.set(`empresas/${company}/acesso/plano`,{enabled:true,endsAt:1,graceEndsAt:1+5*86400000,consultEndsAt:1+35*86400000});
   await assert.rejects(()=>s.c.markDelivered({db:s.db,key,uid:'worker',empresaId:company,orderId,siteUrl:'https://preview.example'}));
   assert.equal(s.writes.length,0,denied);
  }
 }
 const s=setup();s.records.set('membros/worker',{ativo:true,empresaId:company,papel:'employee',permissionsVersion:2,permissoes:{orders:{read:true,write:true}}});
 const result=await s.c.markDelivered({db:s.db,key,uid:'worker',empresaId:company,orderId,siteUrl:'https://preview.example'});
 assert.equal(result.link,undefined);assert.equal(s.records.get(orderPath).status,'entregue');
});

test('delivery uses the signed promissory note and shares only a read-only receipt afterward',async()=>{
 const s=setup();s.records.delete(invitePath);s.records.delete(tokenPath);
 const order=s.records.get(orderPath);order.status='confirmado';delete order.assinaturaStatus;
 await s.c.markDelivered({db:s.db,uid:'owner',empresaId:company,orderId});
 assert(![...s.records.keys()].some(path=>path.startsWith('sm2_entrega_tokens/')));
 const released=s.records.get(orderPath),pricing=orderCommercialV767({...released,status:'confirmado'});
 const record={empresaId:company,orderId,document:{numeroPedido:'999',snapshot:{cliente:{nome:released.cliente},total:pricing.totalCents,produtos:orderPromissoriaItems(released,pricing)}}};
 await s.db.runTransaction(tx=>promissoriaDelivery(s.db,record,{signedAt:1234,signature:image,parcela:{numero:1}},ref=>tx.get(ref),{tx,now:2345}));
 assert.equal(s.records.get(orderPath).assinaturaMetodo,'confirmacao_entrega_promissoria');
 const link=await s.c.receiptLinkV765({db:s.db,key,uid:'owner',orderId,siteUrl:'https://preview.example'});
 const receiptToken=new URL(link.link).searchParams.get('assinar'),before=s.writes.length;
 const result=await s.c.previewDelivery({db:s.db,token:receiptToken});
 assert.equal(result.alreadySigned,true);assert.equal(result.receipt.signatureSource.type,'promissoria');
 assert.equal(result.receipt.signatureImage,image);assert.equal(s.writes.length,before);
 for(const [path,index] of s.records)if(path.startsWith('sm2_entrega_tokens/'))assert.equal(index.receiptOnly,true);
});
