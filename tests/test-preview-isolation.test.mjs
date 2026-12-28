import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseExpressionAt} from 'acorn';
import {prepareTestHtml,validateTestConfig,TEST_PROJECT} from '../scripts/prepare-test-preview.mjs';
const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
const config={apiKey:'AIza'+'x'.repeat(35),authDomain:TEST_PROJECT+'.firebaseapp.com',projectId:TEST_PROJECT,storageBucket:TEST_PROJECT+'.firebasestorage.app',messagingSenderId:'123456789',appId:'1:123456789:web:0123456789abcdef'};
function split(text){const at=text.indexOf('const TEMPLATE=')+'const TEMPLATE='.length,end=parseExpressionAt(text,at,{ecmaVersion:'latest'}).end;return {app:JSON.parse(text.slice(at,end)),outer:text.slice(0,at)+text.slice(end)};}
test('both outer login and inner app are switched to the isolated project before build',()=>{
 const result=prepareTestHtml(html,config),parts=split(result);
 assert.ok(parts.outer.includes('"projectId":"'+TEST_PROJECT+'"'));
 assert.ok(parts.app.includes('"projectId":"'+TEST_PROJECT+'"'));
 assert.ok(result.includes('Prévia TESTE'));
 assert.ok(!result.includes('estoque-madeiras-cc4d7'));
 assert.equal(html,readFileSync(new URL('../public/index.html',import.meta.url),'utf8'));
});
test('production project, domain and storage cannot be accepted as test configuration',()=>{
 for(const invalid of [{...config,projectId:'estoque-madeiras-cc4d7'},{...config,authDomain:'estoque-madeiras-cc4d7.firebaseapp.com'},{...config,storageBucket:'estoque-madeiras-cc4d7.firebasestorage.app'},{}])assert.throws(()=>validateTestConfig(invalid));
});
test('missing or changed configuration anchors stop preparation instead of leaving a fallback',()=>{
 assert.throws(()=>prepareTestHtml(html.replace('const config={','const changedConfig={'),config));
 assert.throws(()=>prepareTestHtml(html.replace('const TEMPLATE=','const changedTemplate='),config));
});
test('unexpected production reference outside the two configurations blocks output',()=>{
 assert.throws(()=>prepareTestHtml(html+'\n<!-- estoque-madeiras-cc4d7 -->',config),/produção permaneceu/);
});
