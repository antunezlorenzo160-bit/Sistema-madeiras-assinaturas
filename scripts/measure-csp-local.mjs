// Local loopback only. No real Auth, payment, Firebase, credentials or production headers.
import http from 'node:http';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createRequire} from 'node:module';
import {resolve,extname} from 'node:path';
import {functionsOf,templateOf,sha256,scriptsOf} from './lib/html-security-audit.mjs';
const require=createRequire(import.meta.url),{chromium}=require(process.env.SM_AUDIT_PLAYWRIGHT||'playwright-core');
const publicRoot=resolve(process.argv[2]||'public'),output=resolve(process.argv[3]||'review/a6-csp-local');mkdirSync(output,{recursive:true});
const html=readFileSync(resolve(publicRoot,'index.html'),'utf8'),app=templateOf(html),fns=functionsOf(app);
const proposal=JSON.parse(readFileSync(new URL('../docs/security/csp-report-only-proposal.json',import.meta.url),'utf8'));
const payloads=['<script>window.__a6Injected=1</script>','<img src=x onerror="window.__a6Injected=1">',`');window.__a6Injected=1;//`,`" autofocus onfocus="window.__a6Injected=1`,'</textarea><svg onload="window.__a6Injected=1">'];
// Execute actual stock renderer in Chromium, not a rewritten copy of its output.
const fixture=`<!doctype html><meta charset="utf-8"><style>body{font:16px sans-serif}</style><div id="stock"></div><div id="fields"></div><script>
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let estoquePlanilhaAtivo='estoque1';const planedStockMatchesV992=()=>true;
${fns.get('renderPlanedStockV992')}
${fns.get('purchasePaymentFieldsV757')}
const payloads=${JSON.stringify(payloads).replaceAll('<','\\u003c')};
window.__a6Clicks=[];
window.abrirPecasLinhaV224=(...args)=>window.__a6Clicks.push(args);
const root=document.getElementById('stock');
for(const id of payloads){const host=document.createElement('section');root.append(host);renderPlanedStockV992(host,host,[{id,madeira:id,quantidade:1,volume:1,espessura:5,largura:12,comprimento:4}],'Estoque 1');host.querySelector('[data-planed-entry-id]').click();}
document.getElementById('fields').innerHTML=payloads.map(purchasePaymentFieldsV757).join('');
window.__a6Done=true;
</script>`;
let reports=[],active='compatibility';const externalAttempts=[];
const server=http.createServer((req,res)=>{
 if(req.url.startsWith('/__a6-csp-report?policy=')){
  const policy=new URL(req.url,'http://localhost').searchParams.get('policy');
  if(!['compatibility','migrationDiagnostic'].includes(policy)){res.writeHead(400);res.end();return;}
  let body='';req.on('data',chunk=>{body+=chunk;if(body.length>65536)req.destroy();});req.on('end',()=>{try{const r=JSON.parse(body)['csp-report'];reports.push({policy,directive:r['effective-directive'],blocked:r['blocked-uri'],disposition:r.disposition,document:new URL(r['document-uri']).pathname});}catch{}res.writeHead(204);res.end();});return;
 }
 res.setHeader(proposal.header,proposal[active]+'; report-uri /__a6-csp-report?policy='+active);res.setHeader('Cache-Control','no-store');
 if(req.url==='/fixture'){res.setHeader('Content-Type','text/html; charset=utf-8');res.end(fixture);return;}
 const path=new URL(req.url,'http://localhost').pathname;const target=resolve(publicRoot,'.'+(path==='/'?'/index.html':path));if(!target.startsWith(publicRoot+'/')){res.writeHead(403);res.end();return;}
 try{const data=readFileSync(target);res.setHeader('Content-Type',extname(target)==='.mjs'?'text/javascript':extname(target)==='.html'?'text/html':'text/plain');res.end(data);}catch{res.writeHead(404);res.end();}
});
await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok);});
const origin='http://127.0.0.1:'+server.address().port;let browser;
try{
 browser=await chromium.launch({executablePath:process.env.SM_AUDIT_CHROMIUM||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const runs=[];
 for(const policy of ['compatibility','migrationDiagnostic']){
  active=policy;const context=await browser.newContext({serviceWorkers:'block'});
  await context.route('**/*',async route=>{if(route.request().url().startsWith(origin+'/'))return route.continue();externalAttempts.push({policy,origin:new URL(route.request().url()).origin});return route.abort();});
  const page=await context.newPage();
  await page.goto(origin+'/fixture');await page.waitForFunction(()=>window.__a6Done===true);await page.waitForTimeout(350);
  const result=await page.evaluate(()=>({executed:window.__a6Done===true,injected:window.__a6Injected===1,clicks:window.__a6Clicks,unexpected:document.querySelectorAll('[onerror],[onfocus],[autofocus],svg[onload],img[src=x]').length}));
  if(!result.executed||result.injected||result.unexpected||result.clicks.length!==payloads.length||result.clicks.some((args,i)=>args[2]!==payloads[i]))throw Error('Local XSS/control failure');
  await page.goto(origin+'/');await page.waitForTimeout(500);const title=await page.title();
  runs.push({policy,fixture:result,mainLoginLoaded:title,scope:'local login boot with external SDK requests blocked, plus real extracted planed renderer and payment-field builder; no real login or full authenticated app'});
  await context.close();
 }
 const count={};for(const r of reports){const key=r.policy+'/'+r.document+'/'+r.directive+'/'+r.blocked;count[key]=(count[key]||0)+1;}
 const result={browser:await browser.version(),artifactSha256:sha256(html),generatedAt:new Date().toISOString(),header:proposal.header,reportOnly:true,productionModified:false,runs,reports,counts:count,externalAttempts,staticInline:{outer:scriptsOf(html).length,app:scriptsOf(app).length,appStyleTags:(app.match(/<style\b/g)||[]).length,inlineEventAttributes:(app.match(/\bon(?:click|change|input|keydown)\s*=/g)||[]).length},limitations:proposal.limitations};
 writeFileSync(resolve(output,'measurement.json'),JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify({runs:runs.length,reportCount:reports.length,counts:count,externalRequestsBlocked:externalAttempts.length}));
}finally{await browser?.close();await new Promise(ok=>server.close(ok));}
