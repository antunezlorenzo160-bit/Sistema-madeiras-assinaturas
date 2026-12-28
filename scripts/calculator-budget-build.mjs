import {readFileSync} from 'node:fs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
export function applyCalculatorBudgetV1040(app){
 if(app.includes('// CALCULATOR_DESTINATION_V1040'))return app;
 const replace=(from,to)=>{
  if(app.split(from).length!==2)throw Error('Calculator budget V1040: missing or ambiguous anchor '+from.slice(0,100));
  app=app.replace(from,()=>to);
 };
 const start=app.indexOf("let destinoAtual='carga';"),end=app.indexOf('let estoqueCargaSalvo=',start);
 if(start<0||end<start)throw Error('Calculator budget V1040: initial preference missing');
 app=app.slice(0,start)+read('public/calculator-destination.mjs').replaceAll('export ','')+'\n'+read('ui/calculator-budget.js')+'\n'+app.slice(end);
 replace("  if(granel||fechado){const r=document.querySelector('input[name=\"destinoLancamento\"][value=\"orcamento\"]');if(r){r.checked=true;destinoAtual='orcamento';window.__v456Local.setItem('destino_lancamento_v1','orcamento')}}","  restaurarDestinoCalculadoraV1040();");
 replace("if(!el.checked)return;destinoAtual=el.value;window.__v456Local.setItem('destino_lancamento_v1',destinoAtual);","if(!el.checked)return;lembrarDestinoCalculadoraV1040(el.value);");
 replace("function destinoSelecionado(){const d=document.querySelector('input[name=\"destinoLancamento\"]:checked');if(d)destinoAtual=d.value;atualizarEscolhaEstoqueCarga();return destinoAtual||'carga'}","function destinoSelecionado(){const d=document.querySelector('input[name=\"destinoLancamento\"]:checked');if(d)destinoAtual=d.value;atualizarEscolhaEstoqueCarga();atualizarOrientacaoCalculadoraV1040();return destinoAtual||'carga'}");
 replace('  if(!lotePacotesEmCurso)conferirMedidaContadorPacotes();','  limparAvisoItemOrcamentoV1040();\n  if(!lotePacotesEmCurso)conferirMedidaContadorPacotes();');
 // Automatic compatibility fallbacks must not overwrite any remembered choice.
 replace("    window.__v456Local.setItem('destino_lancamento_v1',destinoAtual);\n  }\n}\nfunction atualizarEscolhaEstoqueCarga(){","  }\n}\nfunction atualizarEscolhaEstoqueCarga(){");
 replace("  destinoAtual='orcamento';window.__v456Local.setItem('destino_lancamento_v1',destinoAtual);","  destinoAtual='orcamento';");
 replace("  if(m2)$('btnLancar').textContent=contadorPacotesLigado?'Lançar pacote':'Lançar m²';","  if(m2)$('btnLancar').textContent=contadorPacotesLigado?'Lançar pacote':'Lançar m²';\n  atualizarOrientacaoCalculadoraV1040();");
 replace('<div id="identificacaoMovimento"','<div class="calc-orcamento-orientacao-v1040 no-print"><p id="calcDestinoNotaV1040"></p><p id="calcOrcamentoStatusV1040" role="status" aria-live="polite"></p><button type="button" class="btn btn-secondary" id="calcAbrirOrcamentoV1040" data-inicio-destino="orcamento" hidden>Abrir orçamento para guardar</button></div>\n<div id="identificacaoMovimento"');
 replace("      agendarSyncLancamentoV902();\n      return;\n    }else if(destino==='estoque1'||destino==='estoque2'){","      agendarSyncLancamentoV902();\n      informarItemOrcamentoV1040();\n      return;\n    }else if(destino==='estoque1'||destino==='estoque2'){");
 replace('</head>','<style id="calculator-budget-v1040">'+read('ui/calculator-budget.css')+'</style></head>');
 return app;
}
