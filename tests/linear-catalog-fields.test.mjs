import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {templateOf,functionsOf} from '../scripts/lib/html-security-audit.mjs';
const app=templateOf(readFileSync(new URL('../public/index.html',import.meta.url),'utf8'));
const functions=functionsOf(app);
const css=readFileSync(new URL('../ui/interface-polish.css',import.meta.url),'utf8');
// jsdom does not choose viewport media queries. Project the actual stylesheet's
// screen rules, then use its CSS cascade; this is not a browser layout assertion.
function screenRules(document,source,width){
 const style=document.createElement('style');style.textContent=source;document.head.append(style);
 function flatten(rules){return [...rules].map(rule=>{
  if(!rule.cssRules)return rule.cssText;
  const media=rule.conditionText||rule.media?.mediaText||'';
  if(/print/.test(media))return '';
  const max=media.match(/max-width:\s*(\d+)px/),min=media.match(/min-width:\s*(\d+)px/);
  return (max&&width>Number(max[1])||min&&width<Number(min[1]))?'':flatten(rule.cssRules);
 }).join('\n');}
 const result=flatten(style.sheet.cssRules);style.remove();return result;
}
function setup(width,withFix=true){
 const dom=new JSDOM('<section id="cadastro"><div id="cadRegrasLinearBoxV381"><div class="cad-regras-linear-cab-v381">Cabeçalho antigo</div><div id="cadRegrasLinearListaV381"></div></div></section>');
 const document=dom.window.document,style=document.createElement('style');
 assert(app.includes('.cad-regra-linear-v381 label{display:none}'),'the actual legacy hiding rule still exists');
 style.textContent='.cad-regra-linear-v381 label{display:none}.cad-regra-linear-v381>[hidden]{display:none!important}'+(withFix?screenRules(document,css,width):'');document.head.append(style);
 const c=vm.createContext({document,$:id=>document.getElementById(id)});
 vm.runInContext(readFileSync(new URL('../public/linear-reference.mjs',import.meta.url),'utf8').replaceAll('export ','')+'\n'+readFileSync(new URL('../ui/linear-reference.js',import.meta.url),'utf8')+'\n'+functions.get('cadRegraLinearAdicionarV381')+'\n'+functions.get('cadRegrasLinearLerV381'),c);
 return {dom,c,document,add:data=>c.cadRegraLinearAdicionarV381(data),display:node=>dom.window.getComputedStyle(node).display};
}
for(const width of [360,650,760,1366])test('linear width and price labels survive the legacy hiding rule at '+width+'px',()=>{
 const s=setup(width);try{
  const row=s.add({tipo:'Teste Codex — Espelho',largurasLinearV921:[{widthCm:10,retail:100,wholesale:90}]});
  for(const selector of ['[data-width-cm]','[data-width-retail]','[data-width-wholesale]']){
   const field=row.querySelector(selector);assert.equal(s.display(field.parentElement),'block');assert.notEqual(s.display(field),'none');
  }
  for(const selector of ['.cad-linear-varejo-v381','.cad-linear-atacado-v381'])assert.equal(s.display(row.querySelector(selector).parentElement),'none','legacy hidden price mirrors stay hidden');
 }finally{s.dom.window.close();}
});
test('original rule reproduces the hidden fields without the correction',()=>{
 const s=setup(1366,false);try{const row=s.add({tipo:'Espelho'});assert.equal(s.display(row.querySelector('[data-width-retail]').parentElement),'none');}finally{s.dom.window.close();}
});
test('visible form additions and reads preserve prices, optional standard width and independent products',()=>{
 const s=setup(1366);try{
  const first=s.add({tipo:'Espelho',largurasLinearV921:[{widthCm:10,retail:100,wholesale:90}],encaixeAtivo:true,encaixePercentual:5});
  first.querySelector('[data-add-width]').click();const rows=first.querySelectorAll('.linear-width-row-v921');
  rows[1].querySelector('[data-width-cm]').value='100';rows[1].querySelector('[data-width-retail]').value='100';rows[1].querySelector('[data-width-wholesale]').value='100';rows[1].dispatchEvent(new s.dom.window.Event('input',{bubbles:true}));
  s.add({tipo:'Ripa',precoVarejo:8,precoAtacado:7});const saved=s.c.cadRegrasLinearLerV381();
  assert.equal(saved.length,2);assert.equal(saved[0].largurasLinearV921.length,2);assert.equal(saved[0].encaixePercentual,5);assert.equal(saved[1].largurasLinearV921,null);assert.equal(saved[1].precoVarejo,8);
 }finally{s.dom.window.close();}
});
