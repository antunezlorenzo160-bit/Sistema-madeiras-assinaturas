import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {randomUUID} from 'node:crypto';
import {publicWood,publicQuote} from '../public/public-quote.mjs';
import {readFileSync} from 'node:fs';
import {unitWoodReadReferenceV968,unitWoodDraftV910} from '../public/unit-wood.mjs';
import {unitEntryV912,unitMeasureReferenceV969,unitPricePairV969,unitRepriceV912} from '../public/unit-calculator.mjs';
import {normalizePricePolicy,applyDocumentPrices,catalogPricePair,documentQuantities} from '../public/document-pricing.mjs';
const measures=[{espessura:5,largura:5,comprimento:2,varejo:15,atacado:12},{espessura:10,largura:5,comprimento:2,varejo:40,atacado:30}];
const input={especie:'Eucalipto',produto:'Trama',qualidade:'1ª',estoque:0,minimo:0,unitMeasurePricesV969:measures};
const wood=()=>({...unitWoodDraftV910(input),id:'a'});
const policy=normalizePricePolicy({enabled:true,limits:{unidade:10}});
function priced(wood,q,dimensions={}){const row=unitEntryV912(wood,q,dimensions);return {...row,id:'r'+Math.random(),autoPriceV1:{...catalogPricePair(row,wood),policy}};}
test('several reference measures save as one catalog record; duplicate, invalid prices and empty measures fail before saving',()=>{
 const w=wood();assert.equal(w.preco,15);assert.equal(w.precoAtacado,12);assert.equal(w.unitMeasurePricesV969.length,2);
 assert.throws(()=>unitWoodDraftV910({...input,unitMeasurePricesV969:[]}),/medidas/);
 assert.throws(()=>unitWoodDraftV910({...input,unitMeasurePricesV969:[measures[0],{...measures[0]}]}),/repetida/);
 for(const change of [{varejo:0},{atacado:-1},{largura:0},{comprimento:'bad'},{varejo:1.005}])assert.throws(()=>unitWoodDraftV910({...input,unitMeasurePricesV969:[{...measures[0],...change}]}));
});
test('measure reference follows thickness then width then length bands and proportional price uses that reference',()=>{
 const w=wood();
 assert.equal(unitMeasureReferenceV969(w,{espessura:10}).varejo,40);
 assert.equal(unitMeasureReferenceV969(w,{espessura:8}).varejo,15);
 assert.deepEqual(unitPricePairV969(w,{espessura:10,comprimento:3}),{retail:60,wholesale:45});
 assert.deepEqual(unitPricePairV969(w,{espessura:5,largura:10}),{retail:30,wholesale:24});
 const row=unitEntryV912(w,1,{espessura:10});assert.match(row.bitolaUnidadeV910,/10 × 5/);assert.equal(row.espessura,10);
});
test('unit wholesale starts exactly at the configured minimum across document lines; physical wood keeps its original strict boundary',()=>{
 const w=wood(),first=priced(w,4),second=priced(w,6,{comprimento:3});
 const below=applyDocumentPrices([first,{...second,quantidade:5,volume:5,volumeReal:5}]);assert.deepEqual(below.map(x=>x.priceTierV1),['varejo','varejo']);
 const at=applyDocumentPrices([first,second]);assert.deepEqual(at.map(x=>x.preco),[12,18]);assert.deepEqual(at.map(x=>x.valor),[48,108]);assert.equal(at[1].valorMaterial,108);
 assert.equal(documentQuantities([first,second]).unidade,10);
 const cube={tipoMedida:'m3',volume:1,autoPriceV1:{retail:100,wholesale:80,policy:{enabled:true,limits:{m3:1}}}};
 assert.equal(applyDocumentPrices([cube])[0].preco,100);
 for(const unidade of [0,-1,1.5])assert.throws(()=>normalizePricePolicy({limits:{unidade}}),/inteira|limites/);
});
test('missing wholesale retains retail and a warning; legacy units stay locked; snapshots do not follow later catalog edits',()=>{
 const w=wood(),row=priced(w,10);w.unitMeasurePricesV969[0].varejo=100;w.unitMeasurePricesV969[0].atacado=90;
 assert.equal(applyDocumentPrices([row])[0].preco,12);
 const missing=wood();missing.unitMeasurePricesV969[0].atacado=0;
 const r=applyDocumentPrices([priced(missing,10)])[0];assert.equal(r.preco,15);assert.match(r.priceWarningV1,/não cadastrado/);
 const legacy={...unitEntryV912({...w,unitMeasurePricesV969:undefined},10),autoPriceV1:{retail:15,wholesale:0,locked:true,policy}};assert.equal(applyDocumentPrices([legacy])[0].preco,legacy.preco);
 assert.equal(unitRepriceV912({...row,preco:12}).valor,120);
});
test('real unit preview uses prospective document quantity at the wholesale boundary',()=>{
 const w=wood(),nodes=new Map();const node=id=>{if(!nodes.has(id))nodes.set(id,{value:'',textContent:''});return nodes.get(id);};
 node('calcMadeira').value='a';node('quantidade').value='6';
 const others=[priced(w,4)];
 const unit=readFileSync(new URL('../public/unit-calculator.mjs',import.meta.url),'utf8').replaceAll('export ','');
 const c={madeiras:[w],$:node,document:{getElementById:node},fonteResumoAtual:()=>others,unitCatalogDimensionsV966:()=>({comprimento:3}),destinoSelecionado:()=> 'orcamento',orcamento:others,applyDocumentPrices,moeda:n=>'R$ '+Number(n).toFixed(2),attachPriceV710:item=>({...item,autoPriceV1:{...catalogPricePair(item,w),policy}})};
 vm.createContext(c);vm.runInContext(unit+'\n'+readFileSync(new URL('../ui/unit-calculator.js',import.meta.url),'utf8'),c);c.unitCalcPreviewV912();
 assert.equal(node('unitPriceV967').textContent,'R$ 18.00/un.');assert.equal(node('previewValor').textContent,'R$ 108.00');
 node('quantidade').value='5';c.unitCalcPreviewV912();assert.equal(node('unitPriceV967').textContent,'R$ 22.50/un.');
});
test('new public unit products honor the same quantity threshold while legacy products remain fixed',()=>{
 const w=wood(),published=publicWood('a',w,policy);
 assert.equal(published.unitMeasurePricesV969,undefined);assert.equal(published.unitWholesaleV969,true);
 const result=publicQuote([{productId:'a',quantity:10}],[published],{},policy);assert.equal(result.totalCents,12000);
 const old=publicWood('b',{...w,unitMeasurePricesV969:undefined},policy);
 assert.equal(publicQuote([{productId:'b',quantity:10}],[old],{},policy).totalCents,15000);
});
test('real measure form renders three dimensions over two prices, adds/removes blocks and round-trips edited data',()=>{
 class Node{
  constructor(tag){this.tagName=tag;this.children=[];this.dataset={};this.value='';}
  append(...nodes){for(const n of nodes){n.parent=this;this.children.push(n);}}
  replaceChildren(){this.children=[];}
  remove(){this.parent.children.splice(this.parent.children.indexOf(this),1);}
  querySelectorAll(){return this.children.flatMap(n=>[...(n.dataset.unitMeasureField?[n]:[]),...n.querySelectorAll()]);}
 }
 const list=new Node('list'),c={$:()=>list,document:{createElement:tag=>new Node(tag)},crypto:{randomUUID},unitWoodReadReferenceV968,alert(){}};
 vm.createContext(c);vm.runInContext(readFileSync(new URL('../ui/unit-wood.js',import.meta.url),'utf8'),c);
 c.unitMeasuresRenderV969(measures);assert.equal(list.children.length,2);
 assert.equal(list.children[0].children[0].children.length,3);assert.equal(list.children[0].children[1].children.length,2);
 const saved=unitWoodDraftV910({...input,unitMeasurePricesV969:c.unitMeasuresInputV969()});assert.deepEqual(JSON.parse(JSON.stringify(saved.unitMeasurePricesV969)),measures);
 c.unitMeasureAddV969({espessura:20,largura:10,comprimento:3,varejo:100,atacado:80});assert.equal(list.children.length,3);
 list.children[2].children[2].onclick();assert.equal(list.children.length,2);
 c.unitWoodEditReferenceV968(saved);assert.equal(list.children.length,2);assert.deepEqual(JSON.parse(JSON.stringify(unitWoodDraftV910({...input,unitMeasurePricesV969:c.unitMeasuresInputV969()}).unitMeasurePricesV969)),measures);
});
