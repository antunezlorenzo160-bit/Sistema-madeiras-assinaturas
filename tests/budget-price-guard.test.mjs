import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {templateOf,functionsOf} from '../scripts/lib/html-security-audit.mjs';
import {applyBudgetPriceGuardV1043} from '../scripts/budget-price-guard-build.mjs';
const raw=readFileSync(new URL('../public/index.html',import.meta.url),'utf8'),app=templateOf(raw),functions=functionsOf(app);
const row={id:'piece',madeira:'Teste Muse — conferência 1–6',tipoMedida:'m2',largura:100,comprimento:3,quantidade:1,volume:3,preco:0,valor:0};
function setup(status='pendente'){
 const dom=new JSDOM('<section id="orcamento"><div id="orcAtualPainel"></div><div id="listaOrcGuardados"><article id="orcGuardado_order"></article></div></section><p id="calcOrcamentoStatusV1040"></p><input id="precoM3" value="0">');
 const calls={write:0,credit:0},order={id:'order',status,itens:[structuredClone(row)]};
 const c=vm.createContext({document:dom.window.document,window:dom.window,console,orcamento:[structuredClone(row)],orcamentosGuardados:[order],confirmacoesPedidosV1039:new Set(),creditPrepareSharedDocumentV1003:async()=>{calls.credit++;},gravarDoc:async()=>{calls.write++;},alert:()=>assert.fail('native alert must not be used'),confirm:()=>assert.fail('native confirm'),prompt:()=>assert.fail('native prompt')});
 vm.runInContext(readFileSync(new URL('../ui/budget-price-guard.js',import.meta.url),'utf8')+'\n'+functions.get('guardarOrcamentoAtual')+'\n'+functions.get('confirmarCompraOrcamento'),c);
 return {dom,c,calls,order};
}
test('real save rejects the reported 3m2 zero-price draft before credit lookup or persistence, keeping the draft',async()=>{
 const s=setup();try{const before=JSON.stringify(s.c.orcamento);await s.c.guardarOrcamentoAtual();assert.equal(s.calls.write,0);assert.equal(s.calls.credit,0);assert.equal(JSON.stringify(s.c.orcamento),before);const status=s.dom.window.document.getElementById('budgetActionStatusV1043');assert.equal(status.getAttribute('role'),'status');assert.match(status.textContent,/100 cm × 3 m: sem preço por m²/);}finally{s.dom.window.close();}
});
test('real pending-order confirmation is blocked without opening a dialog or writing and releases the repeated-click guard',async()=>{
 const s=setup();try{const before=JSON.stringify(s.order);await s.c.confirmarCompraOrcamento('order');assert.equal(s.calls.write,0);assert.equal(s.c.confirmacoesPedidosV1039.size,0);assert.equal(s.dom.window.document.querySelector('dialog'),null);assert.equal(JSON.stringify(s.order),before);assert.match(s.dom.window.document.getElementById('orderActionStatusV1043').textContent,/substitua o item/);}finally{s.dom.window.close();}
});
test('later catalog correction cannot silently change a saved snapshot; an explicit replacement priced at 100 totals 300',()=>{
 const s=setup();try{const snapshot=JSON.stringify(s.order);s.c.madeiras=[{nome:row.madeira,regrasM2:[{larguras:'10 100',precoVarejo:100,precoAtacado:100}]}];assert.equal(s.c.validarPrecosOrcamentoV1043(s.order.itens),false);assert.equal(JSON.stringify(s.order),snapshot);const replacement={...row,preco:100,valor:300};assert.equal(s.c.validarPrecosOrcamentoV1043([replacement]),true);assert.equal(replacement.volume*replacement.preco,300);}finally{s.dom.window.close();}
});
test('existing confirmed zero-value document is flagged without changing status, price, total or item identities',async()=>{
 const s=setup('confirmado');try{const before=JSON.stringify(s.order);s.c.avisarPrecosDocumentosV1043();s.c.avisarPrecosDocumentosV1043();assert.equal(s.dom.window.document.querySelectorAll('.budget-price-warning-v1043').length,1);assert.match(s.dom.window.document.body.textContent,/Documento já confirmado: valores originais preservados/);await s.c.confirmarCompraOrcamento('order');assert.equal(JSON.stringify(s.order),before);assert.equal(s.calls.write,0);}finally{s.dom.window.close();}
});
test('an explicit full discount with a positive unit price is not confused with missing price; other modalities retain their behavior',()=>{
 const s=setup();try{assert.equal(s.c.validarPrecosOrcamentoV1043([{...row,preco:100,valor:0,desconto:100}]),true);assert.equal(s.c.validarPrecosOrcamentoV1043([{...row,tipoMedida:'m3'}]),true);assert.equal(s.c.validarPrecosOrcamentoV1043([{...row,preco:NaN}]),false);}finally{s.dom.window.close();}
});
test('untrusted catalog names stay literal text in action and stored-document warnings',()=>{
 const s=setup();try{s.order.itens[0].madeira='<img src=x onerror=alert(1)>';s.c.validarPrecosOrcamentoV1043(s.order.itens,'pedido','order');s.c.avisarPrecosDocumentosV1043();assert.equal(s.dom.window.document.querySelectorAll('img,script').length,0);assert.match(s.dom.window.document.body.textContent,/<img src=x/);}finally{s.dom.window.close();}
});
test('compiled price guards precede packet counters and save-side effects; targeted flows use in-app messages',()=>{
 const launch=functions.get('lancar'),save=functions.get('guardarOrcamentoAtual'),confirm=functions.get('confirmarCompraOrcamento');assert(launch.indexOf('validarPrecoM2CalculadoraV1043')<launch.indexOf('contadorPacotes++'));if(save.includes('creditPrepareSharedDocumentV1003'))assert(save.indexOf('validarPrecosOrcamentoV1043')<save.indexOf('creditPrepareSharedDocumentV1003'));assert(save.indexOf('validarPrecosOrcamentoV1043')<save.indexOf('orcamentosGuardados.push'));assert(!/\balert\(/.test(save));assert(!/\balert\(/.test(confirm));assert.equal(applyBudgetPriceGuardV1043(app),app);
});
