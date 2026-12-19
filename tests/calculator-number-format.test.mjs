import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';import {applyCalculatorNumberFormatV903} from '../scripts/calculator-number-format-build.mjs';
const source=readFileSync(new URL('../ui/calculator-number-format.js',import.meta.url),'utf8');
const options={money:{style:'currency',currency:'BRL'},fixed4:{minimumFractionDigits:4,maximumFractionDigits:4},fixed2:{minimumFractionDigits:2,maximumFractionDigits:2},cm:{minimumFractionDigits:0,maximumFractionDigits:2},fixed1:{minimumFractionDigits:1,maximumFractionDigits:1}};
test('cached formatters preserve every existing BRL/measure string and numeric conversion',()=>{
 const c={Intl};vm.createContext(c);vm.runInContext(source,c);const formats=c.createCalculatorNumberFormatsV903();const values=[undefined,null,false,true,'','12.35','inválido',NaN,Infinity,-Infinity,-0,-.00001,1.005,2.675,999999999.99995,1e21,1n,...Array.from({length:500},(_,n)=>(n-250)*123.456789)];
 for(const [key,option]of Object.entries(options))for(const value of values)assert.equal(formats[key].format(Number(value||0)),Number(value||0).toLocaleString('pt-BR',option),key+' '+String(value));
});
test('formatting thousands of cells never reconstructs the five locale formatters',()=>{
 let count=0;const c={Intl:{NumberFormat:function(...args){count++;return new Intl.NumberFormat(...args);}}};vm.createContext(c);vm.runInContext(source,c);assert.equal(count,5);vm.runInContext('for(let i=0;i<4000;i++){calculatorNumberFormatsV903.fixed4.format(i/17);calculatorNumberFormatsV903.money.format(i/17);}',c);assert.equal(count,5);
});
test('built calculator uses cached helpers, leaves dates unchanged and is idempotent',()=>{
 const raw=readFileSync(new URL('../public/index.html',import.meta.url),'utf8'),app=JSON.parse(raw.match(/const TEMPLATE\s*=\s*("(?:\\.|[^"\\])*")/)[1]);assert.equal(applyCalculatorNumberFormatV903(app),app);assert(app.includes('num4=n=>calculatorNumberFormatsV903.fixed4.format(Number(n||0))'));assert(app.includes("nowBR=()=>new Date().toLocaleString('pt-BR')"));assert.throws(()=>applyCalculatorNumberFormatV903('changed'),/helpers changed/);
});
