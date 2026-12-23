import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
import {employeeRulesReady} from '../Netlify/Funtions/lib/employee-rules.mjs';
const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8'),rules=read('firestore.rules');
test('rules mirror and expected deployed fingerprint match the new protected-stock policy',()=>{
 assert.equal(read('public/regras-acesso-planos.txt'),rules);assert.equal(JSON.parse(read('config/employee-rules.json')).sha256,createHash('sha256').update(rules.replace(/\s/g,'')).digest('hex'));
 assert(rules.includes('estoqueReconciliadoPermiteEscrita(colecao)'));assert(rules.includes('cargaReconciliadaPermiteEscrita()'));
});
test('deployed-rules verifier accepts matching protection and rejects unavailable or different rules',async()=>{
 const request=content=>async url=>({ok:true,json:async()=>url.includes('/releases/')?{rulesetName:'projects/estoque-madeiras-cc4d7/rulesets/test'}:{source:{files:[{content}]}}});
 assert.equal(await employeeRulesReady({accessToken:'test',request:request(rules)}),true);
 assert.equal(await employeeRulesReady({accessToken:'test',request:request('allow read, write: if true;')}),false);
 await assert.rejects(()=>employeeRulesReady({accessToken:'test',request:async()=>{throw Error('offline');}}));
});
test('declared composite index supports positive stock by wood without scanning protected zero rows',()=>{
 const config=JSON.parse(read('firebase.json')),indexes=JSON.parse(read('firestore.indexes.json'));
 assert.equal(config.firestore.rules,'firestore.rules');assert.equal(config.firestore.indexes,'firestore.indexes.json');
 assert(indexes.indexes.some(index=>index.collectionGroup==='registros'&&index.queryScope==='COLLECTION'&&JSON.stringify(index.fields)===JSON.stringify([{fieldPath:'madeiraId',order:'ASCENDING'},{fieldPath:'quantidade',order:'ASCENDING'}])));
});
test('compiled interface hides protected zero rows but preserves other local stock',()=>{
 const html=read('public/index.html'),app=JSON.parse(html.match(/const TEMPLATE\s*=\s*("(?:\\.|[^"\\])*")/)[1]);
 assert(app.includes('// OFFLINE_STOCK_QUEUE_V1025'));assert(app.includes('window.__smStockPendingBadgeV1025?.(gid)'));
 for(const source of ['Est1','Est2'])assert(app.includes('let servidor'+source+'=docsParaArray(snap'+source+').filter(row=>!(row.stockReconciliationProtectedV1025===true&&Number(row.quantidade)===0&&Number(row.volume)===0));'));
});
