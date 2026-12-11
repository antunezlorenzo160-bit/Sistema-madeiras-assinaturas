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
 nodes.unitLengthV962.value='3,00';nodes.unitLengthV962.handlers.input();timers.pop()();
 assert.equal(nodes.calcMadeira.value,'long');c.unitCatalogValidateV962(rows[1]);
 nodes.unitLengthV962.value='2,50';assert.throws(()=>c.unitCatalogValidateV962(rows[1]),/medidas/);
 nodes.unitLengthV962.value='';c.unitCatalogRefreshV962();assert.equal(nodes.calcMadeira.value,'long');
 c.modoMedida='m3';c.unitCatalogRefreshV962();assert.equal(nodes.unitCatalogFieldsV962.hidden,true);
 c.modoMedida='unidade';nodes.calcMadeira.value='short';c.unitCatalogRefreshV962(true);
 assert.equal(nodes.unitLengthV962.value,'2,2');assert.equal(nodes.calcMadeira.value,'short');
});
