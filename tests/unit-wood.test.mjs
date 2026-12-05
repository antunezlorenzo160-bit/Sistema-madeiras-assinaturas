import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {unitWoodDraftV910,unitWoodKeyV910} from '../public/unit-wood.mjs';import {applyUnitWoodV910} from '../scripts/unit-wood-build.mjs';
const base={especie:'Eucalipto',produto:'Palanque',bitolaUnidadeV910:'10 × 10 cm × 2,20 m',qualidade:'1ª',preco:'30,00',estoque:'10',minimo:'2'};
test('unit identity separates qualities, measures and species; price and stock never become volume',()=>{
 const first=unitWoodDraftV910(base),second=unitWoodDraftV910({...base,qualidade:'2ª',preco:'22',estoque:'5'});
 assert.equal(first.tipoCadastro,'unidade');assert.equal(first.preco,30);assert.equal(first.estoque,10);assert.equal(second.preco,22);assert.notEqual(unitWoodKeyV910(first),unitWoodKeyV910(second));assert.equal(first.volume,undefined);
 assert.notEqual(unitWoodKeyV910(first),unitWoodKeyV910({...first,bitolaUnidadeV910:'8 × 8 cm'}));assert.notEqual(unitWoodKeyV910(first),unitWoodKeyV910({...first,especie:'Pinus'}));assert.equal(unitWoodKeyV910(first),unitWoodKeyV910({...first,produto:'  PALANQUE  '}));
});
test('invalid quantities, grades and prices fail before persistence',()=>{
 for(const change of [{especie:''},{produto:''},{bitolaUnidadeV910:''},{qualidade:'3ª'},{preco:0},{preco:'NaN'},{preco:'1.001'},{preco:'-1'},{estoque:'1.5'},{estoque:'-1'},{minimo:'1.1'},{estoque:'Infinity'},{estoque:''}])assert.throws(()=>unitWoodDraftV910({...base,...change}));
 assert.throws(()=>unitWoodDraftV910(base,{tipoCadastro:'m3'}));
});
test('editing preserves ID and extra metadata without mutating previous record',()=>{
 const old={...unitWoodDraftV910(base),id:'test',dadosFiscaisProdutoV584:{ncm:'test'}};const saved=JSON.stringify(old),edit=unitWoodDraftV910({...base,preco:35},old);assert.equal(edit.id,'test');assert.equal(edit.preco,35);assert.deepEqual(edit.dadosFiscaisProdutoV584,old.dadosFiscaisProdutoV584);assert.equal(JSON.stringify(old),saved);
});
test('build is fail closed and idempotent; calculator hot path is untouched',()=>{
 assert.throws(()=>applyUnitWoodV910('<html/>'),/trecho ausente/);
 const raw=readFileSync(new URL('../public/index.html',import.meta.url),'utf8'),app=JSON.parse(raw.match(/const TEMPLATE\s*=\s*("(?:\\.|[^"\\])*")/)[1]);assert.ok(app.includes('// UNIT_WOOD_V910'));assert.equal(applyUnitWoodV910(app),app);
 const builder=readFileSync(new URL('../scripts/unit-wood-build.mjs',import.meta.url),'utf8');assert.ok(!builder.includes('function lancar('));assert.ok(!builder.includes('function calcPreview('));assert.ok(!builder.includes("addEventListener('input'"));
});
