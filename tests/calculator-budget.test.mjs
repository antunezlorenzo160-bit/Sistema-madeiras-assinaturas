import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {JSDOM} from 'jsdom';
import {parseExpressionAt} from 'acorn';
import {calculatorDestinationV1040,calculatorDestinationsV1040} from '../public/calculator-destination.mjs';
import {applyCalculatorBudgetV1040} from '../scripts/calculator-budget-build.mjs';
const raw=readFileSync(new URL('../public/index.html',import.meta.url),'utf8'),app=JSON.parse(raw.match(/const TEMPLATE\s*=\s*("(?:\\.|[^"\\])*")/)[1]);
function fn(name){
 const m=new RegExp('(?:async\\s+)?function '+name+'\\s*\\(').exec(app);assert(m,'compiled '+name);
 return app.slice(m.index,parseExpressionAt(app,m.index,{ecmaVersion:'latest'}).end);
}
const modes=['m3','m2','linear','granel','m3fechado','unidade'];
test('mode preferences migrate the legacy selection once, with explicit valid defaults and existing mode restrictions',()=>{
 const p=calculatorDestinationsV1040(null,'estoque2');
 for(const mode of ['m3','m2','linear','unidade'])assert.equal(p[mode],'estoque2');
 assert.equal(p.granel,'orcamento');assert.equal(p.m3fechado,'orcamento');
 assert.equal(calculatorDestinationV1040('m3','plaina'),'plaina');
 for(const mode of modes.filter(m=>m!=='m3'))assert.notEqual(calculatorDestinationV1040(mode,'plaina'),'plaina');
 assert.equal(calculatorDestinationV1040('m3fechado','carga'),'orcamento');
 assert.equal(calculatorDestinationV1040('granel','estoque1'),'estoque1');
 assert.equal(calculatorDestinationsV1040(null,null).m3,'carga');
});
test('malformed preferences, unexpected destinations and injected selector syntax cannot become a destination',()=>{
 for(const saved of [null,[],42,'broken',{m3:'<img src=x>',m2:'"] [name=x',unidade:'plaina'}]){
  const p=calculatorDestinationsV1040(saved,'carga');assert.equal(p.m3,'carga');assert.equal(p.m2,'carga');assert.equal(p.unidade,'carga');
 }
 const saved=JSON.parse('{"m3":"estoque1","__proto__":{"polluted":true}}');
 assert.equal(calculatorDestinationsV1040(saved,'carga').m3,'estoque1');assert.equal({}.polluted,undefined);
});
function setup(storage=new Map(),mode='m3'){
 const start=app.indexOf('<section id="calculadora"'),end=app.indexOf('</section>',start);assert(start>=0&&end>start);
 const dom=new JSDOM('<body>'+app.slice(start,end+10)+'</body>',{url:'https://test.invalid'});
 const document=dom.window.document,calls={save:[],queue:[],write:[],navigation:[],paint:[],scheduled:0},alerts=[];
 let failSave=false,failPreferences=false;
 const c=vm.createContext({document,window:dom.window,console,Date,JSON,Object,Array,Set,Map,Number,String,Math,Promise,crypto:{randomUUID},Event:dom.window.Event,
 $:id=>document.getElementById(id),modoMedida:mode,lotePacotesEmCurso:false,contadorPacotesLigado:false,contadorPacotes:0,
 madeiras:[],orcamento:[],lancamentos:[],movimentos:[],carregamentos:[],estoque1Lancamentos:[],estoque2Lancamentos:[],
 exchangeDraftV990:null,producaoCalcPendente:null,orcamentoGuardadoEmEdicao:null,
 servicosM3:{endireitamento:0,aplainamento:0},resumoOrcOculto:false,
 COL:{orcamento:'budget-items',cargas:'loads',estoque1:'stock1',estoque2:'stock2',movimentos:'movements'},STORAGE:{orcamento:'budget'},
 alert:m=>alerts.push(m),setTimeout:()=>0,clearTimeout(){},
 conferirMedidaContadorPacotes(){},preencherSelects(){},preencherTiposLinearV381(){},atualizarPrecoBitolaCalculadora(){},posicionarQuantidadeLinear(){},
 unitCatalogRefreshV962(){},unitCalcModeV912(){},calcPreview(){},atualizarControleMadeiraVerde(){},atualizarIdentificacaoMovimento(){},repriceBudgetV710(){},
 renderLancamentos(){},aplicarCobrancaOrcamento:x=>x,attachPriceV710:x=>x,
 areaM2:(l,c,q)=>(l/100)*c*q,volume:(l,e,c,q)=>(l/100)*(e/100)*c*q,
 atualizarTelasAposLancamento:d=>calls.paint.push(d),
 save:keys=>{if(failSave)throw Error('disk');calls.save.push(keys);},
 agendarSyncLancamentoV902:()=>calls.scheduled++,
 enfileirarOffline:(col,id,data)=>calls.queue.push({col,id,data}),
 gravarDoc:async(col,id,data)=>calls.write.push({col,id,data}),
 abrirInicioDestinoV492:route=>calls.navigation.push(route),
 parseCalculatorNumberV903:v=>Number(v)
 });
 dom.window.__v456Local={getItem:key=>storage.get(key)||null,setItem:(key,v)=>{if(failPreferences)throw Error('disk');storage.set(key,v);}};
 vm.runInContext(readFileSync(new URL('../public/calculator-destination.mjs',import.meta.url),'utf8').replaceAll('export ','')+'\n'+readFileSync(new URL('../ui/calculator-budget.js',import.meta.url),'utf8'),c);
 vm.runInContext(readFileSync(new URL('../ui/budget-price-guard.js',import.meta.url),'utf8'),c);
 for(const name of ['lastroSelectedV828','atualizarDisponibilidadePlaina','atualizarEscolhaEstoqueCarga','atualizarPainelPacotes','aplicarModoMedida','destinoSelecionado','lancar'])vm.runInContext(fn(name),c);
 Object.assign(c,{estoqueCargaAtual:'estoque1'});
 const change=app.split('\n').find(line=>line.startsWith('document.querySelectorAll(\'input[name="destinoLancamento"]\').forEach(el=>el.addEventListener(\'change\',()=>{if(!el.checked)return;lembrarDestinoCalculadoraV1040'));
 assert(change,'built destination event handler');vm.runInContext(change,c);
 vm.runInContext('for(const b of document.querySelectorAll("[data-inicio-destino]"))b.onclick=()=>abrirInicioDestinoV492(b.dataset.inicioDestino);',c);
 const choose=value=>{const radio=[...document.querySelectorAll('input[name="destinoLancamento"]')].find(r=>r.value===value);assert(radio);radio.checked=true;radio.dispatchEvent(new dom.window.Event('change',{bubbles:true}));};
 const switchMode=value=>{c.modoMedida=value;c.aplicarModoMedida();};
 return {c,dom,document,calls,alerts,storage,choose,switchMode,selected:()=>document.querySelector('input[name="destinoLancamento"]:checked')?.value,close:()=>dom.window.close(),
 failSave:()=>failSave=true,failPreferences:()=>failPreferences=true};
}
test('real mode switch no longer overwrites the m3 selection; each mode returns to its remembered destination after reload',()=>{
 const storage=new Map([['destino_lancamento_v1','estoque2']]),s=setup(storage);
 s.switchMode('m3');assert.equal(s.selected(),'estoque2');
 s.switchMode('granel');assert.equal(s.selected(),'orcamento');assert.equal(storage.get('destino_lancamento_v1'),'estoque2');
 s.choose('estoque1');s.switchMode('m2');s.choose('orcamento');s.switchMode('m3');assert.equal(s.selected(),'estoque2');s.close();
 const reload=setup(storage);reload.switchMode('m3');assert.equal(reload.selected(),'estoque2');reload.switchMode('m2');assert.equal(reload.selected(),'orcamento');reload.switchMode('granel');assert.equal(reload.selected(),'estoque1');reload.close();
});
test('plaina survives a temporary incompatible mode; closed m3 allows explicit stock entry',()=>{
 const s=setup(new Map([['destino_lancamento_v1','plaina']]));
 s.switchMode('m3');assert.equal(s.selected(),'plaina');s.switchMode('linear');assert.equal(s.selected(),'carga');s.switchMode('m3');assert.equal(s.selected(),'plaina');
 s.switchMode('m3fechado');assert.equal(s.selected(),'orcamento');s.choose('estoque1');assert.equal(s.selected(),'estoque1');
 s.switchMode('unidade');assert.notEqual(s.selected(),'plaina');s.switchMode('m3');assert.equal(s.selected(),'plaina');s.close();
});
test('budget mode labels the launch action and exposes the real navigation to guardar without saving automatically',()=>{
 const s=setup();s.choose('orcamento');
 assert.equal(s.document.getElementById('btnLancar').textContent,'Adicionar ao orçamento');
 assert.match(s.document.getElementById('calcDestinoNotaV1040').textContent,/em edição.*Guardar orçamento/);
 assert.equal(s.document.getElementById('calcAbrirOrcamentoV1040').hidden,false);
 s.document.getElementById('calcAbrirOrcamentoV1040').click();assert.deepEqual(s.calls.navigation,['orcamento']);
 assert.equal(s.calls.save.length,0);assert.equal(s.calls.write.length,0);
 s.choose('carga');assert.equal(s.document.getElementById('calcAbrirOrcamentoV1040').hidden,true);assert.equal(s.document.getElementById('btnLancar').textContent,'Lançar peça');s.close();
});
test('packet toggle and mode repaint retain the budget label while other destinations keep their own launch labels',()=>{
 const s=setup();s.switchMode('m2');s.choose('orcamento');s.c.contadorPacotesLigado=true;s.c.atualizarPainelPacotes();
 assert.equal(s.document.getElementById('btnLancar').textContent,'Adicionar pacote ao orçamento');
 s.c.contadorPacotesLigado=false;s.c.atualizarPainelPacotes();assert.equal(s.document.getElementById('btnLancar').textContent,'Adicionar ao orçamento');
 s.choose('estoque1');assert.equal(s.document.getElementById('btnLancar').textContent,'Lançar m²');s.close();
});
function prepareM2(s){
 s.switchMode('m2');s.choose('orcamento');
 s.c.madeiras=[{id:'wood',nome:'Madeira fictícia',tipoCadastro:'m2',preco:10}];
 const select=s.document.getElementById('calcMadeira');select.replaceChildren(new s.dom.window.Option('Madeira fictícia','wood'));select.value='wood';
 for(const [id,value]of Object.entries({largura:10,espessura:2,comprimento:3,quantidade:10,precoM3:10}))s.document.getElementById(id).value=String(value);
}
test('actual launch adds one 3m2 item to the active budget and its existing queue; opening the budget cannot duplicate it',async()=>{
 const s=setup();prepareM2(s);await s.c.lancar();await Promise.resolve();
 assert.equal(s.alerts.length,0);assert.equal(s.c.orcamento.length,1);assert(Math.abs(s.c.orcamento[0].volume-3)<1e-10);assert.equal(Math.round(s.c.orcamento[0].valor*100),3000);
 assert.equal(s.calls.save.length,1);assert.equal(s.calls.queue.length,1);assert.equal(s.calls.write.length,0);assert.equal(s.calls.scheduled,1);assert.equal(s.calls.queue[0].col,'budget-items');
 assert.equal(s.c.movimentos.length,0);assert.equal(s.c.carregamentos.length,0);
 assert.match(s.document.getElementById('calcOrcamentoStatusV1040').textContent,/Item adicionado.*em edição/);
 s.document.getElementById('calcAbrirOrcamentoV1040').click();assert.equal(s.c.orcamento.length,1);assert.equal(s.calls.queue.length,1);assert.equal(s.calls.write.length,0);s.close();
});
test('invalid launch has no success feedback, queue or write',async()=>{
 const s=setup();prepareM2(s);s.document.getElementById('largura').value='0';s.c.informarItemOrcamentoV1040();
 await s.c.lancar();assert.equal(s.c.orcamento.length,0);assert.equal(s.calls.queue.length,0);assert.equal(s.calls.write.length,0);assert.equal(s.document.getElementById('calcOrcamentoStatusV1040').textContent,'');assert(s.alerts.length);s.close();
});
test('m2 width without a resolved price is rejected inline before packets, draft and queue change',async()=>{
 const s=setup();prepareM2(s);s.c.madeiras[0].preco=100;s.c.madeiras[0].regrasM2=[{larguras:'10',precoVarejo:100}];
 s.document.getElementById('largura').value='100';s.document.getElementById('quantidade').value='1';s.document.getElementById('precoM3').value='0';s.c.contadorPacotesLigado=true;s.c.contadorPacotes=7;
 await s.c.lancar();assert.equal(s.alerts.length,0);assert.equal(s.c.orcamento.length,0);assert.equal(s.calls.queue.length,0);assert.equal(s.calls.save.length,0);assert.equal(s.c.contadorPacotes,7);assert.equal(s.document.getElementById('largura').value,'100');assert.match(s.document.getElementById('calcOrcamentoStatusV1040').textContent,/100 cm × 3 m: sem preço/);s.close();
});
test('local save failure cannot claim successful inclusion or queue the failed item',async()=>{
 const s=setup();prepareM2(s);s.failSave();await s.c.lancar();
 assert.equal(s.calls.queue.length,0);assert.equal(s.calls.write.length,0);assert.equal(s.document.getElementById('calcOrcamentoStatusV1040').textContent,'');assert(s.alerts.length);s.close();
});
test('corrupt stored JSON falls back safely; a preference write failure is disclosed without claiming it will persist',()=>{
 const s=setup(new Map([['destinos_calculadora_v1040','{bad json']]));
 assert.equal(s.selected(),'carga');s.failPreferences();s.choose('orcamento');
 assert.equal(s.selected(),'orcamento');assert.match(s.document.getElementById('calcDestinoNotaV1040').textContent,/Não foi possível lembrar/);assert.equal(s.calls.write.length,0);s.close();
});
test('finishing is idempotent and compiled code keeps security/production routing guards and DOM-only new output',()=>{
 assert.equal(applyCalculatorBudgetV1040(app),app);
 const ui=readFileSync(new URL('../ui/calculator-budget.js',import.meta.url),'utf8');
 assert.doesNotMatch(ui,/innerHTML|insertAdjacentHTML|fetch\(|gravarDoc\(/);
 assert.match(app,/if\(!employeeTabAllowed\(nome\)\)return/);
 assert.match(app,/data-inicio-destino="orcamento"/);
});
