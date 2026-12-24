import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fakeCrmDb,fixtureCrmSeed} from './fixtures/crm-db.mjs';
import {PlatformError} from '../Netlify/Funtions/lib/platform.mjs';
let source=readFileSync(new URL('../Netlify/Funtions/compartilhar-documento.mjs',import.meta.url),'utf8');
source=source.replace(/^import .* from '\.\/lib\/platform-auth.mjs';$/m,`const PlatformError=globalThis.__shareTestError;
const authenticate=async req=>{const uid=(req.headers.get('authorization')||'').replace(/^Bearer /,'');if(!['owner','reader','foreign','disabled'].includes(uid))throw new PlatformError(401,'Sessão inválida.');return {db:globalThis.__shareTestDb,uid,emailVerified:true};};
const serverDb=()=>globalThis.__shareTestDb;
const json=(status,data)=>new Response(JSON.stringify(data),{status});
const failure=e=>json(e.status||500,{error:e.status?e.message:'Falha interna'});`);
source=source.replace(/^import .* from '\.\/lib\/finance-context.mjs';$/m,'const FINANCE_PREVIEW=true;');
source=source.replace(/from '(\.[^']+)'/g,(_,path)=>'from '+JSON.stringify(new URL('../Netlify/Funtions/'+path,import.meta.url).href));
globalThis.__shareTestError=PlatformError;
const {default:handler}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
function setup(){const s=fakeCrmDb(fixtureCrmSeed());globalThis.__shareTestDb=s.db;s.records.get('empresas/tenant').nome='Empresa gravada';s.records.set('membros/disabled',{empresaId:'tenant',ativo:false,papel:'admin'});s.records.set('empresas/tenant/dados/sm2_orcamentos_guardados/registros/saved',{status:'pendente',cliente:'Cliente gravado',itens:[{madeira:'Pinus',tipoMedida:'unidade',quantidade:2,volume:2,valor:100}]});return s;}
const document={tipo:'orcamento-salvo',source:{orderId:'saved',revision:0},nome:'FALSO',cliente:'FALSO',itens:[{produto:'FALSO',volume:'999 m³'}],totais:[{rotulo:'FALSO',valor:'R$ 1,00'}]};
const call=(uid,input)=>handler(new Request('https://test.invalid/.netlify/functions/compartilhar-documento',{method:'POST',headers:{'content-type':'application/json',...(uid?{authorization:'Bearer '+uid}:{})},body:JSON.stringify(input)}));
test('actual sharing handler rejects missing token, reader, disabled membership and another tenant without writes',async()=>{
 const s=setup();for(const [uid,status]of [[null,401],['reader',403],['disabled',403],['foreign',409]]){const before=JSON.stringify([...s.records]);assert.equal((await call(uid,{action:'create',document})).status,status);assert.equal(JSON.stringify([...s.records]),before);}assert.equal(s.writes.length,0);
});
test('actual handler creates an atomic server-derived snapshot; public token reads it and expiry is enforced',async()=>{
 const s=setup(),response=await call('owner',{action:'create',document});assert.equal(response.status,200);const result=await response.json();assert.equal(result.empresaId,'tenant');assert.equal(s.writes.length,1);
 const saved=s.records.get(s.writes[0]);assert.equal(saved.verifiedSource,true);assert.equal(saved.document.nome,'Empresa gravada');assert.equal(saved.document.cliente,'Cliente gravado');assert.doesNotMatch(JSON.stringify(saved.document),/FALSO|999/);
 const publicView=await call(null,{action:'view',token:result.token});assert.equal(publicView.status,200);assert.deepEqual((await publicView.json()).document,saved.document);
 saved.expiresAt=Date.now()-1;assert.equal((await call(null,{action:'view',token:result.token})).status,404);
});
test('actual handler revalidates membership inside transaction and never publishes an unsaved payload',async()=>{
 const s=setup();assert.equal((await call('owner',{action:'create',document:{...document,source:undefined}})).status,409);assert.equal(s.writes.length,0);
 s.db.before=()=>{s.records.get('membros/owner').ativo=false;};assert.equal((await call('owner',{action:'create',document})).status,403);assert.equal(s.writes.length,0);
});

test('enabled public traffic guard rejects excess views while leaving the shared document intact',async()=>{
 const s=setup(),created=await call('owner',{action:'create',document}),{token}=await created.json(),keys=['PUBLIC_RATE_LIMIT_ENABLED','PUBLIC_RATE_LIMIT_TRUST_NETLIFY_IP','PUBLIC_RATE_LIMIT_SECRET'],old=keys.map(k=>process.env[k]),originalNow=Date.now,fixed=Date.now();
 try{Date.now=()=>fixed;process.env.PUBLIC_RATE_LIMIT_ENABLED='true';process.env.PUBLIC_RATE_LIMIT_TRUST_NETLIFY_IP='true';process.env.PUBLIC_RATE_LIMIT_SECRET='test-only-public-limit-handler-key';
 const view=()=>handler(new Request('https://test.invalid/.netlify/functions/compartilhar-documento',{method:'POST',headers:{'content-type':'application/json','x-nf-client-connection-ip':'192.0.2.4'},body:JSON.stringify({action:'view',token})}));
 for(let n=0;n<120;n++)assert.equal((await view()).status,200);assert.equal((await view()).status,429);const stored=[...s.records].filter(([key])=>key.startsWith('documentosCompartilhadosPrevia/'));assert.equal(stored.length,1);assert.equal(stored[0][1].document.cliente,'Cliente gravado');assert(s.writes.every(key=>key.startsWith('documentosCompartilhadosPrevia/')||key.startsWith('limitesPublicosV1032/')));
 }finally{Date.now=originalNow;keys.forEach((k,i)=>old[i]===undefined?delete process.env[k]:process.env[k]=old[i]);}
});
