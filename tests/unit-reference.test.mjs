import test from 'node:test';
import assert from 'node:assert/strict';
import {unitWoodDraftV910,unitWoodKeyV910} from '../public/unit-wood.mjs';
import {unitPriceV968,unitEntryV912,unitRepriceV912} from '../public/unit-calculator.mjs';
import {applyDocumentPrices,catalogPricePair} from '../public/document-pricing.mjs';
import {orderDocumentV767} from '../public/order-document.mjs';
const input={especie:'Eucalipto',produto:'Trama',unitEspessura:'5',unitLargura:'5',unitComprimento:'2',qualidade:'1ª',preco:'15',estoque:'0',minimo:'0'};
const wood=()=>({...unitWoodDraftV910(input),id:'a'});
test('structured reference requires three positive measures and saves canonical catalog text',()=>{
 const w=wood();assert.deepEqual(w.unitReferenceV968,{espessura:5,largura:5,comprimento:2});assert.match(w.bitolaUnidadeV910,/5 × 5 cm × 2 m/);
 for(const field of ['unitEspessura','unitLargura','unitComprimento'])for(const invalid of ['',0,-1,'abc','Infinity'])assert.throws(()=>unitWoodDraftV910({...input,[field]:invalid}),/referência/);
});
test('editing legacy stock reference preserves its measure identity and never mutates original catalog',()=>{
 const previous={...wood(),bitolaUnidadeV910:'5x5x2',nome:'original',unitOpeningPostedV912:123};delete previous.unitReferenceV968;
 const before=JSON.stringify(previous),saved=unitWoodDraftV910(input,previous);
 assert.equal(unitWoodKeyV910(saved),unitWoodKeyV910(previous));assert.equal(saved.bitolaUnidadeV910,'5x5x2');assert.equal(saved.unitOpeningPostedV912,123);assert.equal(JSON.stringify(previous),before);
});
test('unit price scales independently across thickness, width and length, accepts decimal comma and uses defaults when blank',()=>{
 const w=wood();
 assert.equal(unitPriceV968(w,{comprimento:'3'}),22.5);
 assert.equal(unitPriceV968(w,{largura:'10'}),30);
 assert.equal(unitPriceV968(w,{espessura:'10'}),30);
 assert.equal(unitPriceV968(w,{espessura:'10',largura:'10',comprimento:'3'}),90);
 assert.equal(unitPriceV968(w,{comprimento:'2,5',largura:'',espessura:''}),18.75);
 assert.equal(unitPriceV968(w,{}),15);
 for(const invalid of ['0','-1','abc'])assert.throws(()=>unitPriceV968(w,{comprimento:invalid}),/medidas/);
});
test('saved unit price rounds once to cents per piece and remains fixed after catalog or reference changes',()=>{
 const w=wood(),row=unitEntryV912(w,3,{comprimento:'3'});
 assert.equal(row.preco,22.5);assert.equal(row.valor,67.5);assert.equal(row.volume,3);assert.equal(row.comprimento,3);
 assert.equal(row.unitPricingReferenceV968.precoBase,15);
 const round=unitEntryV912({...w,preco:.29},3,{comprimento:'3'});assert.equal(round.preco,.44);assert.equal(round.valor,1.32);
 w.preco=100;w.unitReferenceV968.comprimento=4;
 assert.equal(unitRepriceV912(row).valor,67.5);assert.equal(applyDocumentPrices([row])[0].valor,67.5);
 assert.equal(catalogPricePair(row,w).locked,true);
 const order=orderDocumentV767({id:'order',status:'confirmado',itens:[row],desconto:0});assert.equal(order.totalCents,6750);
 assert.equal(row.unitPricingReferenceV968.comprimento,2);
});
test('legacy products stay at their fixed unit price until explicitly saved with structured reference',()=>{
 const legacy={...wood()};delete legacy.unitReferenceV968;
 assert.equal(unitPriceV968(legacy,{espessura:10,largura:10,comprimento:10}),15);
 assert.equal(unitEntryV912(legacy,2,{comprimento:3}).valor,30);
});
