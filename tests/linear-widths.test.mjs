import test from 'node:test';import assert from 'node:assert/strict';
import {linearValidateCatalogRulesV921,linearWidthsValidV921,linearReferencePairV919,linearReferenceRuleV919,linearReferenceScaleV919} from '../public/linear-reference.mjs';import {catalogPricePair} from '../public/document-pricing.mjs';
const rule={tipo:'Espelho',largurasLinearV921:[{widthCm:10,retail:15,wholesale:14},{widthCm:20,retail:30,wholesale:28}]};
test('width rows have their own per-metre retail and wholesale; other widths are proportional to nearest reference, narrower on ties',()=>{
 assert.deepEqual(linearReferencePairV919(rule,10),{retail:15,wholesale:14});assert.deepEqual(linearReferencePairV919(rule,20),{retail:30,wholesale:28});assert.deepEqual(linearReferencePairV919(rule,15),{retail:22.5,wholesale:21});assert.deepEqual(linearReferencePairV919(rule,40),{retail:60,wholesale:56});assert.equal(catalogPricePair({tipoMedida:'linear',produto:'Espelho',largura:20},{regrasLinear:[rule]}).retail*6*2,360);
 const custom={...rule,largurasLinearV921:[...rule.largurasLinearV921,{widthCm:30,retail:50,wholesale:45}]};assert.equal(linearReferencePairV919(custom,30).retail,50);assert.equal(linearReferencePairV919(custom,60).retail,100);
});
test('width validation rejects duplicates, invalid prices, widths and excessive rows before saving',()=>{
 for(const rows of [[{widthCm:0,retail:10}],[{widthCm:10,retail:0}],[{widthCm:10,retail:10,wholesale:-1}],[{widthCm:2001,retail:10}],Array(51).fill({widthCm:10,retail:10}),[...rule.largurasLinearV921,{widthCm:10,retail:20}]])assert.throws(()=>linearWidthsValidV921(rows));assert.deepEqual(linearWidthsValidV921([{widthCm:'10,5',retail:'15,5',wholesale:''}]),[{widthCm:10.5,retail:15.5,wholesale:0}]);assert.throws(()=>linearReferencePairV919(rule,''));
});
test('saving and global percentage adjustments retain width rows, exact values and source snapshots',()=>{
 const saved=linearReferenceRuleV919(JSON.parse(JSON.stringify(rule)));assert.equal(saved.preco,15);assert.equal(saved.precoAtacado,14);assert.equal(saved.referenciaLinearV919,null);assert.equal(saved.largurasLinearV921.length,2);
 const changed=linearReferenceRuleV919({...saved,...linearReferenceScaleV919(saved,1.1)});assert.equal(changed.largurasLinearV921[0].retail,16.5);assert.equal(changed.largurasLinearV921[1].retail,33);assert.equal(saved.largurasLinearV921[0].retail,15);assert.throws(()=>linearReferenceScaleV919({...rule,largurasLinearV921:[{widthCm:10,retail:.01,wholesale:0}]},.01));
});

test('multiple products cannot silently share the same lookup name when width prices are active',()=>{assert.throws(()=>linearValidateCatalogRulesV921([rule,{...rule,tipo:' espelho '}]),/nome diferente/);assert.equal(linearValidateCatalogRulesV921([rule,{...rule,tipo:'Ripa'}]).length,2);});
