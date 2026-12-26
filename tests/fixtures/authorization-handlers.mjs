import {readFileSync} from 'node:fs';
import {EMPLOYEE_AREAS} from '../../public/employee-permissions.mjs';
import {authorizationDb} from './authorization-db.mjs';
export const auditNow=Date.UTC(2026,11,24,12),auditId='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',auditOp='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',auditLine='cccccccc-cccc-4ccc-8ccc-cccccccccccc';
export const authMatrixState={fixture:null,uid:'owner',network:0,verification:0};globalThis.__authorizationMatrix=authMatrixState;
const root=new URL('../../Netlify/Funtions/',import.meta.url);
const rewrite=(source,url)=>source.replace(/from '(\.[^']+)'/g,(_,path)=>'from '+JSON.stringify(new URL(path,url).href));
const authUrl=new URL('lib/platform-auth.mjs',root);
let authSource=readFileSync(authUrl,'utf8').replace(/^import .* from 'firebase-admin\/app';$/m,'const cert=()=>({}),getApps=()=>[{}],initializeApp=()=>{};')
 .replace(/^import .* from 'firebase-admin\/firestore';$/m,'const getFirestore=()=>globalThis.__authorizationMatrix.fixture.db;')
 .replace(/^import .* from 'firebase-admin\/auth';$/m,`const getAuth=()=>({verifyIdToken:async(token,checkRevoked)=>{
 if(checkRevoked!==true)throw Error('Revocation check lost');globalThis.__authorizationMatrix.verification++;
 if(token!==globalThis.__authorizationMatrix.uid)throw Object.assign(Error('bad token'),{code:'auth/id-token-revoked'});
 return {uid:token,email:token+'@authorization-audit.invalid',email_verified:true,auth_time:Math.floor(Date.now()/1000)};
 }});`);
authSource=rewrite(authSource,authUrl);const authModule='data:text/javascript;base64,'+Buffer.from(authSource).toString('base64');
export const authorizationSharedAuthModule=authModule;
const cache=new Map();
export async function authorizationHandler(name){
 if(cache.has(name))return cache.get(name);
 const url=new URL(name+'.mjs',root);let source=readFileSync(url,'utf8');
 source=source.replaceAll("'./lib/platform-auth.mjs'",JSON.stringify(authModule))
  .replace(/^import .* from 'firebase-admin\/app';$/m,'const getApp=()=>({options:{credential:{getAccessToken:async()=>({access_token:"synthetic-fingerprint-only"})}}});')
  .replace(/^import .* from 'firebase-admin\/auth';$/m,'const getAuth=()=>({});')
  .replace(/^import .* from '\.\/lib\/employee-rules.mjs';$/m,'const requireEmployeeRules=async()=>{};const employeeRulesReady=async()=>true;');
 source=rewrite(source,url);const handler=(await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))).default;cache.set(name,handler);return handler;
}
export function authorizationFixture(areas=null){
 const permissions=write=>Object.fromEntries((areas||Object.keys(EMPLOYEE_AREAS)).map(area=>[area,{read:true,write}]));
 const member=(uid,extra)=>['membros/'+uid,{empresaId:'tenant',ativo:true,papel:'employee',permissionsVersion:2,nome:uid,permissoes:{},...extra}];
 const data=[['empresas/tenant',{ownerUid:'owner',nome:'Empresa A fictícia'}],['empresas/other',{ownerUid:'foreign',nome:'Empresa B fictícia'}],member('owner',{}),member('writer',{permissoes:permissions(true)}),member('reader',{permissoes:permissions(false)}),member('none',{}),member('wrong',{permissoes:{[(areas||[]).includes('production')?'crm':'production']:{read:true,write:true}}}),member('pretender',{papel:'admin'}),member('inactive',{ativo:false}),member('foreign',{empresaId:'other',papel:'admin'}),
  ['plataforma_admin/pdf_watermark',{widthMm:180,opacity:0.04,image:''}],
  ['empresas/tenant/dados/sm2_madeiras/registros/wood',{nome:'Pinus fictício',tipoCadastro:'m3',preco:100}],
  ['empresas/tenant/dados/sm2_clientes/registros/client',{nome:'Cliente fictício A',telefone:'49999990000'}],
  ['empresas/tenant/dados/sm2_orcamentos_guardados/registros/order-a',{status:'confirmado',excluido:false,cliente:'SENTINELA_EMPRESA_A',telefone:'49999990000',atualizadoEm:1,criadoEm:1,itens:[{tipoMedida:'m3',quantidade:1,espessura:5,largura:12,comprimento:4,volume:0.024,valor:100}]}],
  ['empresas/other/dados/sm2_orcamentos_guardados/registros/order-b',{status:'confirmado',cliente:'SENTINELA_EMPRESA_B',atualizadoEm:1,itens:[]}],
  ['empresas/tenant/dados/sm2_sync_status/registros/orcamento_schema_v704',{version:1}],['empresas/other/dados/sm2_sync_status/registros/orcamento_schema_v704',{version:1}]
 ];
 const fixture=authorizationDb(data);authMatrixState.fixture=fixture;return fixture;
}
export function authorizationEnvironment(t){
 const values={FIREBASE_SERVICE_ACCOUNT_JSON:JSON.stringify({project_id:'estoque-madeiras-cc4d7'}),PLATFORM_ADMIN_UID:'platform-audit',BUSINESS_RATE_LIMIT_ENABLED:'false',AUTH_RATE_LIMIT_ENABLED:'false',PUBLIC_RATE_LIMIT_ENABLED:'false',PAYMENT_WEBHOOK_RATE_LIMIT_ENABLED:'false'},old=Object.fromEntries(Object.keys(values).map(k=>[k,process.env[k]])),oldNow=Date.now,oldFetch=globalThis.fetch;
 Object.assign(process.env,values);Date.now=()=>auditNow;authMatrixState.network=0;globalThis.fetch=()=>{authMatrixState.network++;throw Error('No external service allowed in matrix tests');};
 t.after(()=>{for(const k in old)old[k]===undefined?delete process.env[k]:process.env[k]=old[k];Date.now=oldNow;globalThis.fetch=oldFetch;});
}
export async function authorizationCall(name,uid,input,{method='POST',query=''}={}){
 authMatrixState.uid=uid;const handler=await authorizationHandler(name);
 return handler(new Request('https://audit.invalid/'+name+query,{method,headers:{authorization:'Bearer '+uid,'content-type':'application/json'},...(method==='POST'?{body:JSON.stringify(input)}:{})}));
}
