// Read-only diagnostic: public test page and one anonymous Firestore read per origin.
import {mkdirSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {parseExpressionAt} from 'acorn';
import {chromium} from 'playwright-core';
const project='sistema-de-madeiras-teste',site='4052d628-fe08-429b-a457-a69eeb3dc24d';
const urls=['https://madeiras-ensaio-auth-20261227.netlify.app/','https://6b3291ec336429f9e8aa9a05--madeiras-ensaio-auth-20261227.netlify.app/'];
const browser=await chromium.launch({headless:true}),results=[];
try{
 for(const url of urls){
  const result={origin:new URL(url).origin};
  const response=await fetch(url,{signal:AbortSignal.timeout(30000),cache:'no-store'}),html=await response.text();
  result.status=response.status;
  const mr=await fetch(new URL('sm-preview-version.json',url),{signal:AbortSignal.timeout(30000),cache:'no-store'});
  if(!mr.ok)throw Error('Test manifest unavailable: '+mr.status);
  const manifest=await mr.json();
  if(manifest.projectId!==project||manifest.siteId!==site)throw Error('Unexpected test target.');
  const backendResponse=await fetch(new URL('/.netlify/functions/company-session',url),{headers:{Authorization:'Bearer diagnostic-not-a-token'},cache:'no-store',signal:AbortSignal.timeout(30000)});
  const backendBody=await backendResponse.json();
  const knownConfigErrors={'Projeto do servidor inválido.':'server-project-mismatch','O servidor da plataforma ainda não foi configurado.':'server-not-configured','Configuração do servidor inválida.':'server-config-invalid'};
  result.backendProbe={status:backendResponse.status,classification:knownConfigErrors[backendBody.error]||(backendResponse.status===401?'invalid-token-rejected':'other-response'),sessionRequired:backendBody.sessionRequired===true};
  result.manifest={projectId:manifest.projectId,reviewedSourceCommit:manifest.reviewedSourceCommit,blocks:manifest.blocks||[],loginRevision:manifest.loginRevision||null,serverProjectId:manifest.serverProjectId||null,htmlSha256:manifest.htmlSha256};
  const blockMarkers=[[1,'MOVEMENT_HISTORY_V1035'],[2,'STOCK_SEARCH_SUMMARY_V1036'],[3,'budgetKindV1037'],[4,'stockChartCatalogV1038'],[5,'ORDERS_CONFIRMATION_V1039'],[6,'CALCULATOR_DESTINATION_V1040']];
  const templateStart=html.indexOf('const TEMPLATE=')+15,templateEnd=parseExpressionAt(html,templateStart,{ecmaVersion:'latest'}).end,template=JSON.parse(html.slice(templateStart,templateEnd));
  result.blocksInCode=blockMarkers.filter(([,marker])=>template.includes(marker)).map(([id])=>id);
  result.downloadedHtmlSha256=createHash('sha256').update(html).digest('hex');
  const start=html.indexOf('const TEMPLATE=')+15;
  if(start<15)throw Error('Test app template missing.');
  const end=parseExpressionAt(html,start,{ecmaVersion:'latest'}).end,app=JSON.parse(html.slice(start,end)),suffix=html.slice(end),match=/const config=\s*/.exec(suffix);
  if(!match)throw Error('Public Firebase config missing.');
  const at=match.index+match[0].length,config=JSON.parse(suffix.slice(at,parseExpressionAt(suffix,at,{ecmaVersion:'latest'}).end));
  if(config.projectId!==project)throw Error('Firebase project is not the test project.');
  const context=await browser.newContext(),page=await context.newPage(),network=[];
  page.on('requestfailed',request=>{const u=new URL(request.url());network.push({host:u.hostname,path:u.pathname,error:request.failure()?.errorText});});
  page.on('response',response=>{const u=new URL(response.url());if(response.status()>=400)network.push({host:u.hostname,path:u.pathname,status:response.status()});});
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:45000});
  result.title=await page.title();
  await page.waitForTimeout(2500);
  result.page={online:await page.evaluate(()=>navigator.onLine),status:await page.locator('#resultado').textContent().catch(()=>null)};
  result.anonymousProbe=await page.evaluate(async config=>{
   let db,app;const start=performance.now();
   try{
    const [apps,auth,fire]=await Promise.all([
     import('https://www.gstatic.com/firebasejs/12.2.1/firebase-app.js'),
     import('https://www.gstatic.com/firebasejs/12.2.1/firebase-auth.js'),
     import('https://www.gstatic.com/firebasejs/12.2.1/firebase-firestore.js')
    ]);
    app=apps.initializeApp(config,'codex-test-connection-probe');
    const a=auth.initializeAuth(app,{persistence:auth.inMemoryPersistence});
    await a.authStateReady();
    if(a.currentUser)throw Error('Probe must remain anonymous.');
    db=fire.initializeFirestore(app,{experimentalForceLongPolling:true,localCache:fire.memoryLocalCache()});
    try{
     await Promise.race([
      fire.getDocFromServer(fire.doc(db,'membros','codex-connectivity-probe-readonly')),
      new Promise((_,reject)=>setTimeout(()=>reject(Object.assign(Error('Probe timed out'),{code:'diagnostic-timeout'})),20000))
     ]);
     return {code:'unexpected-read-allowed',elapsedMs:Math.round(performance.now()-start)};
    }catch(error){return {code:error.code||error.name,message:String(error.message||error).slice(0,500),elapsedMs:Math.round(performance.now()-start)};}
    finally{await fire.terminate(db);await apps.deleteApp(app);}
   }catch(error){return {code:error.code||error.name,message:String(error.message||error).slice(0,500),elapsedMs:Math.round(performance.now()-start)};}
  },config);
  result.network=network;results.push(result);
  await context.close();
 }
}finally{await browser.close();mkdirSync('artifacts',{recursive:true});writeFileSync('artifacts/test-preview-connectivity.json',JSON.stringify(results,null,2));console.log('TEST_PREVIEW_CONNECTIVITY '+JSON.stringify(results));}
