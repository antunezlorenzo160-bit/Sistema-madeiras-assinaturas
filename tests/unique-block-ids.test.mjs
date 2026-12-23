import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {applyUniqueBlockIdsV1026} from '../scripts/unique-block-ids-build.mjs';
const require=createRequire(import.meta.url);
const JSDOM=process.env.SM_SELECT_JSDOM?require(process.env.SM_SELECT_JSDOM).JSDOM:null;
const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
const app=JSON.parse(html.match(/const TEMPLATE\s*=\s*("(?:\\.|[^"\\])*")/)[1]);
const ids=['v266-transferencia-somente-quando-ativa','v267-visibilidade-correta','v269-transferencia','v278-corrigir-substitui-verde'];
test('rendered company interface and login shell have no repeated DOM IDs',{skip:!JSDOM},()=>{
 for(const source of [html,app]){
  const dom=new JSDOM(source),seen=new Set(),duplicates=[];
  for(const node of dom.window.document.querySelectorAll('[id]')){if(seen.has(node.id))duplicates.push(node.id);seen.add(node.id);}
  assert.deepEqual(duplicates,[]);
  dom.window.close();
 }
});
test('historical transfer and green-wood style/script blocks retain their content and order',{skip:!JSDOM},()=>{
 const legacy=ids.reduce((source,id)=>source.replace('<script id="'+id+'-js">','<script id="'+id+'">'),app);
 assert.notEqual(legacy,app);
 assert.equal(applyUniqueBlockIdsV1026(legacy),app);
 assert.equal(applyUniqueBlockIdsV1026(app),app);
 const before=new JSDOM(legacy),after=new JSDOM(app);
 for(const tag of ['style','script']){
  const blocks=dom=>[...dom.window.document.querySelectorAll(tag)].map(node=>node.textContent);
  assert.deepEqual(blocks(before),blocks(after));
 }
 for(const id of ids){assert.equal(after.window.document.getElementById(id).tagName,'STYLE');assert.equal(after.window.document.getElementById(id+'-js').tagName,'SCRIPT');}
 before.window.close();after.window.close();
});
test('changed, missing or ambiguous anchors stop the build instead of hiding an ID collision',()=>{
 assert.throws(()=>applyUniqueBlockIdsV1026(''),/anchor changed/);
 assert.throws(()=>applyUniqueBlockIdsV1026(app+'<script id="'+ids[0]+'">'),/anchor changed/);
 assert.throws(()=>applyUniqueBlockIdsV1026(app.replace('<style id="'+ids[1]+'">','<style>')),/anchor changed/);
});
