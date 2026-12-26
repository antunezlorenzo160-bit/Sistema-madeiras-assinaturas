import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {sinksOf,sha256} from '../scripts/lib/html-security-audit.mjs';
const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
const reviews=JSON.parse(readFileSync(new URL('../docs/reviews/pr12-a6-sink-review.json',import.meta.url),'utf8'));
const artifacts=JSON.parse(readFileSync(new URL('../docs/reviews/pr12-a6-artifacts.json',import.meta.url),'utf8'));
test('compiled artifact and every DOM HTML sink have exact manual review fingerprints',()=>{
 const artifact=Object.values(artifacts).find(row=>row?.sha256===sha256(html));assert(artifact,'artifact or upstream producers changed: review again');
 const sinks=sinksOf(html),known=new Set(Object.values(reviews).map(row=>row.sha256));
 assert.equal(sinks.length,artifact.sinks);assert.equal(sinks.filter(s=>s.kind==='innerHTML').length,artifact.innerHTML);
 for(const sink of sinks)assert(known.has(sink.sha256),'Unreviewed sink '+sink.id);
});
test('AST inventory ignores comments/string mentions and storage.write but catches HTML assignments and document output',()=>{
 const app='<script>/* el.innerHTML = attack */ const text="el.innerHTML = attack"; store.write("key",{}); node["innerHTML"]=user; node.outerHTML=other; document.write(markup); node.insertAdjacentHTML("beforeend",markup); frame.srcdoc=markup;</script>';
 const source='<script>const TEMPLATE='+JSON.stringify(app).replaceAll('</','<\\/')+';</script>';
 assert.deepEqual(sinksOf(source).map(row=>row.kind),['innerHTML','outerHTML','write','insertAdjacentHTML','srcdoc']);
});
