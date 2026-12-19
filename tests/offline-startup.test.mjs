import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {applyOfflineBoot} from '../scripts/offline-boot.mjs';
const origin='https://preview.example',source=readFileSync(new URL('../public/sw.js',import.meta.url),'utf8');
function worker(stores=new Map(),revision=null){
 const handlers={};let online=true,status=200,claims=0,fetches=0,slow=false;const backgrounds=[],release=[];
 const key=r=>new URL(typeof r==='string'?r:r.url,origin).href;
 const caches={async match(request){for(const entries of stores.values()){const response=entries.get(key(request));if(response)return response.clone();}},async open(name){if(!stores.has(name))stores.set(name,new Map());const entries=stores.get(name);return {async match(r){return entries.get(key(r))?.clone()},async put(r,v){entries.set(key(r),v.clone())}}},async keys(){return [...stores.keys()]},async delete(k){return stores.delete(k)}};
 vm.runInNewContext(revision?source.replace(/const RELEASE = '[^']*';/,"const RELEASE = '"+revision+"';"):source,{self:{location:{origin},navigator:{get onLine(){return online}},clients:{async claim(){claims++}},async skipWaiting(){},addEventListener:(type,fn)=>handlers[type]=fn},caches,URL,Request,AbortController,setTimeout,clearTimeout,fetch:async r=>{fetches++;if(!online)throw Error('offline');if(slow)await new Promise(resolve=>release.push(resolve));return new Response('public-asset:'+key(r)+(revision?':'+revision:''),{status})}});
 async function lifecycle(type){let p;handlers[type]({waitUntil(v){p=v}});await p}
 async function fetchPath(path,mode='navigate',method='GET'){let p;handlers.fetch({request:{url:new URL(path,origin).href,method,mode},respondWith(v){p=v},waitUntil(v){backgrounds.push(v)}});return p}
 return {stores,lifecycle,fetchPath,handlers,slow(){slow=true},async finish(){release.splice(0).forEach(fn=>fn());await Promise.all(backgrounds)},offline(){online=false},online(){online=true},badNetwork(){status=503},get fetches(){return fetches},get claims(){return claims}};
}
test('a fresh worker prepares all assets and starts a new navigation with no open tab or network',async()=>{
 const w=worker();await w.lifecycle('install');await w.lifecycle('activate');assert.equal(w.claims,1);assert.equal(w.fetches,5);w.offline();for(const [path,mode] of [['/','navigate'],['/index.html','navigate'],['/?atualizacao=offline','navigate'],['/?revisao=de6521f7','navigate'],['/index.html?revisao=old&atualizacao=offline5','navigate'],['/toras.mjs','cors'],['https://www.gstatic.com/firebasejs/12.2.1/firebase-auth.js','cors']]){const response=await w.fetchPath(path,mode);assert.equal(response.status,200);assert.match(await response.text(),/public-asset/)}assert.equal(w.fetches,5);
});
test('API, signature and other private URLs never enter the shell cache',async()=>{
 const w=worker();await w.lifecycle('install');assert.equal(await w.fetchPath('/.netlify/functions/company-contract'),undefined);assert.equal(await w.fetchPath('/?assinatura=private'),undefined);assert.equal(await w.fetchPath('/?revisao=old&assinatura=private'),undefined);assert.equal(await w.fetchPath('/plataforma/'),undefined);assert.equal(await w.fetchPath('/', 'navigate','POST'),undefined);assert.equal([...w.stores.values()][0].size,5);
});
test('temporary server errors fall back to the saved shell',async()=>{const w=worker();await w.lifecycle('install');w.badNetwork();assert.equal((await w.fetchPath('/')).status,200)});
test('preparation repairs an evicted module and reports failure instead of a false ready state',async()=>{
 const w=worker();await w.lifecycle('install');const entries=[...w.stores.values()][0];entries.delete(origin+'/toras.mjs');let reply,p;
 w.handlers.message({data:{type:'SM_PREPARE_OFFLINE'},ports:[{postMessage:x=>reply=x}],waitUntil:x=>p=x});await p;assert.equal(reply.ok,true);assert.ok(entries.has(origin+'/toras.mjs'));
 entries.delete(origin+'/toras.mjs');w.offline();w.handlers.message({data:{type:'SM_PREPARE_OFFLINE'},ports:[{postMessage:x=>reply=x}],waitUntil:x=>p=x});await p;assert.equal(reply.ok,false);
});
test('boot script runs before Firebase and retains account verification and pending writes',()=>{
 const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8'),result=applyOfflineBoot(html);assert.ok(result.indexOf('<script id="offline-boot-v5">')<result.indexOf('<script type="module">'));assert.ok(result.includes('await window.__smPrepararArquivosOffline(tentarNovamente);'));assert.ok(result.includes('await lerVinculoOffline(uid);'));assert.equal(applyOfflineBoot(result),result);
});

test('online navigation waits for the current release instead of immediately returning stale cached HTML',async()=>{
 const w=worker();await w.lifecycle('install');w.slow();let resolved=false;
 const navigation=w.fetchPath('/?versao_atual=current').then(value=>{resolved=true;return value});
 await new Promise(resolve=>setTimeout(resolve,30));assert.equal(resolved,false);
 await w.finish();const response=await navigation;assert.match(await response.text(),/versao_atual=current/);
 w.offline();const saved=await w.fetchPath('/');assert.match(await saved.text(),/versao_atual=current/);
});

test('a new release refreshes its shell, reuses only versioned public SDK files, and switches offline cache after preparation',async()=>{
 const a=worker();await a.lifecycle('install');await a.lifecycle('activate');const old=[...a.stores.keys()][0];a.stores.set('other-app',new Map());
 const b=worker(a.stores,'upgrade924');await b.lifecycle('install');assert.equal(b.fetches,2);assert(b.stores.has(old));await b.lifecycle('activate');assert(!b.stores.has(old));assert(b.stores.has('other-app'));b.offline();assert.match(await (await b.fetchPath('/')).text(),/upgrade924/);let reply;b.handlers.message({data:{type:'SM_RELEASE_STATUS'},ports:[{postMessage:value=>reply=value}]});assert.equal(reply.release,'upgrade924');
});

test('offline build unifies both outer registrations without changing the embedded interface',()=>{
 const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
 const marker='const TEMPLATE=',start=html.indexOf(marker),valueStart=start+marker.length;
 let end=valueStart+1;for(;end<html.length;end++){if(html[end]==='\\'){end++;continue}if(html[end]==='"'){end++;break}}
 const originalTemplate=html.slice(valueStart,end);
 const prefix=html.slice(0,start).replaceAll('/sw.js?revisao=5','/sw.js?revisao=4');
 const result=applyOfflineBoot(prefix+html.slice(start));
 assert(!result.slice(0,result.indexOf(marker)).includes('/sw.js?revisao=4'));
 assert(result.slice(0,result.indexOf(marker)).includes('/sw.js?revisao=5'));
 assert.equal(result.slice(result.indexOf(marker)+marker.length,result.indexOf(marker)+marker.length+originalTemplate.length),originalTemplate);
 assert.equal(applyOfflineBoot(result),result);
});
