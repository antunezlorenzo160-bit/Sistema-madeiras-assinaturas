import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {unitCatalogMeasuresV962,unitCatalogRowsV962} from '../public/unit-catalog-selection.mjs';
import {unitEntryV912} from '../public/unit-calculator.mjs';
const wood=(id,extra={})=>({id,tipoCadastro:'unidade',especie:'Comaro',produto:'Trama',bitolaUnidadeV910:'5x5x 2.20',qualidade:'1ª',preco:15,nome:id,...extra});
test('catalog dimensions recognize legacy text and preserve opaque descriptions without guessing',()=>{
 assert.deepEqual(unitCatalogMeasuresV962(wood('a')),{bitola:'5',largura:'5',comprimento:'2.2'});
 assert.deepEqual(unitCatalogMeasuresV962(wood('a',{bitolaUnidadeV910:'10 × 10 cm × 2,20 m'})),{bitola:'10',largura:'10',comprimento:'2.2'});
 assert.deepEqual(unitCatalogMeasuresV962(wood('a',{bitolaUnidadeV910:'Medida especial'})),{bitola:'Medida especial',largura:'',comprimento:''});
});
test('blank optional filters use catalog variants; typed length selects exact stock identity and price',()=>{
 const rows=[wood('short'),wood('long',{bitolaUnidadeV910:'5x5x3',preco:22}),wood('grade2',{qualidade:'2ª',preco:12}),wood('other',{especie:'Pinus'})],before=JSON.stringify(rows);
 assert.equal(unitCatalogRowsV962(rows,{especie:'Comaro',produto:'Trama'}).length,3);
 const found=unitCatalogRowsV962(rows,{especie:'Comaro',produto:'Trama',comprimento:'3,00'});
 assert.deepEqual(found.map(x=>x.id),['long']);const entry=unitEntryV912(found[0],2);
 assert.equal(entry.madeiraId,'long');assert.equal(entry.valor,44);assert.equal(entry.bitolaUnidadeV910,'5x5x3');
 for(const comprimento of ['0','-1','abc','2.50'])assert.equal(unitCatalogRowsV962(rows,{comprimento}).length,0);
 assert.equal(unitCatalogRowsV962(rows,{bitola:' 5,00 ',largura:'5.0',comprimento:'2,20'}).length,3);
 assert.equal(unitCatalogRowsV962(rows,{bitola:' ',largura:'',comprimento:''}).length,4);
 assert.equal(unitCatalogRowsV962(rows,{bitola:'0'}).length,0);
 assert.equal(unitCatalogRowsV962(rows,{largura:'abc'}).length,0);
 assert.equal(JSON.stringify(rows),before);
});
test('real cascaded UI preserves optional defaults, typed length, and rejects unmatched launches',()=>{
 class Select{
  constructor(){this.value='';this.dataset={};this.hidden=false;this.options=[];this.handlers={};}
  add(option){this.options.push(option);}
  replaceChildren(...options){this.options=options;this.value='';}
  addEventListener(type,handler){this.handlers[type]=handler;}
 }
 const ids=['unitCatalogFieldsV962','unitSpeciesV962','unitProductV962','unitThicknessV962','unitWidthV962','unitLengthV962','calcMadeira','unitCatalogHintV962'];
 const nodes=Object.fromEntries(ids.map(id=>[id,new Select()]));
 const rows=[wood('short'),wood('long',{bitolaUnidadeV910:'5x5x3',preco:22})],timers=[];
 const c={modoMedida:'unidade',madeiras:rows,$:id=>nodes[id],document:{activeElement:null},unitCatalogMeasuresV962,unitCatalogRowsV962,unitCalcPreviewV912(){},Option:class{constructor(text,value){this.textContent=text;this.value=value;}},setTimeout:fn=>(timers.push(fn),timers.length),clearTimeout(){}};
 vm.createContext(c);vm.runInContext(readFileSync(new URL('../ui/unit-catalog-selection.js',import.meta.url),'utf8'),c);
 c.unitCatalogRefreshV962();
 nodes.unitSpeciesV962.value='Comaro';nodes.unitSpeciesV962.handlers.change();
 nodes.unitProductV962.value='Trama';nodes.unitProductV962.handlers.change();
 assert.equal(nodes.unitThicknessV962.value,'');assert.equal(nodes.unitWidthV962.value,'');
 nodes.unitThicknessV962.value='5,0';nodes.unitThicknessV962.handlers.input();timers.pop()();
 nodes.unitWidthV962.value='5.00';nodes.unitWidthV962.handlers.input();timers.pop()();
 assert.equal(nodes.unitThicknessV962.value,'5,0');assert.equal(nodes.unitWidthV962.value,'5.00');
 nodes.unitLengthV962.value='3,00';nodes.unitLengthV962.handlers.input();timers.pop()();
 assert.equal(nodes.calcMadeira.value,'long');c.unitCatalogValidateV962(rows[1]);
 nodes.unitLengthV962.value='2,50';assert.throws(()=>c.unitCatalogValidateV962(rows[1]),/medidas/);
 nodes.unitLengthV962.value='';c.unitCatalogRefreshV962();assert.equal(nodes.calcMadeira.value,'long');
 c.modoMedida='m3';c.unitCatalogRefreshV962();assert.equal(nodes.unitCatalogFieldsV962.hidden,true);
 c.modoMedida='unidade';nodes.calcMadeira.value='short';c.unitCatalogRefreshV962(true);
 assert.equal(nodes.unitLengthV962.value,'2,2');assert.equal(nodes.calcMadeira.value,'short');
});
test('unit layout moves existing controls once and restores their exact order and values on mode exit',()=>{
 class Node{
  constructor(id){this.id=id;this.children=[];this.value='selected';}
  remove(){if(this.parentNode){const p=this.parentNode;p.children.splice(p.children.indexOf(this),1);this.parentNode=null;}}
  append(node){node.remove();node.parentNode=this;this.children.push(node);}
  insertBefore(node,before){node.remove();node.parentNode=this;this.children.splice(this.children.indexOf(before),0,node);}
 }
 const select=new Node('calcMadeira'),total=new Node('total'),launch=new Node('btnLancar'),nodes={calcMadeira:select,btnLancar:launch,unitVariantSlotV964:new Node('variant'),unitTotalSlotV964:new Node('total-slot'),unitLaunchSlotV964:new Node('launch-slot')};
 const original=new Node('original');original.append(select);original.append(total);original.append(launch);
 const c={$:id=>nodes[id],document:{createComment:()=>new Node('anchor'),querySelector:()=>total}};
 vm.createContext(c);vm.runInContext(readFileSync(new URL('../ui/unit-catalog-selection.js',import.meta.url),'utf8'),c);
 c.unitCatalogLayoutV964(true);c.unitCatalogLayoutV964(true);
 assert.equal(select.parentNode,nodes.unitVariantSlotV964);assert.equal(launch.parentNode,nodes.unitLaunchSlotV964);assert.equal(original.children.length,3);
 c.unitCatalogLayoutV964(false);
 assert.deepEqual(original.children.map(n=>n.id),['calcMadeira','total','btnLancar']);
 assert.equal(select.value,'selected');assert.equal(nodes.unitLaunchSlotV964.children.length,0);
});
