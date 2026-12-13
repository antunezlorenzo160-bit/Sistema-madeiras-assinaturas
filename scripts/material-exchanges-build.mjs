import {readFileSync} from 'node:fs';
export function applyMaterialExchangesV990(app){
 if(app.includes('// MATERIAL_EXCHANGES_V990'))return app;
 const replace=(a,b)=>{if(!app.includes(a))throw Error('Troca: trecho ausente '+a.slice(0,100));app=app.replace(a,()=>b);};
 replace('function calcPreview(){','// MATERIAL_EXCHANGES_V990\n'+readFileSync(new URL('../ui/material-exchanges.js',import.meta.url),'utf8')+'\nfunction calcPreview(){');
 replace('function budgetExtraSnapshotV950(){return {','function budgetExtraSnapshotV950(){return {exchangeV990:exchangeSnapshotV990(),');
 replace('function fillBudgetExtrasV950(order={},contactOnly=false){','function fillBudgetExtrasV950(order={},contactOnly=false){exchangeRestoreV990(order,contactOnly);');
 replace('function renderOrcamento(){','function renderOrcamento(){exchangeRenderV990();');
 replace('if(o.creditIntentV978?.amountCents){','if(o.creditIntentV978?.amountCents||o.exchangeV990){');
 replace('>Confirmar compra</button>','>${o.exchangeV990?"Confirmar troca":"Confirmar compra"}</button>');
 replace('${o.creditAppliedV978?','${o.exchangeV990?`<p>Troca de materiais · ${o.exchangeV990.confirmed?"Confirmada":"A confirmar"} · ${o.exchangeV990.returnIds.length} comprovante(s) de devolução</p>`:""}${o.creditAppliedV978?');
 replace("button(actions,'Voltar às entregas',backToOrigins);","const exchangeStartV990=button(actions,'Trocar materiais',()=>beginExchangeV990([receipt]).catch(error=>status(error.message)));exchangeStartV990.dataset.exchangeStartV990='1';\n  button(actions,'Voltar às entregas',backToOrigins);");
 replace("  button(box,'Devolver',", "  button(box,'Trocar materiais',()=>{try{calculator.start(selected,state);}catch(error){status(error.message);}},true);\n  button(box,'Devolver',");
 // Launches use only the budget destination; the native order handles stock during delivery.
 replace('async function lancar(){','async function lancar(){\n if(!window.__smReturnCalcV973?.active()&&exchangeDraftV990&&document.querySelector(\'input[name="destinoLancamento"]:checked\')?.value!=="orcamento")return alert("Na troca, lance os substitutos no Orçamento.");');
 replace('function lancarComPacotesDigitados(){','function lancarComPacotesDigitados(){if(!window.__smReturnCalcV973?.active()&&exchangeDraftV990&&document.querySelector(\'input[name="destinoLancamento"]:checked\')?.value!=="orcamento")return alert("Na troca, lance os substitutos no Orçamento.");');
 // Confirmed replacement orders preserve commercial terms, including zero-credit exchanges.
 replace('async function guardarOrcamentoAtual(){','async function guardarOrcamentoAtual(){\n if(orcamentosGuardados.find(o=>o.id===(orcamentoGuardadoEmEdicao||window.__v456Session.getItem("sm_orcamento_guardado_em_edicao")))?.exchangeV990?.confirmed)return alert("Esta troca já foi confirmada. Preserve o pedido; registre nova devolução se necessário.");');
 replace('async function excluirOrcamentoGuardado(id){','async function excluirOrcamentoGuardado(id){\n if(orcamentosGuardados.find(o=>o.id===id)?.exchangeV990?.confirmed)return alert("Preserve a troca confirmada. Para materiais devolvidos use Trocas e devoluções.");');
 return app;
}
