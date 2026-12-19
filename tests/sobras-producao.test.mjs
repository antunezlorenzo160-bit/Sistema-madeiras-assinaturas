import test from 'node:test';
import assert from 'node:assert/strict';
import {baixaCalculadaMaterial as calcular, productionSurplusFingerprint} from '../public/production-surplus.mjs';
import {settleProductionSurplus} from '../Netlify/Funtions/lib/production-surplus.mjs';
import {financeDbV804} from './fixtures/finance-db.mjs';
const pedido = (qtd = 3) => ({quantidade:qtd,espessura:2.5,largura:10,comprimento:3});
const sobra = (r,tipo) => r.sobras.find(s => s.tipo === tipo);
const area = (larg, comp, qtd) => larg * comp * qtd;
function conferirMaterial(r,larg,comp,qtd) {
  const produzida = area(r.req.larg,r.req.comp,r.produzidas);
  const sobras = r.sobras.filter(s=>s.tipo!=='excedente').reduce((a,s)=>a+area(s.largura,s.comprimento,s.quantidade),0);
  assert.ok(Math.abs(produzida+sobras-area(larg,comp,qtd))<1e-7);
}
test('wide wood with at least 50cm leftover: cut before ripping, preserving the full width at the end',()=>{
  const r=calcular(pedido(),'[1 × 2,5 × 35 × 3,75]');
  assert.deepEqual([sobra(r,'largura').quantidade,sobra(r,'largura').largura,sobra(r,'largura').comprimento],[1,5,3]);
  assert.deepEqual([sobra(r,'comprimento').quantidade,sobra(r,'comprimento').largura,sobra(r,'comprimento').comprimento],[1,35,0.75]);
  conferirMaterial(r,35,3.75,1);
});
test('narrow wood with less than one metre leftover: rip whole and then cut',()=>{
  const r=calcular(pedido(2),'[1 × 2.5 × 25 × 3.75]');
  assert.deepEqual([sobra(r,'largura').quantidade,sobra(r,'largura').comprimento],[1,3.75]);
  assert.deepEqual([sobra(r,'comprimento').quantidade,sobra(r,'comprimento').largura],[2,10]);
  conferirMaterial(r,25,3.75,1);
});
test('thresholds include exactly 30cm width and exactly 50cm length leftover',()=>{
  const r=calcular({...pedido(2),largura:12},'[1 × 2.5 × 30 × 3.5]');
  assert.equal(sobra(r,'largura').comprimento,3);
  assert.equal(sobra(r,'comprimento').largura,30);
  conferirMaterial(r,30,3.5,1);
  const below=calcular(pedido(),'[1 × 2.5 × 35 × 3.49]');
  assert.equal(sobra(below,'largura').comprimento,3.49);
  conferirMaterial(below,35,3.49,1);
});
test('narrow wood at one metre and repeated lengths preserve piece counts and volume',()=>{
  for(const [larg,comp,qtd] of [[25,4,2],[35,7,2],[25,6.75,2]]){
    const r=calcular(pedido(),`[${qtd} × 2.5 × ${larg} × ${comp}]`);
    conferirMaterial(r,larg,comp,qtd);
    assert.equal(r.atendidas,3);
    assert.equal(r.excedentes,r.produzidas-3);
    if(larg===25&&comp===4)assert.equal(sobra(r,'largura').comprimento,3);
    if(larg===25&&comp===6.75)assert.equal(sobra(r,'largura').quantidade,2);
  }
});
test('minimum leftover remains 5cm and non-fitting material produces no false scraps',()=>{
  assert.deepEqual(calcular(pedido(),'').sobras,[]);
  assert.deepEqual(calcular(pedido(),'[1 × 2.5 × 9 × 4]').sobras,[]);
  assert.deepEqual(calcular(pedido(),'[1 × 2.5 × 35 × 2]').sobras,[]);
  assert.equal(sobra(calcular(pedido(),'[1 × 2.5 × 34 × 3.04]'),'largura'),undefined);
});

test('a decision enters only the confirmed physical leftover in the chosen stock, or leaves stock untouched',async()=>{
  const base='empresas/tenant/dados/',orderPath=base+'sm2_orcamentos_guardados/registros/pedido',loadPath=base+'sm2_carregamentos/registros/carga';
  const item={...pedido(2),id:'item',largura:12,madeira:'Garapeira',madeiraId:'wood'};
  const material='[1 × 2,5 × 30 × 3,5]';
  const calc=calcular(item,material);
  const stockRequest={companyId:'tenant',orderId:'pedido',itemIndex:0,surplusIndex:0,action:'stock',stock:'estoque2',fingerprint:productionSurplusFingerprint(calc)};
  const s=financeDbV804([[orderPath,{status:'confirmado',itens:[item],materiaisUsadosProducao:{item:material}}],
    [loadPath,{quantidade:1,espessura:2.5,largura:30,comprimento:3.5,madeira:'Garapeira',madeiraId:'wood',
      estadoMadeira:'verde',preco:200,cargaStatus:'montagem',producaoPendenteV388:{pedidoId:'pedido',itemIndex:0,linhaIndex:0}}]]);
  const collection=s.db.collection;
  s.db.collection=path=>path===base+'sm2_carregamentos/registros'?
    {where:()=>({limit:()=>({path,isQuery:true,get:async()=>({docs:[await s.db.doc(loadPath).get()]})})})}:collection(path);
  const transaction=s.db.runTransaction;
  s.db.runTransaction=fn=>transaction(tx=>fn({...tx,update:(ref,fields)=>{
    const index=Object.keys(fields).find(key=>key.startsWith('sobrasProducaoDecisoes.'));
    const row=s.records.get(ref.path),itemIndex=index.split('.')[1];
    tx.set(ref,{...row,atualizadoEm:fields.atualizadoEm,sobrasProducaoDecisoes:{...row.sobrasProducaoDecisoes,[itemIndex]:fields[index]}});
  }}));
  await assert.rejects(()=>settleProductionSurplus(s.db,s.identity,stockRequest),/baixa do material/);
  assert.equal(s.writes.length,0);
  Object.assign(s.records.get(loadPath),{cargaStatus:'concluido',cargaBaixadaEm:Date.now()});
  await Promise.all([stockRequest,stockRequest].map(input=>settleProductionSurplus(s.db,s.identity,input)));
  await settleProductionSurplus(s.db,s.identity,{...stockRequest,action:'ignore',surplusIndex:1});
  const stock=[...s.records].filter(([path])=>path.includes('/sm2_estoque2/'));
  const moves=[...s.records].filter(([path])=>path.includes('/sm2_movimentos/'));
  assert.equal(stock.length,1);
  assert.equal(moves.length,1);
  assert.equal(stock[0][1].largura,6);
  assert.equal(stock[0][1].comprimento,3);
  assert.equal(stock[0][1].volume,0.0045);
  assert.equal(stock[0][1].estadoMadeira,'verde');
  assert.equal(moves[0][1].origemMovimentacao,'Sobra de produção');
  const decisions=s.records.get(orderPath).sobrasProducaoDecisoes[0];
  assert.equal(decisions.rows[0].action,'stock');
  assert.equal(decisions.rows[1].action,'ignore');
  await assert.rejects(()=>settleProductionSurplus(s.db,s.identity,{...stockRequest,fingerprint:'stale'}),/material usado mudou/);
});
