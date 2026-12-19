import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';import {applyCalculatorInputWorkV904} from '../scripts/calculator-input-work-build.mjs';
const source=readFileSync(new URL('../ui/calculator-input-work.js',import.meta.url),'utf8');
function setup(){let seq=0;const timers=new Map(),calls=[];const c={setTimeout:(fn,ms)=>{const id=++seq;timers.set(id,{fn,ms});return id;},clearTimeout:id=>timers.delete(id),lotePacotesEmCurso:false,modoMedida:'m3',calcPreviewBaseV710:()=>calls.push('physical'),calcPreview:()=>calls.push('full'),atualizarPrecoBitolaCalculadora:()=>calls.push('price')};vm.createContext(c);vm.runInContext(source,c);return {c,timers,calls,fire(){const all=[...timers.values()];timers.clear();for(const t of all)t.fn();}};}
test('rapid typing keeps physical feedback synchronous and coalesces price work after the last key',()=>{
 const s=setup();for(let i=0;i<4;i++)s.c.agendarCalculoEntradaV904(true);assert.deepEqual(s.calls,['physical','physical','physical','physical']);assert.equal(s.timers.size,1);assert.equal([...s.timers.values()][0].ms,80);s.fire();assert.equal(s.calls.at(-1),'price');assert.equal(s.calls.filter(x=>x==='price').length,1);
});
test('a preview-only key cannot discard required price work and mode changes use the latest mode',()=>{
 const s=setup();s.c.agendarCalculoEntradaV904(true);s.c.agendarCalculoEntradaV904();s.fire();assert.equal(s.calls.at(-1),'price');s.c.agendarCalculoEntradaV904(true);s.c.modoMedida='linear';s.fire();assert.equal(s.calls.at(-1),'full');
});
test('launch cancels deferred work; packet batches schedule no per-key computations',()=>{
 const s=setup();s.c.agendarCalculoEntradaV904(true);s.c.cancelarCalculoEntradaV904();assert.equal(s.timers.size,0);s.c.lotePacotesEmCurso=true;s.c.agendarCalculoEntradaV904(true);assert.equal(s.calls.length,1);assert.equal(s.timers.size,0);
});
test('generated listeners schedule input work but real launch still validates current price before reading it',()=>{
 const raw=readFileSync(new URL('../public/index.html',import.meta.url),'utf8'),app=JSON.parse(raw.match(/const TEMPLATE\s*=\s*("(?:\\.|[^"\\])*")/)[1]);assert.equal(applyCalculatorInputWorkV904(app),app);
 const a=app.indexOf('async function lancar(){'),b=app.indexOf('// O número digitado',a),launch=app.slice(a,b);assert(launch.includes('cancelarCalculoEntradaV904();'));assert(launch.indexOf('atualizarPrecoBitolaCalculadora();')<launch.indexOf("const p="));
 assert(app.includes("$('espessura').addEventListener('input',()=>agendarCalculoEntradaV904(true));"));assert(app.includes("if(typeof agendarCalculoEntradaV904==='function')agendarCalculoEntradaV904(true);else atualizarPrecoBitolaCalculadora();"));
});
