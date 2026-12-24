import {authenticatedRateLimit} from '../Netlify/Funtions/lib/authenticated-rate-limit.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';
import {PlatformError} from '../Netlify/Funtions/lib/platform.mjs';
import {reconcileOfflinePiecesV1024} from '../Netlify/Funtions/lib/offline-stock-reconciliation.mjs';
import {fixture,owner,stockCount} from './helpers/offline-stock-reconciliation-fixture.mjs';
const json=(status,data)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
const source=readFileSync(new URL('../Netlify/Funtions/company-offline-stock.mjs',import.meta.url),'utf8').replace(/^import .*;\n/gm,'').replace('export default makeOfflineStockHandlerV1025();','').replaceAll('export ','');
function setup(){const backend=fixture(),calls=[];const c={authenticatedRateLimit,PlatformError,json,failure:e=>json(e.status||500,{error:e.message}),authenticate:()=>{},reconcileOfflinePiecesV1024};vm.createContext(c);vm.runInContext(source,c);const handler=c.makeOfflineStockHandlerV1025({auth:async()=>{calls.push('auth');return {...owner,db:backend.db};},verifyRules:async()=>{calls.push('rules');if(c.rulesUnavailable)throw new PlatformError(409,'rules not deployed');},reconcile:async(...args)=>{calls.push('reconcile');return reconcileOfflinePiecesV1024(...args);}});return {backend,c,calls,handler};}
const request=(input,method='POST')=>new Request('https://preview.example/.netlify/functions/company-offline-stock',{method,...(method==='POST'?{body:typeof input==='string'?input:JSON.stringify(input)}:{})});
test('authenticated endpoint checks deployed rules before reconciliation and returns the scoped confirmation',async()=>{
 const s=setup(),result=await s.handler(request({action:'reconcile',...s.backend.commands[0]}));assert.equal(result.status,200);const data=await result.json();assert.equal(data.empresaId,'tenant');assert.equal(data.companyId,'tenant');assert.equal(data.adjustedPieces,2);assert.equal(stockCount(s.backend),0);assert.deepEqual(s.calls,['auth','rules','reconcile']);assert.equal(result.headers.get('Cache-Control'),'no-store');
});
test('missing matching rules keeps every real operation unwritten',async()=>{const s=setup();s.c.rulesUnavailable=true;const response=await s.handler(request({action:'reconcile',...s.backend.commands[0]}));assert.equal(response.status,409);assert.deepEqual(s.calls,['auth','rules']);assert.equal(s.backend.writes.length,0);});
test('invalid method, malformed JSON, invalid action and excessive body are rejected before authentication or writes',async()=>{
 for(const [input,method,status]of [[null,'GET',405],['{','POST',400],[{action:'other'},'POST',400],['x'.repeat(40001),'POST',413]]){const s=setup();const response=await s.handler(request(input,method));assert.equal(response.status,status);assert.equal(s.calls.length,0);assert.equal(s.backend.writes.length,0);}
});
