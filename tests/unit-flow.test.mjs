import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {unitPriceV968,unitQuantityTextV912} from '../public/unit-calculator.mjs';
const source=readFileSync(new URL('../ui/unit-calculator.js',import.meta.url),'utf8');
function setup(){
 const nodes=new Map(),frames=[],timers=[];let reset=true,restore=true;
 const node=id=>{if(!nodes.has(id))nodes.set(id,{value:'',textContent:'',focusCalls:0,focus(){this.focusCalls++;}});return nodes.get(id);};
 const c={modoMedida:'unidade',$:node,document:{getElementById:node},madeiras:[{id:'a',tipoCadastro:'unidade',preco:15,produto:'Trama',bitolaUnidadeV910:'5x5x2.2',qualidade:'1ª'}],fonteResumoAtual:()=>[],unitPriceV968,unitQuantityTextV912,moeda:value=>'R$ '+Number(value).toFixed(2),requestAnimationFrame:fn=>frames.push(fn),setTimeout:fn=>timers.push(fn),window:{__smCalcKeyboardV733:{canResetAfterLaunch:()=>reset,canRestoreFocus:()=>restore}}};
 vm.createContext(c);vm.runInContext(source,c);
 return {c,node,frames,timers,setReset:value=>reset=value,setRestore:value=>restore=value};
}
test('price beside the unit type uses the selected catalog price and clears on empty selection',()=>{
 const s=setup();s.node('calcMadeira').value='a';s.node('quantidade').value='25';
 s.c.unitCalcPreviewV912();assert.equal(s.node('unitPriceV967').textContent,'R$ 15.00/un.');assert.equal(s.node('previewValor').textContent,'R$ 375.00');
 s.node('calcMadeira').value='';s.c.unitCalcPreviewV912();assert.equal(s.node('unitPriceV967').textContent,'— /un.');
});
test('successful unit reset follows normal flow: width clears, quantity is one, other dimensions stay and focus follows permission',()=>{
 const s=setup();s.node('quantidade').value='25';s.node('unitWidthV962').value='6';s.node('unitThicknessV962').value='5';s.node('unitLengthV962').value='2.5';
 s.c.unitResetV912(25);assert.equal(s.node('quantidade').value,'1');assert.equal(s.node('unitWidthV962').value,'');assert.equal(s.node('unitThicknessV962').value,'5');assert.equal(s.node('unitLengthV962').value,'2.5');
 s.frames.shift()();assert.equal(s.node('unitWidthV962').focusCalls,1);
 s.setRestore(false);for(const fn of s.timers)fn();assert.equal(s.node('unitWidthV962').focusCalls,1);
});
test('in-flight user edits prevent resetting measurements or quantity after an asynchronous save',()=>{
 const s=setup();s.node('quantidade').value='25';s.node('unitWidthV962').value='7';s.setReset(false);s.c.unitResetV912(25);
 assert.equal(s.node('quantidade').value,'25');assert.equal(s.node('unitWidthV962').value,'7');assert.equal(s.frames.length,0);
 s.setReset(true);s.node('quantidade').value='26';s.c.unitResetV912(25);assert.equal(s.node('quantidade').value,'26');
});
test('visible unit price and total update from the current dimensions of a reference product',()=>{
 const s=setup();s.c.madeiras[0].unitReferenceV968={espessura:5,largura:5,comprimento:2};
 s.c.unitCatalogDimensionsV966=()=>({espessura:s.node('unitThicknessV962').value,largura:s.node('unitWidthV962').value,comprimento:s.node('unitLengthV962').value});
 s.node('calcMadeira').value='a';s.node('quantidade').value='2';s.node('unitLengthV962').value='3';
 s.c.unitCalcPreviewV912();assert.equal(s.node('unitPriceV967').textContent,'R$ 22.50/un.');assert.equal(s.node('previewValor').textContent,'R$ 45.00');
 s.node('unitWidthV962').value='10';s.c.unitCalcPreviewV912();assert.equal(s.node('unitPriceV967').textContent,'R$ 45.00/un.');
 s.node('unitLengthV962').value='-1';s.c.unitCalcPreviewV912();assert.equal(s.node('unitPriceV967').textContent,'— /un.');assert.match(s.node('unitCatalogHintV962').textContent,/medidas/);
});
