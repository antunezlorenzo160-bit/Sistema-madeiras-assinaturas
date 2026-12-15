import test from 'node:test';import assert from 'node:assert/strict';
import {baixaCalculadaMaterial} from '../public/production-surplus.mjs';
import {updateProduction,productionProjection} from '../Netlify/Funtions/lib/production-access.mjs';
import {fakeCrmDb,fixtureCrmSeed} from './fixtures/crm-db.mjs';
const item={id:'line',madeiraId:'wood',madeira:'Garapeira',tipoMedida:'m3',quantidade:5,espessura:5,largura:15,comprimento:4.5,valor:500,preco:2500},path='empresas/tenant/dados/sm2_orcamentos_guardados/registros/order';
test('one ready planed 5m piece replaces one of five 4.5m pieces; actual length and separate warehouse survive calculation',()=>{
 const source={...item,aplainadosProntosV1012:{text:'[ 1 × 5 × 15 × 5 ]',stock:'estoque2'}},before=JSON.stringify(source),calc=baixaCalculadaMaterial(source,'');assert.equal(calc.erros.length,0);assert.equal(calc.linhas.length,2);assert.equal(calc.linhas[0].quantidade,1);assert.equal(calc.linhas[0].comprimento,5);assert.equal(calc.linhas[0].acabamentoV992,'aplainado');assert.equal(calc.linhas[0].estoqueOrigem,'estoque2');assert.equal(calc.linhas[0].equiv,1);assert.equal(calc.linhas[1].quantidade,4);assert.equal(calc.linhas[1].comprimento,4.5);assert.equal(calc.linhas.reduce((s,x)=>s+x.quantidade,0),5);assert(calc.sobras.some(x=>x.comprimento===.5));assert.equal(JSON.stringify(source),before);
 const all=baixaCalculadaMaterial(source,'[ 4 × 5 × 15 × 4.5 ]');assert.equal(all.restantes,0);assert.equal(all.atendidas,5);assert.equal(all.linhas.length,2);
 assert(baixaCalculadaMaterial(source,'[ 5 × 5 × 15 × 4.5 ]').erros.length);assert(baixaCalculadaMaterial({...source,aplainadosProntosV1012:{text:'[ 1 × 5 × 15 × 4 ]',stock:'estoque2'}},'').erros.length);
 const same=baixaCalculadaMaterial({...item,aplainadosProntosV1012:{text:'1',stock:'estoque1'}},'');assert.equal(same.linhas[0].comprimento,4.5);assert.equal(same.restantes,4);
});
function setup(){const s=fakeCrmDb(fixtureCrmSeed());s.records.set(path,{status:'confirmado',atualizadoEm:2,cliente:'Cliente',itens:[item],total:500,materiaisUsadosProducao:{}});const transaction=s.db.runTransaction.bind(s.db);s.db.runTransaction=fn=>transaction(tx=>{tx.update=(ref,patch)=>tx.set(ref,{...s.records.get(ref.path),...patch});return fn(tx);});return s;}
test('production permission saves only per-line ready declaration, hides prices and never deducts stock at declaration time',async()=>{
 const s=setup(),o=structuredClone(s.records.get(path)),input={id:'order',revision:2,action:'planed-material',index:0,text:'1 × 5 × 15 × 5',stock:'estoque2'};const result=await updateProduction(s.db,{uid:'owner',emailVerified:true},input,100);
 const after=s.records.get(path);assert.equal(after.itens[0].quantidade,5);assert.equal(after.itens[0].valor,500);assert.equal(after.itens[0].aplainadosProntosV1012.stock,'estoque2');assert.equal(result.order.itens[0].aplainadosProntosV1012.text,input.text);assert(!JSON.stringify(result).includes('preco'));assert(s.writes.every(p=>p===path||p.includes('/audit/')));
 const {aplainadosProntosV1012,...rest}=after.itens[0];assert.deepEqual(rest,o.itens[0]);assert.equal(after.total,500);
 const count=s.writes.length;await assert.rejects(updateProduction(s.db,{uid:'owner',emailVerified:true},input,101),/outra pessoa/);assert.equal(s.writes.length,count);
});
test('ready declaration rejects after preparation, unknown stock, too-short actual piece and unauthorized account',async()=>{
 for(const mode of ['load','short','stock','permission']){const s=setup(),cmd={id:'order',revision:2,action:'planed-material',index:0,text:'1 × 5 × 15 × 5',stock:'estoque1'};
 if(mode==='load')s.records.set('empresas/tenant/dados/sm2_carregamentos/registros/l',{producaoPendenteV388:{pedidoId:'order',itemIndex:0},cargaStatus:'montagem'});if(mode==='short')cmd.text='1 × 5 × 15 × 4';if(mode==='stock')cmd.stock='foreign';
 await assert.rejects(updateProduction(s.db,{uid:mode==='permission'?'seller':'owner',emailVerified:true},cmd,100));assert.equal(s.writes.length,0);assert(!s.records.get(path).itens[0].aplainadosProntosV1012);
 }
});

test('worker with production-only permission may declare ready pieces but receives no prices or stock write authority',async()=>{
 const s=setup();s.records.set('membros/worker',{empresaId:'tenant',ativo:true,papel:'employee',permissionsVersion:2,permissoes:{production:{read:true,write:true}}});const result=await updateProduction(s.db,{uid:'worker',emailVerified:true},{id:'order',revision:2,action:'planed-material',index:0,text:'1',stock:'estoque1'},100);assert.equal(result.order.itens[0].aplainadosProntosV1012.text,'1');assert(!JSON.stringify(result).includes('preco'));assert(!JSON.stringify(result).includes('valor'));assert(s.writes.every(path=>!path.includes('sm2_estoque')));
});
