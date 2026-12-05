import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';import {purchasePacketCountV755} from '../public/stock-purchase.mjs';import {normalizeSharedDocument} from '../Netlify/Funtions/lib/document-share.mjs';
const source=readFileSync(new URL('../ui/document-share.js',import.meta.url),'utf8').split('function documentoCompartilhadoItem(')[0];
function setup(){const c={purchasePacketCountV755,isLinearTotalV744:r=>r.linearTotalV744===true,isLastroM3V825:r=>r.lastroM3V825===true,num2:n=>n.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}),num4:n=>n.toLocaleString('pt-BR',{minimumFractionDigits:4,maximumFractionDigits:4})};vm.createContext(c);vm.runInContext(source,c);return c;}
const row=(produto,volume,quantidade,extra={})=>({produto,volume,quantidade,tipoMedida:'m2',madeira:produto==='Asualho'?'Eucalipto':produto==='Forro'?'Pinus':'',...extra});
test('photo example sums two Asualho measures and keeps Forro and Prancha totals separate',()=>{
 const rows=[row('Asualho',3.24,18,{purchasePacketsV755:3,purchasePiecesPerPacketV755:6}),row('Asualho',6,30,{purchasePacketsV755:5,purchasePiecesPerPacketV755:6}),row('Forro',12.6,42,{purchasePacketsV755:3,purchasePiecesPerPacketV755:14}),...[.044,.0352,.0396,.0378,.0616,.0106].map((v,i)=>row('Prancha',v,i===4?2:1,{tipoMedida:'m3',madeira:'Angelim',espessura:4}))];const before=JSON.stringify(rows);const totals=JSON.parse(JSON.stringify(setup().documentoCompartilhadoTotaisProdutosV907(rows)));
 assert.deepEqual(totals,[{produto:'Eucalipto — Asualho',pacotes:'8 pk',quantidade:'48 pç',volume:'9,24 m²'},{produto:'Pinus — Forro',pacotes:'3 pk',quantidade:'42 pç',volume:'12,60 m²'},{produto:'Angelim 4 cm',pacotes:'',quantidade:'7 pç',volume:'0,2288 m³'}]);assert.equal(JSON.stringify(rows),before);
 const input={tipo:'resumo',nome:'Empresa',itens:[{produto:'Madeira',volume:'1 m³'}],totais:[],totaisProdutos:totals};assert.deepEqual(normalizeSharedDocument(input).totaisProdutos,totals);
});
test('species and thickness remain separate; widths and lengths combine',()=>{
 const c=setup(),totals=c.documentoCompartilhadoTotaisProdutosV907([row('Forro',.1,1,{madeira:'Pinus'}),row('Forro',.2,2,{madeira:'Pinus',comprimento:4}),row('Forro',3,1,{madeira:'Eucalipto'}),row('Prancha',.5,1,{tipoMedida:'m3',madeira:'Angelim',espessura:4}),row('Prancha',.7,1,{tipoMedida:'m3',madeira:'Angelim',espessura:5})]);assert.equal(totals.length,4);assert.equal(totals[0].produto,'Pinus — Forro');assert.equal(totals[0].volume,'0,30 m²');assert.equal(totals[1].produto,'Eucalipto — Forro');assert.equal(totals[2].produto,'Angelim 4 cm');assert.equal(totals[3].produto,'Angelim 5 cm');
});
test('unmeasured piece counts and missing packet counts are not fabricated',()=>{
 const c=setup();const total=c.documentoCompartilhadoTotaisProdutosV907([row('Madeira',1,0,{tipoMedida:'m3',lastroM3V825:true})])[0];assert.equal(total.quantidade,'—');assert.equal(total.pacotes,'');assert.equal(total.volume,'1,0000 m³');assert.throws(()=>c.documentoCompartilhadoTotaisProdutosV907([row('Forro',Infinity,1)]),/volume/);
});
test('old snapshots remain valid and server constrains the optional product total list',()=>{
 const old={tipo:'resumo',itens:[{produto:'Madeira',volume:'1 m³'}],totais:[]};assert.deepEqual(normalizeSharedDocument(old).totaisProdutos,[]);assert.throws(()=>normalizeSharedDocument({...old,totaisProdutos:{}}));assert.throws(()=>normalizeSharedDocument({...old,totaisProdutos:Array.from({length:501},()=>({produto:'A',volume:'1 m²'}))}));assert.throws(()=>normalizeSharedDocument({...old,totaisProdutos:[{produto:'A'}]}));
});

test('catalog names already containing product do not repeat and combine with plain species',()=>{
 const c=setup(),totals=c.documentoCompartilhadoTotaisProdutosV907([row('Asualho',3.24,18,{madeira:'Eucalipto — Asualho'}),row('Asualho',6,30,{madeira:'Eucalipto'}),row('Forro',12.6,42,{madeira:'Pinus — Forro'})]);
 assert.equal(totals.length,2);assert.equal(totals[0].produto,'Eucalipto — Asualho');assert.equal(totals[0].volume,'9,24 m²');assert.equal(totals[1].produto,'Pinus — Forro');
 assert.equal(c.nomeProdutoSemRepeticaoV909('Pinus — Forro — forro'),'Pinus — Forro');
});
