import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash, createHmac } from 'node:crypto';
import {deliveryProjectionV765,deliveryDigestV765} from '../Netlify/Funtions/lib/delivery-receipt.mjs';
// Exercise the real handler with in-memory Firestore and auth services only.
let source=readFileSync(new URL('../Netlify/Funtions/assinatura-entrega.mjs',import.meta.url),'utf8');
source=source.replace(/from '(\.[^']+)'/g,(_,path)=>'from '+JSON.stringify(new URL('../Netlify/Funtions/'+path,import.meta.url).href));
source=source.replace(/^import .* from 'firebase-admin\/.*';\n/gm,'');
source=source.replace(/function services\(\) \{[\s\S]*?\n\}\n\nfunction digest/, 'function services(){return globalThis.signatureTestServices;}\n\nfunction digest');
const {default:handler}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const fixture=JSON.parse(readFileSync(new URL('fixtures/assinatura-teste.json',import.meta.url),'utf8'));
const token='a'.repeat(43), inviteId='invite', key=Buffer.alloc(32,7);
const hash=s=>createHash('sha256').update(s).digest('hex');
const paths={token:'sm2_entrega_tokens/'+hash(token),invite:'empresas/company/dados/sm2_entrega_assinaturas/registros/invite',order:'empresas/company/dados/sm2_orcamentos_guardados/registros/order'};
function setup(){
 const records=new Map([[paths.token,{empresaId:'company',inviteId,status:'pending'}],[paths.invite,{empresaId:'company',orderId:'order',status:'pending',codeHash:createHmac('sha256',key).update('invite:12345678').digest('hex')}],[paths.order,{status:'entregue'}]]);
 const snap=path=>({exists:records.has(path),data:()=>records.get(path)});
 const db={doc:path=>({path,get:async()=>snap(path)}),runTransaction:async fn=>{
  const changes=[];const result=await fn({get:async ref=>snap(ref.path),update:(ref,data)=>changes.push([ref.path,data])});
  for(const [path,data]of changes)records.set(path,{...records.get(path),...data});return result;
 }};
 globalThis.signatureTestServices={db,key,auth:{}};return records;
}
const submit=async overrides=>handler(new Request('http://local.test',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...fixture,previewHash:deliveryDigestV765(deliveryProjectionV765({status:'entregue'})),...overrides})}));
test('retired standalone create and sign return 410 without authentication, services or writes',async()=>{
 for(const action of ['create','sign']){
  const records=setup(),before=JSON.stringify([...records]);
  globalThis.signatureTestServices=undefined;
  const response=await submit({action});assert.equal(response.status,410);assert.match((await response.json()).error,/promissória/);
  assert.equal(JSON.stringify([...records]),before);
 }
});
test('old pending link directs recipient to the promissory note without exposing the order',async()=>{
 const records=setup(),before=JSON.stringify([...records]);const response=await submit({action:'preview'});
 assert.equal(response.status,410);const data=await response.json();assert.match(data.error,/promissória/);assert.equal(data.pedido,undefined);
 assert.equal(JSON.stringify([...records]),before);
});
