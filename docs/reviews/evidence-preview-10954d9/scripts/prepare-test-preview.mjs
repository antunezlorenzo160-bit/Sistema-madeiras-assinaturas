import {readFileSync,writeFileSync,readdirSync,statSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {parseExpressionAt} from 'acorn';
export const TEST_PROJECT='sistema-de-madeiras-teste';
export const TEST_SITE='4052d628-fe08-429b-a457-a69eeb3dc24d';
export const REVIEWED_COMMIT='10954d970be3de0d2827180da5d6c6bd9c4c2dd6';
// Accept only the audited previous test source or this exact replacement.
export function validateExistingTestManifest(manifest){
 const sources=[REVIEWED_COMMIT,'0b9deaae236cdb1c667643d7fcdc723ae966f827','9339f8c547bb6c171768cfda6d8d24d5b9db34f7','c1abd2f941b72d2bc65446ffcb5f8154c6f5c33b','4665d07c330b4fb23b093a5d4c7ca4a72c8b8d34','39c6cf83a565b1bad922e33b381f3d5a9cc215a4','3a0173a20da9f4024f6286532eebc26b1c1f5c9f','3dd7bc2618b02d85583986018e1af10073281d07'];
 if(manifest?.projectId!==TEST_PROJECT||manifest?.siteId!==TEST_SITE||!sources.includes(manifest?.reviewedSourceCommit))throw Error('Manifesto fora do alvo fixo de teste.');
 return manifest;
}
export function validateTestConfig(input){
 if(!input||input.projectId!==TEST_PROJECT)throw Error('Projeto Firebase diferente do projeto de teste.');
 const config={apiKey:input.apiKey,authDomain:input.authDomain,projectId:input.projectId,storageBucket:input.storageBucket,messagingSenderId:input.messagingSenderId,appId:input.appId};
 if(typeof config.apiKey!=='string'||!/^AIza[A-Za-z0-9_-]{20,100}$/.test(config.apiKey))throw Error('API key pública ausente ou inválida.');
 if(config.authDomain!==TEST_PROJECT+'.firebaseapp.com')throw Error('Domínio Auth fora do projeto de teste.');
 if(![TEST_PROJECT+'.appspot.com',TEST_PROJECT+'.firebasestorage.app'].includes(config.storageBucket))throw Error('Bucket fora do projeto de teste.');
 if(!/^\d+$/.test(config.messagingSenderId||'')||!new RegExp('^1:'+config.messagingSenderId+':web:[a-zA-Z0-9]+$').test(config.appId||''))throw Error('Aplicativo Firebase inválido.');
 return config;
}
export function prepareTestHtml(html,input){
 const config=validateTestConfig(input),marker='const TEMPLATE=',start=html.indexOf(marker)+marker.length;
 if(start<marker.length||html[start]!=='"')throw Error('Template do sistema ausente.');
 const template=parseExpressionAt(html,start,{ecmaVersion:'latest'}),end=template.end;
 let app=JSON.parse(html.slice(start,end)),prefix=html.slice(0,start),suffix=html.slice(end);
 function replaceConfig(text,anchor){
  const at=text.indexOf(anchor);
  if(at<0||at!==text.lastIndexOf(anchor))throw Error('Configuração Firebase não é única: '+anchor);
  const begin=at+anchor.length,node=parseExpressionAt(text,begin,{ecmaVersion:'latest'});
  if(node.type!=='ObjectExpression')throw Error('Configuração Firebase não é objeto.');
  return text.slice(0,begin)+JSON.stringify(config)+text.slice(node.end);
 }
 app=replaceConfig(app,'const firebaseConfig = ');
 suffix=replaceConfig(suffix,'const config=');
 const title='Prévia TESTE — blocos 1–9 — '+REVIEWED_COMMIT.slice(0,7);
 const updateTitle=text=>text.replace(/<title>[^<]*<\/title>/i,'<title>'+title+'</title>');
 app=updateTitle(app);prefix=updateTitle(prefix);
 const result=prefix+JSON.stringify(app).replaceAll('</','<\\/')+suffix;
 if(result.includes('estoque-madeiras-cc4d7'))throw Error('Configuração de produção permaneceu no HTML.');
 return result;
}
export function prepareTestModule(text,input){
 const config=validateTestConfig(input);
 let cursor=0;
 while(true){
  const found=text.indexOf('initializeApp(',cursor);
  if(found<0)break;
  const call=parseExpressionAt(text,found,{ecmaVersion:'latest'}),node=call.arguments?.[0];
  if(!node){cursor=found+'initializeApp('.length;continue;}
  const begin=node.start,current=text.slice(begin,node.end);
  if(node.type==='ObjectExpression'&&current.includes('estoque-madeiras-cc4d7')){
   const next=JSON.stringify(config);text=text.slice(0,begin)+next+text.slice(node.end);cursor=begin+next.length;
  }else cursor=node.end;
 }
 if(text.includes('estoque-madeiras-cc4d7'))throw Error('Referência de produção inesperada em módulo público.');
 return text;
}
// Only the disposable test build calls this. Default serverDb stays production-only.
export function prepareTestServer(text){
 const productionGuard="if (account.project_id !== 'estoque-madeiras-cc4d7') throw new PlatformError(503,'Projeto do servidor inválido.');";
 const testGuard="if (account.project_id !== '"+TEST_PROJECT+"') throw new PlatformError(503,'Projeto do servidor inválido.');";
 if(text.includes(testGuard)&&!text.includes(productionGuard))return text;
 if(text.split(productionGuard).length!==2)throw Error('Guarda do projeto do servidor mudou; preparação de teste interrompida.');
 return text.replace(productionGuard,testGuard);
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const config=JSON.parse(readFileSync(process.argv[2],'utf8'));
 const file=new URL('../public/index.html',import.meta.url);
 const serverFile=new URL('../Netlify/Funtions/lib/platform-auth.mjs',import.meta.url);
 const plan=[[file,prepareTestHtml(readFileSync(file,'utf8'),config)],[serverFile,prepareTestServer(readFileSync(serverFile,'utf8'))]];
 function modules(dir){for(const name of readdirSync(dir)){const path=new URL(name,dir);if(statSync(path).isDirectory())modules(new URL(name+'/',dir));else if(/\.mjs$/.test(name))plan.push([path,prepareTestModule(readFileSync(path,'utf8'),config)]);}}
 modules(new URL('../public/',import.meta.url));
 for(const [path,text]of plan)writeFileSync(path,text);
 console.log('Configuração pública aplicada apenas ao projeto '+TEST_PROJECT+'. Build ainda será executado.');
}
