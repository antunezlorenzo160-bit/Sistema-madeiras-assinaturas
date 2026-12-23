import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';import {randomUUID} from 'node:crypto';
import * as unit from '../public/unit-calculator.mjs';import {sheetItemTotals} from '../public/sheet-item-totals.mjs';import {catalogPricePair} from '../public/document-pricing.mjs';import {orderDocumentV767,orderLineUnitsV767} from '../public/order-document.mjs';import {mergeLoadDeductionQueue} from '../public/load-deduction-journal.mjs';
const wood={id:'wood1',tipoCadastro:'unidade',nome:'Eucalipto — Palanque — 10 × 10 cm × 2,20 m — 1ª',especie:'Eucalipto',produto:'Palanque',bitolaUnidadeV910:'10 × 10 cm × 2,20 m',qualidade:'1ª',preco:30,estoque:10};
test('unit entry snapshots identity, count and exact cents without inferred dimensions or services',()=>{
 const row=unit.unitEntryV912(wood,3);assert.equal(row.valor,90);assert.equal(row.quantidade,3);assert.equal(row.volume,3);assert.equal(row.tipoMedida,'unidade');assert.equal(row.comprimento,0);assert.equal(row.largura,0);assert.equal(row.espessura,0);assert.equal(row.qualidade,'1ª');assert.equal(row.bitolaUnidadeV910,wood.bitolaUnidadeV910);assert.equal(unit.unitEntryV912({...wood,preco:0.29},3).valor,.87);
 for(const q of ['',0,-1,1.5,Infinity,'NaN',1000001])assert.throws(()=>unit.unitEntryV912(wood,q));assert.throws(()=>unit.unitEntryV912({...wood,qualidade:'3ª'},1));assert.throws(()=>unit.unitEntryV912({...wood,preco:1.001},1));
});
test('stock never matches another grade, measure or catalog ID, even with same display name',()=>{
 const first=unit.unitEntryV912(wood,1);assert.equal(unit.unitSameStockV912(first,{...first}),true);for(const change of [{madeiraId:'other'},{qualidade:'2ª'},{bitolaUnidadeV910:'8×8 cm'},{tipoMedida:'m3'}])assert.equal(unit.unitSameStockV912(first,{...first,...change}),false);
 assert.equal(unit.unitSameStockV912({tipoMedida:'m3'},{tipoMedida:'m3'}),null);
});
test('quotes, included orders and printed totals keep units separate from cubic wood',()=>{
 const row=unit.unitEntryV912(wood,3),totals=sheetItemTotals([row],true);assert.equal(totals[0].unit,'un.');assert.match(totals[0].text,/3 un\./);assert.doesNotMatch(totals[0].text,/m³|m²|Peso/);assert.equal(catalogPricePair(row,wood).locked,true);assert.equal(orderLineUnitsV767(row).unit,'un.');const order=orderDocumentV767({id:'order',status:'confirmado',itens:[row],desconto:0});assert.equal(order.totalCents,9000);assert.equal(order.lines[0].bitolaUnidadeV910,wood.bitolaUnidadeV910);
 const changed=unit.unitRepriceV912({...row,quantidade:2});assert.equal(changed.valor,60);assert.equal(changed.volume,2);assert.equal(row.volume,3);
});
function opening(){
 const disk=new Map(),calls={commit:0,ops:0},c={...unit,Date,JSON,Map,Set,crypto:{randomUUID},madeiras:[{...wood}],estoque1Lancamentos:[],estoque2Lancamentos:[],movimentos:[],lancamentos:[],empresaV456:'company',lotePacotesEmCurso:false,COL:{madeiras:'woods',estoque1:'stock1',estoque2:'stock2',movimentos:'moves'},STORAGE:{madeiras:'woods',movimentos:'moves',lancamentos:'summary'},OFFLINE_OPS_KEY:'queue',exigirEscritaPlano(){},employeeCheckLoadWrite(){},employeeAssertWrite(){},doc:(db,col,id)=>({col,id}),db:{},nowBR:()=> '02/12/2026, 12:00:00',offlineOps:()=>JSON.parse(disk.get('queue')||'[]'),agendarSyncLancamentoV902(){calls.ops++;},window:{__smMergeLoadDeductionQueue:mergeLoadDeductionQueue,__smLoadDeductionJournal:{busy:false,recover:async()=>false,commit:async entries=>{calls.commit++;for(const[k,v]of entries)disk.set(k,v);}}}};
 vm.createContext(c);vm.runInContext(readFileSync(new URL('../ui/unit-calculator.js',import.meta.url),'utf8'),c);return {c,disk,calls};
}
test('opening stock is journaled once in stock1 with grade, queue and marker, not recreated on retry',async()=>{
 const s=opening();await s.c.unitPrepareOpeningV912(wood.id);assert.equal(s.calls.commit,1);assert.equal(s.c.estoque1Lancamentos.length,1);assert.equal(s.c.estoque1Lancamentos[0].quantidade,10);assert.equal(s.c.estoque2Lancamentos.length,0);assert.equal(s.c.movimentos[0].tipoCadastro,'unidade');assert(s.c.madeiras[0].unitOpeningPostedV912);assert.equal(JSON.parse(s.disk.get('queue')).length,3);
 s.c.estoque1Lancamentos=[];await s.c.unitPrepareOpeningV912(wood.id);assert.equal(s.calls.commit,1);assert.equal(s.c.estoque1Lancamentos.length,0,'consumed stock must never reappear');
});
test('permission, company change or disk failure leaves stock untouched and never claims a successful opening',async()=>{
 for(const failure of ['permission','company','disk']){const s=opening();if(failure==='permission')s.c.employeeAssertWrite=()=>{throw Error('permission');};if(failure==='company')s.c.window.__smLoadDeductionJournal.recover=async()=>{s.c.empresaV456='other';return false;};if(failure==='disk')s.c.window.__smLoadDeductionJournal.commit=async()=>{throw Error('disk');};await assert.rejects(()=>s.c.unitPrepareOpeningV912(wood.id));assert.equal(s.c.estoque1Lancamentos.length,0);assert.equal(s.c.movimentos.length,0);assert(!s.c.madeiras[0].unitOpeningPostedV912);if(failure==='disk')assert.equal(s.c.window.__smLoadRecoveryNeedsReload,true);}
});

test('real romaneio and commercial table render units, bitola and saved prices without cubic metrics',()=>{
 const raw=readFileSync(new URL('../public/index.html',import.meta.url),'utf8'),app=JSON.parse(raw.match(/const TEMPLATE\s*=\s*("(?:\\.|[^"\\])*")/)[1]);
 const section=(a,b)=>{const i=app.indexOf(a);assert(i>=0,a);return app.slice(i,app.indexOf(b,i+a.length));};
 const c={...unit,esc:s=>String(s),moeda:n=>'R$ '+Number(n).toFixed(2),nomeLinhaV392:r=>r.madeira,numCm:String,numCompOrc:String};vm.createContext(c);vm.runInContext(readFileSync(new URL('../ui/unit-calculator.js',import.meta.url),'utf8')+'\n'+section('  function gruposMedidasCargaV599(', '  function linhaTotalMedidaCargaV599(')+'\n'+section('  function blocoRomaneioV418(', '  function documentoRomaneioV418(')+'\n'+section('  function blocosEspeciesPdfV406(', '  // V415'),c);
 const row=unit.unitEntryV912(wood,3),group={titulo:wood.nome,itens:[row]};const packing=c.blocoRomaneioV418(group);assert.match(packing,/3 un\./);assert.match(packing,/10 × 10 cm/);assert.doesNotMatch(packing,/m³|m²|<td>0 cm|<td>0 m/);
 const commercial=c.blocosEspeciesPdfV406(new Map([['unit',{...group,itens:[{...row,_valorComercial:54}]}]]),true);assert.match(commercial,/R\$ 18.00\/un\./);assert.match(commercial,/R\$ 54.00/);assert.doesNotMatch(commercial,/m³|m²/);
});

test('unit warehouse entry and transfer commit stock/history/queue atomically and never cross grades',async()=>{
 const s=opening();await s.c.unitPrepareOpeningV912(wood.id);const second={...wood,id:'wood2',qualidade:'2ª',preco:22};s.c.estoque1Lancamentos.push({...unit.unitEntryV912(second,50),id:'second'});
 const incoming={...unit.unitEntryV912(wood,5),id:'incoming'};await s.c.unitStockTransactionV912(incoming,'estoque2');assert.equal(s.c.estoque2Lancamentos[0].quantidade,5);
 const transfer={...unit.unitEntryV912(wood,3),id:'transfer'};await s.c.unitStockTransactionV912(transfer,'1para2',true);assert.equal(s.c.estoque1Lancamentos[0].quantidade,7);assert.equal(s.c.estoque1Lancamentos[1].quantidade,50);assert.equal(unit.unitStockCountV912(s.c.estoque2Lancamentos,wood.id),8);assert.equal(s.c.movimentos.filter(row=>row.transferencia).length,2);const count=s.calls.commit;await s.c.unitStockTransactionV912(transfer,'1para2',true);assert.equal(s.calls.commit,count);
 const before=JSON.stringify([s.c.estoque1Lancamentos,s.c.estoque2Lancamentos,s.c.movimentos]);await assert.rejects(()=>s.c.unitStockTransactionV912({...unit.unitEntryV912(wood,100),id:'too-many'},'1para2',true),/ESTOQUE_INSUFICIENTE/);assert.equal(JSON.stringify([s.c.estoque1Lancamentos,s.c.estoque2Lancamentos,s.c.movimentos]),before);
});
test('unit entry disk and permission failures cannot partially change stock or movements',async()=>{
 for(const type of ['disk','permission']){const s=opening();await s.c.unitPrepareOpeningV912(wood.id);const before=JSON.stringify([s.c.estoque1Lancamentos,s.c.estoque2Lancamentos,s.c.movimentos]);if(type==='disk')s.c.window.__smLoadDeductionJournal.commit=async()=>{throw Error('disk');};else s.c.employeeAssertWrite=()=>{throw Error('permission');};await assert.rejects(()=>s.c.unitStockTransactionV912({...unit.unitEntryV912(wood,5),id:'new'},'estoque2'));assert.equal(JSON.stringify([s.c.estoque1Lancamentos,s.c.estoque2Lancamentos,s.c.movimentos]),before);}
});

test('shared summary keeps unit totals and snapshots distinct from m³ and other qualities',()=>{
 const rows=[{...unit.unitEntryV912(wood,3),id:'one'},{...unit.unitEntryV912({...wood,id:'second',nome:'Palanque 2ª',qualidade:'2ª',preco:22},4),id:'two'}];
 const c={Number,BigInt,Map,Set,JSON,documentoCompartilhadoPacotesV905:()=>0,chaveAgrupamentoItem:r=>r.id,organizarBlocosResumoV598:r=>r,agruparItensResumoCalculadora:r=>r,fonteResumoAtual:()=>rows,destinoSelecionado:()=> 'estoque1',lerEmpresaDocumentoV421:()=>({nome:'Empresa fictícia'}),pcItemNome:r=>r.madeira,isLinearTotalV744:()=>false,isLastroM3V825:()=>false,num4:n=>n.toFixed(4),num2:n=>n.toFixed(2),numCm:String,numCompOrc:String,moeda:String};vm.createContext(c);vm.runInContext(readFileSync(new URL('../ui/document-share.js',import.meta.url),'utf8').split('async function abrirCompartilhamentoDocumento')[0],c);
 const result=c.documentoCompartilhadoDados({dataset:{shareDocument:'resumo'}});assert.equal(result.itens[0].volume,'3 un.');assert.equal(result.itens[0].quantidade,'3 un.');assert.equal(result.itens[1].volume,'4 un.');assert.equal(result.totaisProdutos.length,2);assert.equal(result.totais.find(row=>row.rotulo==='Volume total').valor,'7 un.');assert.doesNotMatch(JSON.stringify(result),/m³/);
});

test('actual quote renderer includes unit rows and preserves their monetary total',()=>{
 // Exchange/credit panels are separate rendering boundaries, covered by their own suites.
 const raw=readFileSync(new URL('../public/index.html',import.meta.url),'utf8'),app=JSON.parse(raw.match(/const TEMPLATE\s*=\s*("(?:\\.|[^"\\])*")/)[1]);const i=app.indexOf('function renderOrcamento(){'),end=app.indexOf("$('orcDesconto').addEventListener",i),nodes=new Map();const node=id=>{if(!nodes.has(id))nodes.set(id,{innerHTML:'',textContent:'',value:'0',insertAdjacentHTML(where,html){this.innerHTML+=html;}});return nodes.get(id);};
 const row={...unit.unitEntryV912(wood,3),id:'quote',_ids:['quote']};const c={exchangeRenderV990(){},creditRenderSummaryV1002(){},window:{},budgetSurchargeInputV950:()=>({centavos:0,descricao:''}),...unit,orcamento:[row],lotePacotesEmCurso:false,servicosM3:{},document:{getElementById:node},$:node,repriceBudgetV710(){},priceDocumentNoticeV710(){},aplicarCobrancaOrcamento:unit.unitRepriceV912,ordenarGruposPorEspecie:x=>x,agruparItensMedida:x=>x,renderPdfOrcamentoPorEspecie(){},esc:String,moeda:n=>'R$ '+Number(n).toFixed(2),num4:n=>Number(n).toFixed(4),num2:n=>Number(n).toFixed(2)};vm.createContext(c);vm.runInContext(readFileSync(new URL('../ui/unit-calculator.js',import.meta.url),'utf8')+'\n'+app.slice(i,end),c);c.renderOrcamento();assert.match(node('tbOrcamento').innerHTML,/Madeiras por unidade/);assert.match(node('tbOrcamento').innerHTML,/3 un\./);assert.match(node('tbOrcamento').innerHTML,/R\$ 90.00/);assert.doesNotMatch(node('tbOrcamento').innerHTML,/m³/);assert.equal(node('orcTotal').textContent,'R$ 90.00');
});

test('unit charts distinguish grade and bitola and count warehouse movements as units',async()=>{
 const {aggregateChartInventory,aggregateChartMovements}=await import('../public/stock-charts.mjs');const rows=[unit.unitEntryV912(wood,3),unit.unitEntryV912({...wood,id:'two',qualidade:'2ª'},5),unit.unitEntryV912({...wood,id:'narrow',bitolaUnidadeV910:'8×8cm'},2)];const current=aggregateChartInventory(rows,{kind:'unidade'});assert.equal(current.rows.length,3);assert.equal(current.totals.total,10);
 const history=aggregateChartMovements([{...rows[0],tipoCadastro:'unidade',tipo:'entrada',origem:'Estoque 1',data:'02/12/2026'}],{kind:'unidade',stock:'estoque1',from:'2026-12-02',to:'2026-12-02'});assert.equal(history.totals.in,3);
});

test('actual unit launch refuses even quote changes while stock recovery is pending',async()=>{
 const raw=readFileSync(new URL('../public/index.html',import.meta.url),'utf8'),app=JSON.parse(raw.match(/const TEMPLATE\s*=\s*("(?:\\.|[^"\\])*")/)[1]),i=app.indexOf('async function lancar(){'),end=app.indexOf('// O número digitado',i);
 for(const pending of ['recovery','busy']){const alerts=[],c={exchangeDraftV990:null,modoMedida:'unidade',window:{__smLoadRecoveryNeedsReload:pending==='recovery',__smLoadDeductionJournal:{busy:pending==='busy'}},alert:message=>alerts.push(message)};vm.createContext(c);vm.runInContext(app.slice(i,end),c);await c.lancar();assert.equal(alerts.length,1);assert.match(alerts[0],/recuperar o estoque/);}
});
