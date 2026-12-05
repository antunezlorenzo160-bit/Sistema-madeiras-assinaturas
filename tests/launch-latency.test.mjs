import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';import {applyDocumentPrices} from '../public/document-pricing.mjs';import {applyLaunchLatencyV901} from '../scripts/launch-latency-build.mjs';
const raw=readFileSync(new URL('../public/index.html',import.meta.url),'utf8'),app=JSON.parse(raw.match(/const TEMPLATE\s*=\s*("(?:\\.|[^"\\])*")/)[1]);
const part=(a,b)=>app.slice(app.indexOf(a),app.indexOf(b,app.indexOf(a)+a.length));
function pricing(){
 const policy={enabled:true,limits:{m3:1},revision:1};const row=(id,group,v,status='montagem')=>({id,grupoCargaId:group,volume:v,preco:100,valor:v*100,tipoMedida:'m3',cargaStatus:status,autoPriceV1:{retail:100,wholesale:80,policy}});
 const rows=[row('a','active',.6),row('b','active',.6),row('c','other',2),row('d','closed',2,'concluido')];const writes=[],ops=[];
 const c={console,JSON,Map,Set,Object,Date,lotePacotesEmCurso:false,parent:{__smEmployeeMember:()=>({papel:'admin'})},carregamentos:rows,lancamentos:rows.slice(),COL:{cargas:'loads'},STORAGE:{lancamentos:'summary'},window:{__v456Local:{setItem:(key,value)=>writes.push({key,value})}},adoptCurrentLoadPricingV730(){},applyDocumentPrices,aplicarCobrancaOrcamento:x=>x,cobrarServicosLinear:x=>x,priceLoadServices:x=>x,enfileirarOffline:(nome,id,obj)=>ops.push({nome,id,obj})};
 vm.createContext(c);vm.runInContext(part('function samePricedRowV782(','function repriceBudgetV710(')+part('function repriceLoadsV710(','async function pricePolicyRequestV710('),c);return {c,writes,ops,rows};
}
test('entry reprices every row of its own load across wholesale boundary, keeping other and closed loads fixed',()=>{
 const s=pricing();s.c.repriceLoadsV710(false,'active');assert.deepEqual(s.c.carregamentos.slice(0,2).map(x=>x.preco),[80,80]);assert.strictEqual(s.c.carregamentos[2],s.rows[2]);assert.strictEqual(s.c.carregamentos[3],s.rows[3]);assert.deepEqual(s.ops.map(x=>x.id),['a','b']);assert.equal(s.writes.length,2);
 const count=s.ops.length;s.c.repriceLoadsV710(false,'active');assert.equal(s.ops.length,count,'no duplicate operations for unchanged prices');
});
test('unscoped refresh still updates other open loads, but never closed document prices',()=>{
 const s=pricing();s.c.repriceLoadsV710();assert.deepEqual(s.c.carregamentos.map(x=>x.preco),[80,80,80,100]);assert.equal(s.ops.length,3);
});
test('all launch scopes are present, idempotent, and full save remains the default elsewhere',()=>{
 assert(app.includes('// LAUNCH_LATENCY_V901'));assert.equal(applyLaunchLatencyV901(app),app);
 assert(part('function save(','// Resumo da Calculadora:').includes('const incluir=Array.isArray(chaves)?new Set(chaves):null;'));
 assert(part('function renderLancamentos(){','// V377').includes('repriceLoadsV710(false,sessaoCargaAtual);'));
 const source=part('  async function salvarPreCargaSemBaixaV388(','  salvarCargaComBaixa=');assert(source.includes('atualizarFluxoCargaV388(true);'));assert(source.includes("save([STORAGE.lancamentos,'carregamentos_lancamentos_v1']);"));assert(source.includes("enfileirarOffline(COL.cargas,salvo.id,salvo,'set');"));
});
