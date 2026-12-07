import test from 'node:test';import assert from 'node:assert/strict';import {sharedTripDocument,sharedTripPrintGroups} from '../public/shared-trips.mjs';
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
