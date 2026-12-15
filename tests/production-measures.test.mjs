import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {mountProductionMeasuresV1013,productionMeasureGroupsV1013,productionMeasureValueV1013} from '../public/production-measure-editor.mjs';
import {baixaCalculadaMaterial} from '../public/production-surplus.mjs';
import {applyProductionMeasuresV1013} from '../scripts/production-measures-build.mjs';
import {measureEditorDocument,event,type} from './fixtures/measure-editor-dom.mjs';
function setup(value='',readonly=false){const doc=measureEditorDocument(),source=doc.createElement('input'),commits=[];source.value=value;source.readOnly=readonly;doc.body.append(source);const editor=mountProductionMeasuresV1013(source,{onCommit:value=>commits.push(value)});return {doc,source,editor,commits,inputs:()=>editor.box.querySelectorAll('input')};}
test('typing creates a chip, x is multiplication and desktop Space starts another without saving incomplete input',()=>{
 const s=setup(),first=s.inputs()[0];type(first,'1x5x15x5');assert.equal(first.value,'1×5×15×5');assert.equal(first.parentNode.children[0].textContent,'[');assert.equal(first.parentNode.children[2].textContent,']');assert.equal(first.parentNode.children[0].hidden,false);assert.equal(first.dataset.empty,'false');assert.equal(s.source.value,'[ 1 × 5 × 15 × 5 ]');assert.equal(s.inputs().length,2);
 const space=event('keydown',{key:' '});first.dispatchEvent(space);assert(space.defaultPrevented);assert.equal(s.doc.activeElement,s.inputs()[1]);assert.deepEqual(s.commits,[]);type(s.inputs()[1],'2x5x12x4,5');const outside=s.doc.createElement('button');outside.focus();assert.deepEqual(s.commits,['[ 1 × 5 × 15 × 5 ] [ 2 × 5 × 12 × 4,5 ]']);assert.equal(mountProductionMeasuresV1013(s.source),s.editor);
});
test('mobile beforeinput, keyboard fallback and tapping outside the chip select the next measure',()=>{
 const s=setup();type(s.inputs()[0],'1x5x15x5');const first=s.inputs()[0];first.dispatchEvent(event('beforeinput',{data:' ',inputType:'insertText'}));assert.equal(s.doc.activeElement,s.inputs()[1]);type(s.inputs()[1],'2x5x12x4,5');const second=s.inputs()[1];second.value+=' ';second.setSelectionRange(second.value.length,second.value.length);second.dispatchEvent(event('input',{inputType:'insertText',data:' '}));assert.equal(s.doc.activeElement,s.inputs()[2]);assert.equal(s.inputs().length,3);assert.equal(s.commits.length,0);
 s.editor.box.dispatchEvent(event('click',{target:s.editor.box}));assert.equal(s.doc.activeElement,s.inputs().at(-1));
});
test('saved and pasted bracket groups remain separate, editable and removable; ready quantity-only still works',()=>{
 const s=setup('[ 1 x 5 x 15 x 5 ] [ 2 × 5 × 12 × 4,5 ]');assert.equal(s.inputs().length,3);const first=s.inputs()[0];first.value='';first.dispatchEvent(event('input',{inputType:'deleteContentBackward'}));assert.equal(s.source.value,'[ 2 × 5 × 12 × 4,5 ]');const tail=s.inputs().at(-1);tail.dispatchEvent(event('paste',{clipboardData:{getData:()=> '[ 3 x 5 x 15 x 6 ] [ 1 x 5 x 15 x 5 ]'}}));assert.equal(s.source.value,'[ 2 × 5 × 12 × 4,5 ] [ 3 × 5 × 15 × 6 ] [ 1 × 5 × 15 × 5 ]');
 const ready=setup();type(ready.inputs()[0],'1');assert.equal(ready.source.value,'1');assert.deepEqual(productionMeasureGroupsV1013('2x30 .. 1x45'),['2×30','1×45']);assert.equal(productionMeasureValueV1013(['','1x5x15x5','']), '[ 1 × 5 × 15 × 5 ]');
});
test('actual length survives editor → persisted text → physical deduction; normal plus ready stays five pieces',()=>{
 const normal=setup(),ready=setup();type(normal.inputs()[0],'4x5x15x4,5');type(ready.inputs()[0],'1x5x15x5');const calc=baixaCalculadaMaterial({tipoMedida:'m3',quantidade:5,espessura:5,largura:15,comprimento:4.5,aplainadosProntosV1012:{text:ready.source.value,stock:'estoque2'}},normal.source.value);assert.deepEqual(calc.erros,[]);assert.deepEqual(calc.linhas.map(x=>[x.quantidade,x.comprimento,x.estoqueOrigem]),[[4,4.5,undefined],[1,5,'estoque2']]);
});
test('readonly fields cannot create another chip and oversized input cannot overwrite stored measures',()=>{
 const s=setup('1',true),first=s.inputs()[0];assert.equal(first.readOnly,true);first.dispatchEvent(event('keydown',{key:' '}));assert.notEqual(s.doc.activeElement,s.inputs()[1]);first.dispatchEvent(event('paste',{clipboardData:{getData:()=> '[ 3 x 5 x 15 x 6 ]'}}));s.doc.createElement('button').focus();assert.equal(s.source.value,'1');assert.equal(s.commits.length,0);const editable=setup('1'),input=editable.inputs()[0];input.focus();input.value='9'.repeat(801);input.dispatchEvent(event('input',{inputType:'insertText'}));assert.equal(editable.source.value,'1');assert.equal(input.value,'1');
});
test('built owner/worker view has one editor and old Space-to-multiplication handler is removed',()=>{
 const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8'),start=html.indexOf('const TEMPLATE=')+15;let end=start+1;for(;end<html.length;end++){if(html[end]==='\\'){end++;continue;}if(html[end]==='"'){end++;break;}}const app=JSON.parse(html.slice(start,end));assert(app.includes('// PRODUCTION_MEASURES_V1013'));assert.equal(applyProductionMeasuresV1013(app),app);assert(!app.includes('Espaço digitado = ×'));assert(app.includes("document.querySelectorAll('[data-planed-text]')"));assert(app.includes('Quantidade × espessura (cm) × largura (cm) × comprimento real (m)'));
});
