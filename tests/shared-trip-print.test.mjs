import test from 'node:test';import assert from 'node:assert/strict';import {sharedTripDocument,sharedTripPrintGroups,sharedTripPhysicalTotals} from '../public/shared-trips.mjs';
const item=(extra={})=>({madeira:'Garrote',quantidade:1,espessura:2.8,largura:20,comprimento:4,physicalM3:.0224,...extra});
const report=(loads)=>({trip:{date:'2026-12-06',destination:'Chapecó e região',truck:'ABC1D23',driver:'João'},loads});
test('same measurements aggregate per customer without changing source quantities, physical volumes or private values',()=>{
 const data=report([{customer:'Cliente A',physicalM3:.0672,items:[item(),item(),item()],costCents:987654321},{customer:'Cliente A',physicalM3:.0224,items:[item()]}]),before=JSON.stringify(data),groups=sharedTripPrintGroups(data);
 assert.equal(groups.length,2);assert.equal(groups[0].rows.length,1);assert.equal(groups[0].rows[0].quantity,3);assert(Math.abs(groups[0].rows[0].volume-.0672)<1e-12);assert.equal(groups[1].rows[0].quantity,1);
 const html=sharedTripDocument(data);assert(html.includes('06/12/2026'));assert(html.includes('Rota / destino:'));assert(html.includes('0,0896'));assert(!html.includes('987654321'));assert(!html.includes('R$'));assert(html.includes('Pç. / Lstr'));assert.equal(JSON.stringify(data),before);
});
test('different widths, lengths, thicknesses, products and lastros remain distinguishable; unknown pieces stay unknown',()=>{
 const rows=[item(),item({largura:25}),item({comprimento:5}),item({espessura:5}),item({produto:'Especial'}),item({lastroM3V825:true,lastrosV826:2,quantidade:0}),item({quantidade:0,vendaFechadaM3:true})],groups=sharedTripPrintGroups(report([{customer:'Cliente',physicalM3:.1568,items:rows}]));assert.equal(groups.length,3);assert.equal(groups.reduce((n,g)=>n+g.rows.length,0),7);
 const html=sharedTripDocument(report([{customer:'Cliente',physicalM3:.1568,items:rows}]));assert(html.includes('2 Lstr'));assert(html.includes('<td>—</td>'));
});
test('long documents repeat customer identification on fragments and preserve all measurement rows across compact pages',()=>{
 const rows=Array.from({length:220},(_,i)=>item({comprimento:i+1})),data=report([{customer:'Cliente grande',physicalM3:4.928,items:rows}]),before=JSON.stringify(data),html=sharedTripDocument(data,{companyHtml:'<section class="v421-empresa-documento">Madeireira teste</section>'});
 assert((html.match(/class="trip-page"/g)||[]).length>=3);assert.equal((html.match(/<td>1<\/td><td>2,8<\/td>/g)||[]).length,220);assert(html.includes('(continuação)'));assert(html.includes('Madeireira teste'));assert(html.includes('Página 1 de'));assert.equal(JSON.stringify(data),before);
});
test('trip physical totals use original pieces and frozen weight references before rounding',()=>{
 const loads=[{items:[item({quantidade:3,largura:20,comprimento:4,physicalM3:.0672,pesoReferenciaV420:{kgM3:700}})]},{items:[item({quantidade:2,largura:30,comprimento:5,physicalM3:.084,pesoReferenciaV420:{kgM3:800}})]}],before=JSON.stringify(loads),m=sharedTripPhysicalTotals(loads);
 assert(Math.abs(m.faceM2.value-5.4)<1e-12);assert.equal(m.linearM.value,22);assert(Math.abs(m.weightKg.value-114.24)<1e-12);assert.equal(m.weightKg.missing,0);assert.equal(JSON.stringify(loads),before);
 const html=sharedTripDocument(report(loads.map(load=>({...load,customer:'Cliente',physicalM3:load.items[0].physicalM3}))));assert(html.includes('Área de face: <b>5,4000 m²'));assert(html.includes('Metros lineares: <b>22,00 m'));assert(html.includes('Peso estimado: <b>114,2 kg'));assert.equal((html.match(/class="trip-physical-totals"/g)||[]).length,1);
});
test('unknown quantity or density is not guessed; partially known totals are explicit',()=>{
 const loads=[{items:[item({pesoReferenciaV420:{kgM3:700}}),item({quantidade:1,vendaFechadaM3:true,physicalM3:1}),item({quantidade:0,lastroM3V825:true,lastrosV826:2,physicalM3:.2,pesoReferenciaV420:{kgM3:500}})]}],m=sharedTripPhysicalTotals(loads);assert.equal(m.faceM2.known,1);assert.equal(m.faceM2.missing,2);assert.equal(m.linearM.value,4);assert.equal(m.weightKg.known,2);assert.equal(m.weightKg.missing,1);
 const html=sharedTripDocument(report(loads.map(load=>({...load,customer:'Cliente',physicalM3:1.2224}))));assert(html.includes('m² (parcial)'));assert(html.includes('kg (parcial)'));
 const unknown=sharedTripDocument(report([{customer:'Sem dados',physicalM3:1,items:[item({quantidade:0,physicalM3:1})]}]));assert(unknown.includes('Área de face: <b>Não informado'));assert(unknown.includes('Metros lineares: <b>Não informado'));assert(unknown.includes('Peso estimado: <b>Não informado'));
});
