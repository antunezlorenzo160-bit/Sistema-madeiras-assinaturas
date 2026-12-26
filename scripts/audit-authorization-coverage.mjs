// Read-only inventory. References found by imports/titles are not a full proof of coverage.
import {readFileSync,readdirSync} from 'node:fs';
import {authorizationCases} from '../tests/fixtures/authorization-cases.mjs';
const root=new URL('../',import.meta.url),read=path=>readFileSync(new URL(path,root),'utf8');
const inventory=JSON.parse(read('docs/reviews/pr12-a3-handler-policy.json'));
const files=readdirSync(new URL('tests/',root)).filter(name=>name.endsWith('.test.mjs')).map(name=>({path:'tests/'+name,source:read('tests/'+name)}));
const infrastructure=new Set(['platform-auth.mjs','public-rate-limit.mjs','authenticated-rate-limit.mjs','business-rate-limit.mjs','employee-rules.mjs','finance-context.mjs','company-session.mjs']);
const roleWords=/permission|tenant|owner|foreign|inactive|billing|employee|authoriz|read.only|readonly|suspend|company|member|role/i;
const writeControls=new Set(['company-finance|save','company-cash-book|opening','company-cash-book|movement','company-stock-purchase|confirm','company-initial-stock|confirm','company-initial-debt|confirm','company-opening-stock-cost|save','company-profit-policy|save','company-price-policy|save','company-crm|mutate.create','company-production|start','company-production|observation','company-public-quote|save','compartilhar-documento|create']);
function scenarios(row){
 const profiles=row.kind==='member'?['inactive']:row.kind==='binding'?['owner','writer','reader','none','wrong','pretender','foreign']:row.kind==='platform'?['owner','writer','reader','none','wrong','pretender','inactive','foreign']:row.kind==='owner'?['writer','reader','none','wrong','pretender','inactive']:row.kind==='area-write'?['reader','none','wrong','pretender','inactive']:['none','wrong','pretender','inactive'];
 if(row.foreign!==null)profiles.push('foreign');
 const allowedWrites=writeControls.has(row.handler+'|'+row.label)?['owner',...(['company-crm','company-production','compartilhar-documento'].includes(row.handler)?['writer']:[])]:[];
 const allowedReads=(row.kind==='area-read'&&['GET','context','clients','list','read','prepare-or-read','balance','operation'].includes(row.label))||row.kind==='member'?(row.kind==='member'?['owner','writer','reader','none','wrong','pretender']:['owner','writer','reader']):[];
 return {method:row.method,label:row.label,areasInWriterReaderFixture:row.areas||'all areas for owner-only employee fixtures',policyKind:row.kind,negative:profiles.map(actor=>({actor,status:row.kind==='binding'?409:actor==='foreign'?row.foreign??403:403})),allowedWriteControls:allowedWrites,allowedReadControls:allowedReads,foreignCase:row.foreign===null?'not tested in this request; implicit tenant examples are separate':row.foreign,unprovenHappyPath:!allowedWrites.length&&!allowedReads.length};
}
const routes=inventory.routes.map(route=>{
 const source=read('Netlify/Funtions/'+route.handler+'.mjs'),libs=[...source.matchAll(/from '\.\/lib\/([^']+)'/g)].map(m=>m[1]).filter(n=>!infrastructure.has(n));
 const existing=files.filter(f=>!f.path.includes('authorization-role-matrix')).flatMap(file=>{
  const direct=file.source.includes('../Netlify/Funtions/'+route.handler+'.mjs'),matches=libs.filter(lib=>file.source.includes('../Netlify/Funtions/lib/'+lib));
  if(!direct&&!matches.length)return [];
  return [{file:file.path,reference:direct?'direct handler reference':'helper import only',helpers:matches,authorizationRelatedTitles:[...file.source.matchAll(/test\(\s*['"]([^'"\n]*)['"]/g)].map(m=>m[1]).filter(title=>roleWords.test(title)),limit:'import/title inventory, not a role-by-action proof'}];
 });
 const cases=authorizationCases.filter(row=>row.handler===route.handler).map(scenarios);
 return {handler:route.handler,newMatrix:cases.length?'direct dispatcher + real shared auth/business checks; Auth transport/Firestore simulated':'not added to this matrix',newScenarios:cases,existingReferences:existing,remaining:cases.length?['not every allowed action has a positive happy-path control','not every permission subset, plan phase, legacy-role fallback or data state is enumerated','real Auth/IAM, published rules and hosted behavior are unproven']:['role coverage remains previous targeted references only, or public-token/provider model; no new proof here']};
});
const negativeCount=routes.reduce((sum,r)=>sum+r.newScenarios.reduce((n,c)=>n+c.negative.length,0),0);
process.stdout.write(JSON.stringify({baseCommit:'b569f165d77403edd9756e83b1f87901c4551bad',baseTree:'57b763e7943f278df455bf850fbddace31702c3e',scope:'test-only authorization matrix; no runtime or rules change',summary:{httpRoutes:routes.length,newHandlers:routes.filter(r=>r.newScenarios.length).length,newScenarioTemplates:authorizationCases.length,newDeniedRequests:negativeCount},newTest:'tests/authorization-role-matrix.test.mjs',routes,nonHttp:'assinatura-imagem is a PNG helper, not a role-protected HTTP handler'},null,2)+'\n');
