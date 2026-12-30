import * as reference from '../public/linear-reference.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';import {randomUUID} from 'node:crypto';
import {isLastroInputV826,lastroLabelV826,isMeasuredTotalV825,isLastroM3V825,lastroEntryV825,linearEntryV744,isLinearTotalV744,linearMatchV744,linearRemainderV744,linearConferenceV744,linearUnitsV744,linearPieceTextV744} from '../public/linear-total.mjs';
const base={madeiraId:'wood',madeira:'Eucalipto',produto:'Cemalha',tipoMedida:'linear'},total=(metres=70)=>({...base,...linearEntryV744(metres,'')});
test('70 metres without a piece count is a total, while explicit length and pieces keep their original meaning',()=>{
 assert.deepEqual(linearEntryV744('70',''),{linearTotalV744:true,comprimento:0,quantidade:0,volume:70,volumeReal:70});assert.deepEqual(linearEntryV744('7','10'),{comprimento:7,quantidade:10,volume:70,volumeReal:70});assert.equal(linearEntryV744('70,5',' ').volume,70.5);assert.equal(linearPieceTextV744(total()),'—');
 for(const q of ['0','-1','1.5','x'])assert.throws(()=>linearEntryV744(70,q));for(const length of ['','0','-2','Infinity'])assert.throws(()=>linearEntryV744(length,''));
});
test('total metres consume matching products across lengths but never infer pieces from an unknown total',()=>{
 const pieces={...base,comprimento:7,quantidade:10,volume:70};assert.equal(linearMatchV744(pieces,total()),true);assert.equal(linearMatchV744({...pieces,produto:'Rodapé'},total()),false);assert.equal(linearMatchV744({...pieces,madeiraId:'pine',madeira:'Pinus'},total()),false);assert.equal(linearMatchV744(total(),pieces),false);
 const rest=linearRemainderV744(pieces,{...pieces,quantidade:65/7,volume:65});assert.equal(rest.volume,65);assert.equal(rest.quantidade,0);assert.equal(rest.comprimento,0);assert.equal(isLinearTotalV744(rest),true);
 assert.equal(linearRemainderV744(pieces,{...pieces,quantidade:9,volume:63}).quantidade,9);
});
test('combined load conference reserves known pieces first and reports missing metres without changing stock',()=>{
 const stock=[{...base,comprimento:7,quantidade:10,volume:70}],source={arr:stock,nome:'Estoque 1',verde:false},match=(a,b)=>linearMatchV744(a,b)??(a.comprimento===b.comprimento),before=JSON.stringify(stock),known={...base,comprimento:7,quantidade:1,volume:7};
 assert.equal(linearConferenceV744([total(63),known],()=>source,match,()=>false).length,0);const missing=linearConferenceV744([total(70),known],()=>source,match,()=>false);assert.equal(missing.length,1);assert.equal(missing[0].faltam,7);assert.equal(missing[0].solicitado,70);assert.equal(JSON.stringify(stock),before);
});
const raw=readFileSync(new URL('../public/index.html',import.meta.url),'utf8'),app=JSON.parse(raw.match(/const TEMPLATE\s*=\s*("(?:\\.|[^"\\])*")/)[1]);
function compiledContext(){
 const fields={};for(const id of ['calcMadeira','largura','espessura','comprimento','quantidade','precoM3','cadCmdp','nomeOrigemDestino'])fields[id]={value:'',checked:false,focus(){},select(){}};fields.calcMadeira.value='wood';fields.comprimento.value='70';fields.quantidade.value='';
 const unit={value:'pieces'};const queue=[],alerts=[],c={limparAvisoItemOrcamentoV1040(){},informarItemOrcamentoV1040(){},agendarSyncLancamentoV902(){},exchangeDraftV990:null,...reference,structuredClone,console,Date,crypto:{randomUUID},$:id=>fields[id]||{value:'',checked:false},document:{activeElement:null,getElementById:id=>id==='lastroChooseV826'?unit:null},window:{__v456Local:{durable:true},__smLoadDeductionJournal:{recover:()=>false,commit:async()=>{}},__smMergeLoadDeductionQueue:()=>[]},conexaoOnline:()=>false,lotePacotesEmCurso:false,conferirMedidaContadorPacotes(){},calcTypeValidateV829:()=>'',modoMedida:'linear',madeiras:[{id:'wood',nome:'Eucalipto'}],regraLinearSelecionadaV381:()=>({tipo:'Cemalha',precoVarejo:10.4}),servicosM3:{},destinoSelecionado:()=> 'orcamento',selecionarServicosLinear:()=>({}),isLastroInputV826,lastroLabelV826,lastroEntryV825,isLastroM3V825,isMeasuredTotalV825,linearEntryV744,isLinearTotalV744,linearMatchV744,linearRemainderV744,linearUnitsV744,linearPieceTextV744,alert:v=>alerts.push(v),confirm:()=>true,save(){},limparAvisosRegraV375(){},orcamento:[],lancamentos:[],carregamentos:[],estoque1Lancamentos:[],estoque2Lancamentos:[],movimentos:[],resumoOrcOculto:false,producaoCalcPendente:null,employeeCheckLoadWrite(){},employeeAssertWrite(){},exigirEscritaPlano(){},doc:()=>({}),db:{},nowBR:()=> '14/11/2026, 10:00:00',offlineOps:()=>[],STORAGE:{lancamentos:'rows',movimentos:'moves'},OFFLINE_OPS_KEY:'queue',atualizarPendenciasCadastroV457(){},atualizarTelasAposLancamento(){},calcPreview(){},atualizarPainelPacotes(){},setTimeout(){},enfileirarOffline:(...args)=>queue.push(args),COL:{orcamento:'quotes',cargas:'loads',estoque1:'stock1',estoque2:'stock2',movimentos:'moves'},normalizarBitolasCadastroV347:x=>x,attachPriceV710:x=>x,repriceBudgetV710(){},ehMadeiraVerde:()=>false,adicionarReferenciaPesoV420:x=>x,sessaoCargaAtual:'load',sincronizarOfflineOps:async()=>{},marcarSyncOk(){},atualizarStatusSync(){}};
 c.agendarSyncLancamentoV902=()=>{}; // Network scheduling is covered by launch-sync.test.mjs.
 vm.createContext(c);vm.runInContext(app.slice(app.indexOf('function linearReferenceCurrentRateV919('),app.indexOf('function linearReferenceCalcV919(')),c);
 const serviceStart=app.indexOf('function cobrarServicosLinear('),serviceEnd=app.indexOf('function selecionarServicosLinear(',serviceStart);vm.runInContext(app.slice(serviceStart,serviceEnd),c);c.aplicarCobrancaOrcamento=c.cobrarServicosLinear;
 c.lastroSelectedV828=()=>c.modoMedida==='m3'&&unit.value==='lastros';return {c,fields,queue,alerts,unit};
}
test('the real generated offline launch records 70 metres and R$728 without a 70 metre piece',async()=>{
 const s=compiledContext(),start=app.indexOf('async function lancar(){'),end=app.indexOf('// O número digitado adiciona pacotes',start);vm.runInContext(app.slice(start,end),s.c);await s.c.lancar();assert.deepEqual(s.alerts,[]);assert.equal(s.c.orcamento.length,1);const item=s.c.orcamento[0];assert.equal(item.volume,70);assert.equal(item.valor,728);assert.equal(item.quantidade,0);assert.equal(item.comprimento,0);assert.equal(item.linearTotalV744,true);assert.equal(s.queue.length,1);
});
test('an active exchange cannot send replacements directly to a load or stock',async()=>{
 const s=compiledContext(),start=app.indexOf('async function lancar(){'),end=app.indexOf('// O número digitado adiciona pacotes',start);
 s.c.exchangeDraftV990={sourceId:'return'};s.c.document.querySelector=()=>({value:'carga'});vm.runInContext(app.slice(start,end),s.c);
 await s.c.lancar();assert.equal(s.alerts.length,1);assert.match(s.alerts[0],/substitutos no Orçamento/);assert.equal(s.queue.length,0);assert.equal(s.c.orcamento.length,0);assert.equal(s.c.carregamentos.length,0);
});
test('the real generated stock deduction consumes metres and records unknown pieces without touching another product',async()=>{
 const s=compiledContext(),start=app.indexOf('function mesmaBitolaCarga(a,b){'),end=app.indexOf('function mesmaBitolaTransferencia(',start);s.c.estoque1Lancamentos=[{...base,id:'stock',comprimento:7,quantidade:10,volume:70,valor:728},{...base,id:'other',produto:'Rodapé',comprimento:7,quantidade:1,volume:7,valor:100}];vm.runInContext(app.slice(start,end),s.c);
 await s.c.salvarCargaComBaixa({...total(5),id:'out',preco:10.4,valor:52},'estoque1');const remaining=s.c.estoque1Lancamentos.find(i=>i.id==='stock');assert.equal(remaining.volume,65);assert.equal(remaining.quantidade,0);assert.equal(remaining.linearTotalV744,true);assert.equal(s.c.estoque1Lancamentos.find(i=>i.id==='other').volume,7);assert.equal(s.c.movimentos[0].quantidade,0);assert.equal(s.c.movimentos[0].volume,5);
});

test('the generated services helper charges total metres without inventing per-piece CMDP',()=>{
 const s=compiledContext();s.c.proximaMedidaComercial=n=>Math.ceil(n*2)/2;const result=s.c.cobrarServicosLinear({...total(),preco:10.4,compensarPerda:true,encaixe:true,encaixePercentual:10,friso:true,frisoPercentual:5});assert.equal(result.volumeReal,70);assert.equal(result.metrosCobrados,70);assert(Math.abs(result.valor-837.2)<1e-8);
 const pieces=s.c.cobrarServicosLinear({...base,...linearEntryV744('7.01','10'),preco:10.4,compensarPerda:true});assert.equal(pieces.metrosCobrados,75);
});
test('the generated offline transfer moves only the requested metres and preserves unknown piece counts',async()=>{
 const s=compiledContext(),matchStart=app.indexOf('function mesmaBitolaTransferencia('),matchEnd=app.indexOf('async function salvarTransferenciaEntreEstoques(',matchStart),start=app.indexOf('async function salvarTransferenciaEntreEstoquesOffline('),end=app.indexOf('// V375',start);vm.runInContext(app.slice(matchStart,matchEnd)+'\n'+app.slice(start,end),s.c);s.c.estoque1Lancamentos=[{...total(70),id:'stock',valor:728}];await s.c.salvarTransferenciaEntreEstoquesOffline({...total(20),id:'move',valor:208},'1para2');assert.equal(s.c.estoque1Lancamentos[0].volume,50);assert.equal(s.c.estoque2Lancamentos[0].volume,20);assert.equal(s.c.estoque2Lancamentos[0].quantidade,0);assert.equal(s.c.movimentos[0].quantidade,0);
});

test('quick conference fills missing metres without inventing pieces or individual lengths',()=>{
 const s=compiledContext(),start=app.indexOf('function prepararAjustesVirtuaisCargaV390('),end=app.indexOf('async function registrarAjustesConferenciaV390(',start);vm.runInContext(app.slice(start,end),s.c);const result=s.c.prepararAjustesVirtuaisCargaV390([{ref:total(70),faltam:5,fonte:{arr:s.c.estoque1Lancamentos}}],'load');assert.equal(result[0].entrada.volume,5);assert.equal(result[0].entrada.quantidade,0);assert.equal(result[0].entrada.comprimento,0);assert.equal(result[0].entrada.linearTotalV744,true);
});
test('insufficient metres fail before deductions and legacy piece launches remain unchanged',async()=>{
 const s=compiledContext(),start=app.indexOf('function mesmaBitolaCarga(a,b){'),end=app.indexOf('function mesmaBitolaTransferencia(',start);s.c.estoque1Lancamentos=[{...base,id:'stock',comprimento:7,quantidade:10,volume:70,valor:728}];vm.runInContext(app.slice(start,end),s.c);const before=JSON.stringify(s.c.estoque1Lancamentos);await assert.rejects(s.c.salvarCargaComBaixa({...total(80),id:'too-much',valor:832},'estoque1'),/ESTOQUE_INSUFICIENTE/);assert.equal(JSON.stringify(s.c.estoque1Lancamentos),before);assert.equal(s.queue.length,0);
 const a=app.indexOf('async function lancar(){'),b=app.indexOf('// O número digitado adiciona pacotes',a);vm.runInContext(app.slice(a,b),s.c);s.fields.comprimento.value='7';s.fields.quantidade.value='10';await s.c.lancar();assert.equal(s.c.orcamento[0].quantidade,10);assert.equal(s.c.orcamento[0].comprimento,7);assert.equal(s.c.orcamento[0].volume,70);assert.equal(s.c.orcamento[0].linearTotalV744,undefined);
});

test('the generated desktop/print table presents total metres with unknown pieces and no invented length',()=>{
 const s=compiledContext(),start=app.indexOf('function pcPlanilhaLinearHtml('),end=app.indexOf('function pcPlanilhaHtml(',start);Object.assign(s.c,{agruparItensMedida:rows=>rows,esc:v=>String(v||''),numCompOrc:n=>String(n),num2:n=>Number(n).toFixed(2),moeda:n=>Number(n).toFixed(2),botaoOpcaoOrc:()=>''});vm.runInContext(app.slice(start,end),s.c);const html=s.c.pcPlanilhaLinearHtml([{...total(70),valor:728,_ids:['line']}],'Metro linear',true,false);assert(html.includes('<td>—</td><td>Metragem total</td>'));assert(html.includes('70.00 m'));
});

test('decimal total metres tolerate only floating-point residue in the actual offline deduction',async()=>{
 const s=compiledContext(),start=app.indexOf('function mesmaBitolaCarga(a,b){'),end=app.indexOf('function mesmaBitolaTransferencia(',start);vm.runInContext(app.slice(start,end),s.c);s.c.estoque1Lancamentos=[{...total(0.1),id:'a',valor:1.04},{...total(0.7),id:'b',valor:7.28}];await s.c.salvarCargaComBaixa({...total(0.8),id:'out-decimal',valor:8.32},'estoque1');assert.equal(s.c.estoque1Lancamentos.length,0);
});

test('the real calculator top counter also previews total metres when quantity is empty',()=>{
 const s=compiledContext(),start=app.indexOf('function atualizarVolumeAntesLancamento(){'),end=app.indexOf('\n}\n',start)+3;s.fields.sumVolumeTopo={dataset:{},textContent:''};Object.assign(s.c,{num2:n=>Number(n).toFixed(2),num4:n=>Number(n).toFixed(4),quantidadePacotesPrevia:()=>0});vm.runInContext(app.slice(start,end),s.c);s.c.atualizarVolumeAntesLancamento();assert.equal(s.fields.sumVolumeTopo.textContent,'70.00 m');s.fields.comprimento.value='7';s.fields.quantidade.value='10';s.c.atualizarVolumeAntesLancamento();assert.equal(s.fields.sumVolumeTopo.textContent,'70.00 m');
});

test('m³ lastro stores measured dimensions and volume with no invented pieces',()=>{
 const x={madeiraId:'wood',tipoMedida:'m3',...lastroEntryV825(240,2.5,5.5)};assert.equal(x.quantidade,0);assert(Math.abs(x.volume-0.33)<1e-10);assert.equal(x.largura,240);assert.equal(x.comprimento,5.5);assert.equal(linearPieceTextV744(x),'1 Lstr');assert(Math.abs(linearUnitsV744(x)-0.33)<1e-10);assert.equal(linearMatchV744({...x,quantidade:1,lastroM3V825:false},x),false);
 for(const width of [0,-1,'x'])assert.throws(()=>lastroEntryV825(width,2.5,5.5));
});
test('real offline m³ lastro launch, stock deduction and conference preserve cubic volume and unknown count',async()=>{
 const s=compiledContext();s.c.modoMedida='m3';s.fields.largura.value='240';s.fields.espessura.value='2.5';s.fields.comprimento.value='5.5';s.fields.precoM3.value='2000';s.fields.calcTipoM3V829={value:'Forro'};s.fields.quantidade.value='3';s.unit.value='lastros';s.c.atualizarPrecoBitolaCalculadora=()=>{};s.c.volume=(l,e,c,q)=>l/100*e/100*c*q;s.c.proximaMedidaComercial=n=>n;s.c.validarControleVendaLargurasV353=()=>({ok:true});s.c.validarControleVendaComprimentosV370=()=>({ok:true});s.c.prepararProximoLancamentoM3=()=>{s.fields.quantidade.value=1;};
 const pricingStart=app.indexOf('function aplicarCobrancaOrcamento('),pricingEnd=app.indexOf('\n',pricingStart);vm.runInContext(app.slice(pricingStart,pricingEnd),s.c);
 const start=app.indexOf('async function lancar(){'),end=app.indexOf('// O número digitado adiciona pacotes',start);vm.runInContext(app.slice(start,end),s.c);await s.c.lancar();assert.deepEqual(s.alerts,[]);assert.equal(s.c.orcamento.length,1);const x=s.c.orcamento[0];assert.equal(x.quantidade,0);assert.equal(x.lastroM3V825,true);assert.equal(x.lastrosV826,3);assert.equal(x.tipoBitolaV829,'Forro');assert.equal(x.produto,'Forro');assert.equal(linearPieceTextV744(x),'3 Lstr');assert(Math.abs(x.volume-0.99)<1e-10);assert(Math.abs(x.valor-1980)<1e-8);assert.equal(s.fields.quantidade.value,1);
 const a=app.indexOf('function mesmaBitolaCarga(a,b){'),b=app.indexOf('function mesmaBitolaTransferencia(',a);vm.runInContext(app.slice(a,b),s.c);s.c.estoque1Lancamentos=[{...x,id:'stock',volume:1.98,valor:3960,lastrosV826:6}];await s.c.salvarCargaComBaixa({...x,id:'out'},'estoque1');assert(Math.abs(s.c.estoque1Lancamentos[0].volume-0.99)<1e-10);assert.equal(s.c.estoque1Lancamentos[0].quantidade,0);assert(Math.abs(s.c.movimentos[0].volume-0.99)<1e-10);assert.equal(s.c.movimentos[0].quantidade,0);assert.equal(s.c.movimentos[0].lastroM3V825,true);assert(Math.abs(s.c.estoque1Lancamentos[0].lastrosV826-3)<1e-8);
});

test('actual m³ next-launch reset restores one piece and printable lastro keeps dimensions without a piece count',()=>{
 const s=compiledContext();s.c.modoMedida='m3';s.fields.quantidade.value='';s.unit.value='lastros';s.fields.largura.setAttribute=()=>{};s.c.atualizarPrecoBitolaCalculadora=()=>{};s.c.requestAnimationFrame=()=>{};
 const a=app.indexOf('function prepararProximoLancamentoM3(){'),b=app.indexOf('// Renderizações fora da tela',a);vm.runInContext(app.slice(a,b),s.c);s.c.prepararProximoLancamentoM3();assert.equal(s.fields.quantidade.value,1);assert.equal(s.unit.value,'pieces');
 const x={madeiraId:'wood',madeira:'Eucalipto',tipoMedida:'m3',...lastroEntryV825(240,2.5,5.5)};const start=app.indexOf('function pcAgruparPreview('),end=app.indexOf('function pcPlanilhaLinearHtml(',start);s.c.pcItemNome=x=>x.madeira;s.c.arr=[x,{...x,id:'known',lastroM3V825:false,quantidade:1}];vm.runInContext(app.slice(start,end),s.c);const groups=s.c.pcAgruparPreview(s.c.arr,'m3');assert.equal(groups.length,2);const lastro=groups.find(g=>g.lastroM3V825);assert.equal(lastro.quantidade,0);assert.equal(lastro.largura,240);assert.equal(lastro.comprimento,5.5);
});

test('m³ requires an explicit quantity or Lastros keyword and never silently launches blank',async()=>{
 for(const value of ['Lastros','lastro',' Lstr. '])assert(isLastroInputV826(value));for(const value of ['',' ','1','lastros2','abc'])assert.equal(isLastroInputV826(value),false);
 const s=compiledContext();s.c.modoMedida='m3';s.fields.largura.value='240';s.fields.espessura.value='2.5';s.fields.comprimento.value='5.5';s.fields.quantidade.value='';const a=app.indexOf('async function lancar(){'),b=app.indexOf('// O número digitado adiciona pacotes',a);vm.runInContext(app.slice(a,b),s.c);await s.c.lancar();assert.equal(s.c.orcamento.length,0);assert.equal(s.queue.length,0);assert.match(s.alerts[0],/quantidade de peças ou de lastros/);assert.equal(lastroLabelV826({lastrosV826:2}),'2 Lstr');
});

test('Lastros selector keeps numeric quantity editable and calls preview in module scope',()=>{
 const tag=app.match(/<select[^>]*id="lastroChooseV826"[^>]*>/)?.[0];assert(tag);assert(!tag.includes('onchange'));
 const a=app.indexOf('// LASTRO_BUTTON_V827'),b=app.indexOf('// END_LASTRO_BUTTON_V827',a);let change,previews=0;const field={value:'3'},unit={value:'lastros',addEventListener:(event,fn)=>{assert.equal(event,'change');change=fn;}},c={document:{getElementById:()=>unit},$:()=>field,modoMedida:'m3',isLastroInputV826,calcPreview:()=>previews++};vm.createContext(c);vm.runInContext(app.slice(a,b),c);change();assert.equal(field.value,'3');assert.equal(previews,1);assert(c.lastroSelectedV828());unit.value='pieces';change();assert.equal(field.value,'3');assert.equal(c.lastroSelectedV828(),false);
});

test('grouped calculator rows sum lastros exactly once without turning them into pieces',()=>{
 const x={id:'a',madeiraId:'wood',tipoMedida:'m3',...lastroEntryV825(240,2.5,5.5,3)},c={isLastroM3V825,chaveAgrupamentoItem:()=> 'same',purchasePacketCountV755:()=>0};vm.createContext(c);const a=app.indexOf('function agruparItensResumoCalculadora('),b=app.indexOf('function fonteResumoAtual()',a);vm.runInContext(app.slice(a,b),c);const group=c.agruparItensResumoCalculadora([x,{...x,id:'b'}])[0];assert.equal(group.lastrosV826,6);assert.equal(group.quantidade,0);assert.equal(lastroLabelV826(group),'6 Lstr');
});

test('actual offline linear launch scales width and length, keeps reference snapshot and rejects missing width before writes',async()=>{
 const s=compiledContext(),ref=reference.linearReferenceDraftV919({enabled:true,widthCm:10,lengthM:3,retailPiece:30,wholesalePiece:24}),rule={tipo:'Cemalha',referenciaLinearV919:ref};s.c.regraLinearSelecionadaV381=()=>rule;
 const a=app.indexOf('async function lancar(){'),b=app.indexOf('// O número digitado adiciona pacotes',a);vm.runInContext(app.slice(a,b),s.c);
 await s.c.lancar();assert.equal(s.queue.length,0);assert.equal(s.c.orcamento.length,0);assert.match(s.alerts.pop(),/largura/);
 for(const [width,length,expected] of [[10,3,30],[20,3,60],[20,6,120]]){s.fields.largura.value=String(width);s.fields.comprimento.value=String(length);s.fields.quantidade.value='1';await s.c.lancar();const item=s.c.orcamento.at(-1);assert.equal(item.valor,expected);assert.equal(item.largura,width);assert.equal(item.volume,length);assert.equal(item.linearReferenceV919.retailPieceCents,3000);}
 assert.equal(s.queue.length,3);ref.retailPieceCents=6000;assert.equal(s.c.orcamento[0].linearReferenceV919.retailPieceCents,3000);assert.equal(s.c.orcamento[0].valor,30);
 s.fields.largura.value='20';s.fields.comprimento.value='70';s.fields.quantidade.value='';await s.c.lancar();assert.equal(s.c.orcamento.at(-1).valor,2800);assert.equal(s.c.orcamento.at(-1).quantidade,0);
});
test('linear metres with known widths never consume another width or legacy unknown-width stock',()=>{
 const request={...total(5),largura:20};assert.equal(linearMatchV744({...total(),largura:20},request),true);assert.equal(linearMatchV744({...total(),largura:10},request),false);assert.equal(linearMatchV744(total(),request),false);
});
test('actual offline launch uses the saved width table and records width/rate snapshots without extra network work',async()=>{
 const s=compiledContext(),rule={tipo:'Cemalha',largurasLinearV921:[{widthCm:10,retail:15,wholesale:14},{widthCm:20,retail:30,wholesale:28}]};s.c.regraLinearSelecionadaV381=()=>rule;
 const a=app.indexOf('async function lancar(){'),b=app.indexOf('// O número digitado adiciona pacotes',a);vm.runInContext(app.slice(a,b),s.c);s.fields.comprimento.value='3';s.fields.quantidade.value='2';await s.c.lancar();assert.equal(s.queue.length,0);assert.match(s.alerts.pop(),/largura/);
 s.fields.largura.value='20';await s.c.lancar();assert.equal(s.c.orcamento[0].valor,180);assert.equal(s.c.orcamento[0].preco,30);assert.equal(s.c.orcamento[0].largura,20);assert.equal(s.c.orcamento[0].volume,6);assert.equal(s.queue.length,1);assert.equal(s.c.orcamento[0].linearWidthsV921.length,2);rule.largurasLinearV921[1].retail=50;assert.equal(s.c.orcamento[0].linearWidthsV921[1].retail,30);assert.equal(s.c.orcamento[0].valor,180);
});
test('standard linear product accepts blank catalog width, ignores stale calculator width and saves its fixed metre price',async()=>{
 const s=compiledContext();s.c.regraLinearSelecionadaV381=()=>({tipo:'Rodapé',precoVarejo:8,precoAtacado:7,largurasLinearV921:null,referenciaLinearV919:null});
 const a=app.indexOf('async function lancar(){'),b=app.indexOf('// O número digitado adiciona pacotes',a);vm.runInContext(app.slice(a,b),s.c);s.fields.largura.value='20';s.fields.comprimento.value='3';s.fields.quantidade.value='2';await s.c.lancar();assert.deepEqual(s.alerts,[]);assert.equal(s.c.orcamento[0].valor,48);assert.equal(s.c.orcamento[0].largura,0);assert.equal(s.c.orcamento[0].preco,8);assert.equal(s.c.orcamento[0].volume,6);assert.equal(s.queue.length,1);
});
