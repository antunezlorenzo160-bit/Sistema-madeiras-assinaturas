import {closedVolumeDisplayV986} from '../public/closed-volume-display.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {applyClosedOrderDisplayV972} from '../scripts/closed-order-display-build.mjs';
const outer=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
const app=JSON.parse(outer.match(/const TEMPLATE\s*=\s*("(?:\\.|[^"\\])*")/)[1]);
const start=app.indexOf('function htmlPlanilhaOrcamentoGuardado('),end=app.indexOf('  const classe=',start);
const renderer=app.slice(start,end);
function render(items){
 const num=n=>Number(n||0).toLocaleString('pt-BR'),c={closedVolumeDisplayV986,itens:structuredClone(items),numCm:num,num4:n=>Number(n).toLocaleString('pt-BR',{minimumFractionDigits:4}),num2:num,moeda:n=>'R$ '+num(n),numCompOrc:num,linearPieceTextV744:x=>String(x.quantidade),compOrcamento:x=>num(x.comprimento)+' m',esc:String,servicosM3:{}};
 vm.createContext(c);
 const body=renderer.slice(renderer.indexOf("  let ultimaEspecie="));
 vm.runInContext('function rows(grupos){'+body+'return linhas;}\n result=rows(itens);',c);
 return c.result;
}
const closed={madeira:'Cedrinho',tipoMedida:'m3',vendaFechadaM3:true,espessura:4,largura:0,comprimento:5.5,quantidade:2,volume:.5,valor:2000,compensarPerda:false};
test('saved order and delivered shared rows identify closed volume, mixed width and no invented piece count',()=>{
 const before=JSON.stringify(closed),html=render([closed]);
 assert.match(html,/<td>0,5 m³<\/td><td>4 cm · largura mista · 5,5 m/);
 assert.match(html,/Volume fechado/);assert.match(html,/0,5000 m³/);assert.match(html,/R\$ 2\.000/);
 assert(!html.includes('4×0'));assert(!html.includes('2pç'));assert.equal(JSON.stringify(closed),before);
 assert.equal(applyClosedOrderDisplayV972(app),app);
});
test('specified width is preserved and ordinary pieces keep their dimensions and quantity',()=>{
 const html=render([{...closed,largura:25},{...closed,vendaFechadaM3:false,largura:10,volume:.044,valor:176}]);
 assert.match(html,/4 × 25 cm · 5,5 m/);assert.match(html,/2pç/);assert.match(html,/4×10×5,5m/);
 assert.equal((html.match(/Volume fechado/g)||[]).length,1);
 assert.match(html,/R\$ 2\.176/);
});
