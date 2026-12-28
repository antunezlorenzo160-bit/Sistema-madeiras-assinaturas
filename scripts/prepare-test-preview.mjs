import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {parseExpressionAt} from 'acorn';
export const TEST_PROJECT='sistema-de-madeiras-teste';
export const TEST_SITE='4052d628-fe08-429b-a457-a69eeb3dc24d';
export const REVIEWED_COMMIT='3dd7bc2618b02d85583986018e1af10073281d07';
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
 const title='Prévia TESTE — blocos 1–3 — '+REVIEWED_COMMIT.slice(0,7);
 const updateTitle=text=>text.replace(/<title>[^<]*<\/title>/i,'<title>'+title+'</title>');
 app=updateTitle(app);prefix=updateTitle(prefix);
 const result=prefix+JSON.stringify(app).replaceAll('</','<\\/')+suffix;
 if(result.includes('estoque-madeiras-cc4d7'))throw Error('Configuração de produção permaneceu no HTML.');
 return result;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const config=JSON.parse(readFileSync(process.argv[2],'utf8'));
 const file=new URL('../public/index.html',import.meta.url);
 const next=prepareTestHtml(readFileSync(file,'utf8'),config);
 writeFileSync(file,next);
 console.log('Configuração pública aplicada apenas ao projeto '+TEST_PROJECT+'. Build ainda será executado.');
}
