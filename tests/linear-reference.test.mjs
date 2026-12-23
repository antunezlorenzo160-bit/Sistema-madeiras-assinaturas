import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';
import * as ref from '../public/linear-reference.mjs';
import {catalogPricePair,applyDocumentPrices,documentQuantities} from '../public/document-pricing.mjs';
import {stockCostKey,normalizeStockPurchase} from '../public/stock-purchase.mjs';
const reference=ref.linearReferenceDraftV919({enabled:true,widthCm:10,lengthM:3,retailPiece:30,wholesalePiece:24}),rule=ref.linearReferenceRuleV919({tipo:'Rodapé',referenciaLinearV919:reference});
const raw=readFileSync(new URL('../public/index.html',import.meta.url),'utf8'),app=JSON.parse(raw.match(/const TEMPLATE\s*=\s*("(?:\\.|[^"\\])*")/)[1]);
const cut=(a,b)=>app.slice(app.indexOf(a),app.indexOf(b,app.indexOf(a)+a.length));
const context={...ref,proximaMedidaComercial:n=>Math.ceil(n*2)/2};vm.createContext(context);vm.runInContext(cut('function cobrarServicosLinear(','function selecionarServicosLinear('),context);
const price=(width,length,qty=1,extra={})=>context.cobrarServicosLinear({tipoMedida:'linear',largura:width,comprimento:length,quantidade:qty,preco:ref.linearReferencePairV919(rule,width).retail,...extra});
test('confirmed width and length proportions use retail and wholesale without early rounding',()=>{
 assert.equal(price(10,3).valor,30);assert.equal(price(20,3).valor,60);assert.equal(price(20,6).valor,120);assert.equal(price(20,6,3).valor,360);
 assert.equal(ref.linearReferencePairV919(rule,20).wholesale*6,96);
 const odd={referenciaLinearV919:ref.linearReferenceDraftV919({enabled:true,widthCm:7,lengthM:3,retailPiece:10})};assert(Math.abs(ref.linearReferencePairV919(odd,7).retail*3-10)<1e-10);
});
test('CMDP and independent services keep actual metres, with adjusted material rate',()=>{
 const x=price(20,3.1,2,{compensarPerda:true,encaixe:true,encaixePercentual:10,friso:true,frisoPercentual:5});assert.equal(x.volumeReal,6.2);assert.equal(x.metrosCobrados,7);assert.equal(x.valorMaterial,140);assert.equal(x.valorEncaixe,14);assert.equal(x.valorFriso,7);assert.equal(x.valor,161);assert.equal(context.cobrarServicosLinear(x).valor,161);
});
test('reference validation rejects incomplete, invalid or excessively large measures and money',()=>{
 for(const change of [{widthCm:0},{widthCm:-1},{widthCm:2001},{lengthM:0},{lengthM:1001},{retailPiece:''},{retailPiece:0},{retailPiece:1.111},{retailPiece:Infinity},{wholesalePiece:-2}])assert.throws(()=>ref.linearReferenceDraftV919({enabled:true,widthCm:10,lengthM:3,retailPiece:30,...change}));
 for(const width of ['',0,-1,NaN,Infinity,2001])assert.throws(()=>ref.linearReferencePairV919(rule,width));assert(Math.abs(ref.linearReferencePairV919(rule,'20,5').retail-20.5)<1e-10);
 assert.equal(ref.linearReferenceDraftV919({enabled:false}),null);
});
test('legacy prices stay per metre; bulk adjustment scales reference prices and recalculates equivalent rates',()=>{
 const legacy={tipo:'Ripa',precoVarejo:8,precoAtacado:6};assert.equal(ref.linearReferenceRuleV919(legacy),legacy);assert.equal(ref.linearReferencePairV919(legacy,20),null);assert.deepEqual(catalogPricePair({tipoMedida:'linear',produto:'Ripa',largura:20},{regrasLinear:[legacy]}),{retail:8,wholesale:6});
 const scaled=ref.linearReferenceRuleV919({...rule,...ref.linearReferenceScaleV919(rule,1.1)});assert.equal(scaled.referenciaLinearV919.retailPieceCents,3300);assert.equal(scaled.referenciaLinearV919.wholesalePieceCents,2640);assert.equal(scaled.precoVarejo,11);assert.equal(ref.linearReferencePairV919(scaled,20).retail*6,132);assert.equal(rule.referenciaLinearV919.retailPieceCents,3000);
});
test('automatic wholesale thresholds stay in metres; saved snapshots never follow later catalog changes',()=>{
 const item={tipoMedida:'linear',produto:'Rodapé',largura:20,volume:6,volumeReal:6};const pair=catalogPricePair(item,{regrasLinear:[rule]});assert.deepEqual(pair,{retail:20,wholesale:16});
 item.autoPriceV1={...pair,policy:{enabled:true,limits:{linear:5}}};assert.equal(applyDocumentPrices([item])[0].preco,16);assert.equal(documentQuantities([item]).linear,6);
 const saved=structuredClone(item);saved.autoPriceV1.locked=true;saved.preco=20;saved.valor=120;assert.strictEqual(applyDocumentPrices([saved])[0],saved);
 const changed=ref.linearReferenceRuleV919({...rule,...ref.linearReferenceScaleV919(rule,2)});assert.equal(catalogPricePair(item,{regrasLinear:[changed]}).retail,40);assert.equal(applyDocumentPrices([item])[0].preco,16);
});
test('width is part of linear stock acquisition identity and purchase validation keeps metre units',()=>{
 const base={madeiraId:'wood',tipoMedida:'linear',produto:'Rodapé',largura:0};assert.notEqual(stockCostKey({...base,largura:10}),stockCostKey({...base,largura:20}));assert.notEqual(stockCostKey(base),stockCostKey({...base,largura:20}));assert.equal(stockCostKey(base),JSON.stringify(['wood','linear','seca','Rodapé']));
 const draft={companyId:'tenant',id:'8a58eaf9-6084-4bb0-b68e-062fcf477f4b',date:'2026-12-06',supplier:'Fornecedor',reference:'',stock:'estoque1',freightCents:0,otherCents:0,freightIncluded:true,otherIncluded:true,lines:[{...base,id:'b28dedf2-646b-4981-b7ae-0de09b5ed6bd',largura:20,espessura:0,comprimento:3,quantidade:2,volume:6,estadoMadeira:'seca',unitCents:500}]};const result=normalizeStockPurchase(draft);assert.equal(result.lines[0].largura,20);assert.equal(result.lines[0].volume,6);assert.equal(result.totalCents,3000);assert.throws(()=>normalizeStockPurchase({...draft,lines:[{...draft.lines[0],largura:2001}]}));
});
test('catalog reader persists reference through normalization and documents retain linear width',()=>{
 const nodes={cm:{value:'10'},retail:{value:'10'},wholesale:{value:'8'}};vm.runInContext(cut('function linearReferenceReadV919(','function linearReferenceCurrentRateV919('),context);const row={querySelectorAll:()=>[{querySelector:selector=>nodes[selector.match(/data-width-(.*?)]/)[1]]}]};assert.equal(JSON.stringify(context.linearReferenceReadV919(row).largurasLinearV921),JSON.stringify([{widthCm:10,retail:10,wholesale:8}]));
 assert(app.includes('referenciaLinearV919:r.referenciaLinearV919'));assert(app.includes('item.linearReferenceV919=structuredClone'));assert(app.includes('linearReferenceScaleV919(r,fator)'));
});

test('actual catalog normalization survives an offline serialization round trip',()=>{
 const source=cut('function normalizarMadeiras(','madeiras=normalizarMadeiras(madeiras);');const c={Date};vm.createContext(c);vm.runInContext(source,c);const wood={id:'wood',nome:'Pinus',tipoCadastro:'linear',regrasLinear:[rule]};const normalized=c.normalizarMadeiras(JSON.parse(JSON.stringify([wood])))[0];assert.deepEqual(normalized.regrasLinear[0].referenciaLinearV919,reference);assert.equal(normalized.regrasLinear[0].precoVarejo,10);assert.equal(normalized.id,'wood');
});
test('derived width preview preserves native inputs and avoids repeated DOM writes at unchanged values',()=>{
 const nodes={largura:{value:'20'},precoTipoLinear:{textContent:''},campoTipoLinear:{append(node){nodes[node.id]=node;}}},classes=new Set();let toggles=0;
 const c={...ref,modoMedida:'linear',regraLinearSelecionadaV381:()=>rule,$:id=>nodes[id],moeda:n=>'R$ '+n.toFixed(2),document:{body:{classList:{contains:k=>classes.has(k),toggle(k,on){toggles++;on?classes.add(k):classes.delete(k);},remove:k=>classes.delete(k)}},getElementById:id=>nodes[id],createElement:()=>({textContent:'',hidden:false})}};vm.createContext(c);const ui=readFileSync(new URL('../ui/linear-reference.js',import.meta.url),'utf8');vm.runInContext(ui.slice(ui.indexOf('function linearReferenceCurrentRateV919(')),c);
 const start=performance.now();for(let n=0;n<1000;n++)c.linearReferenceCalcV919();const elapsed=performance.now()-start;assert.equal(nodes.largura.value,'20');assert.equal(toggles,1);assert.match(nodes.linearRefCalcHintV919.textContent,/R\$ 20.00\/m/);console.log('Reference preview fixture: 1000 derived updates in '+elapsed.toFixed(1)+' ms (Node VM; not an Android benchmark)');
});
test('actual document preview waits for valid width while typing, then agrees with proportional launch',()=>{
 const fields={largura:{value:''},espessura:{value:''},comprimento:{value:'6'},quantidade:{value:'1'},calcMadeira:{value:'wood'},precoM3:{value:'0'},previewValor:{textContent:''},precoTipoLinear:{textContent:''}},wood={id:'wood',regrasLinear:[rule]};let attached=0;
 const c={...ref,pricePolicyUnavailableV1031:false,modoMedida:'linear',$:id=>fields[id],document:{getElementById:()=>null},destinoSelecionado:()=> 'orcamento',madeiras:[wood],orcamento:[],regraLinearSelecionadaV381:()=>rule,attachPriceV710:item=>{attached++;return {...item,autoPriceV1:{...catalogPricePair(item,wood),policy:{enabled:false}}};},applyDocumentPrices,cobrarServicosLinear:context.cobrarServicosLinear,selecionarServicosLinear:()=>({}),moeda:n=>Number(n).toFixed(2)};vm.createContext(c);const source=readFileSync(new URL('../ui/preview-pricing.js',import.meta.url),'utf8');vm.runInContext(source.slice(source.indexOf('function previewDocumentValueV710(){')),c);
 c.previewDocumentValueV710();assert.equal(attached,0);fields.largura.value='20';c.previewDocumentValueV710();assert.equal(attached,1);assert.equal(fields.previewValor.textContent,'120.00');
});
