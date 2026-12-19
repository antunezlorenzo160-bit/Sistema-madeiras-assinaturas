import {readFileSync} from 'node:fs';
export function applyCustomerCreditV978(app){
 if(app.includes('// CUSTOMER_CREDIT_V978'))return app;
 const replace=(a,b)=>{if(!app.includes(a))throw Error('Crédito: trecho ausente '+a.slice(0,100));app=app.replace(a,()=>b);};
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
 replace('<button data-tab="materialReturnsV970">','<button type="button" data-open-credit-v978>Créditos de clientes</button><button data-tab="materialReturnsV970">');
 replace('<button class="pc-nav-btn" data-pcnav="materialReturnsV970">','<button type="button" class="pc-nav-btn" data-open-credit-v978>Créditos de clientes</button><button class="pc-nav-btn" data-pcnav="materialReturnsV970">');
 replace('<fieldset class="budget-fields-v950"><legend>Ajustes do orçamento</legend>','<fieldset id="creditBudgetV978" class="budget-fields-v950 no-print" hidden><legend>Crédito do cliente</legend><p id="creditBudgetStatusV978" role="status"></p><label>Crédito a usar neste pedido (R$)<input id="creditBudgetAmountV978" inputmode="decimal" placeholder="0,00"></label><button type="button" class="btn btn-secondary" id="creditBudgetRefreshV978">Atualizar saldo</button><button type="button" class="btn btn-secondary" id="creditBudgetAllV978">Usar todo o saldo</button><p>O crédito será usado apenas ao confirmar a compra. Guardar o orçamento não consome saldo.</p></fieldset><fieldset class="budget-fields-v950"><legend>Ajustes do orçamento</legend>');
 replace('function calcPreview(){','// CUSTOMER_CREDIT_V978\n'+read('ui/order-customer-link.js')+'\n'+read('ui/customer-credit.js')+'\nfunction calcPreview(){');
 replace('function budgetExtraSnapshotV950(){return {','function budgetExtraSnapshotV950(validateCredit=true){return {clienteIdV938:customerIdForBudgetV938(),creditIntentV978:creditIntentV978(validateCredit),');
 replace('function fillBudgetExtrasV950(order={},contactOnly=false){','function fillBudgetExtrasV950(order={},contactOnly=false){creditRestoreV978(order,contactOnly);');
 // Saving local form state must not require a completed network balance query.
 app=app.replaceAll('...budgetExtraSnapshotV950(),','...budgetExtraSnapshotV950(false),');
 app=app.replaceAll('const extra=budgetExtraSnapshotV950();','const extra=budgetExtraSnapshotV950(false);');
 const chooseStart=app.indexOf('function usarClienteV492(c){'),chooseEnd=app.indexOf('\n',chooseStart);
 if(chooseStart<0||chooseEnd<0)throw Error('Seleção de cliente ausente.');
 const choose=app.slice(chooseStart,chooseEnd),chooseBody=choose.slice(choose.indexOf('{')+1,choose.lastIndexOf('}'));
 app=app.slice(0,chooseStart)+'function usarClienteV492(c){return creditSelectCustomerV1004(c,()=>{'+chooseBody+'});}'+app.slice(chooseEnd);
 // Consume only inside the native final-confirmation branch, after all prompts/validation.
 const start=app.indexOf('async function confirmarCompraOrcamento(id){'),end=app.indexOf('\nasync function ',start+1);if(start<0||end<0)throw Error('Confirmação nativa ausente.');
 let confirmation=app.slice(start,end);
 const marker='try{await gravarDoc(COL.orcamentosGuardados,id,atualizado)}catch(e){return}';
 if(!confirmation.includes(marker))throw Error('Gravação da confirmação nativa ausente.');
 confirmation=confirmation.replace(marker,'try{if(o.creditIntentV978?.amountCents){Object.assign(atualizado,await creditConfirmOrderV978(o,atualizado));}else{await gravarDoc(COL.orcamentosGuardados,id,atualizado)}}catch(e){alert(e.message);return}');
 app=app.slice(0,start)+confirmation+app.slice(end);
 replace('async function excluirOrcamentoGuardado(id){','async function excluirOrcamentoGuardado(id){\n if(orcamentosGuardados.find(o=>o.id===id)?.creditAppliedV978)return alert("Este pedido tem pagamento com crédito. Preserve o registro; para material devolvido, use Trocas e devoluções.");');
 // A paid order must keep the customer and commercial values used by its receipt.
 replace('async function guardarOrcamentoAtual(){','async function guardarOrcamentoAtual(){\n try{await creditPrepareSharedDocumentV1003({dataset:{shareDocument:"orcamento"}});}catch(error){alert(error.message);return;}\n if(orcamentosGuardados.find(o=>o.id===(orcamentoGuardadoEmEdicao||window.__v456Session.getItem("sm_orcamento_guardado_em_edicao")))?.creditAppliedV978)return alert("Este pedido já tem crédito aplicado como pagamento. Preserve seus valores e cliente; registre devoluções pelo menu Trocas e devoluções.");');
 replace('${budgetContactHtmlV950(o.dadosCliente||o.clienteDados)}','${o.creditAppliedV978?`<p>Crédito usado como pagamento: ${moeda(o.creditAppliedV978.amountCents/100)}</p>`:o.creditIntentV978?.amountCents?`<p>Uso de crédito previsto: ${moeda(o.creditIntentV978.amountCents/100)} (somente ao confirmar)</p>`:""}${budgetContactHtmlV950(o.dadosCliente||o.clienteDados)}');
 replace("button(actions,'Compartilhar link'","button(actions,'Crédito / devolver dinheiro',()=>window.__smCreditV978.open({kind:receipt.kind,sourceId:receipt.sourceId}));\n  button(actions,'Compartilhar link'");
 replace('data-share-document="pedido">Compartilhar link</button>', 'data-share-document="pedido">Compartilhar link</button>${finOwnerV722()&&status==="entregue"?`<button type="button" class="btn btn-secondary" data-order-customer-link-v1007="${esc(o.id)}">Vincular cliente</button>`:""}');
 // Keep the credit and net difference together with totals in screen, print and shared copy.
 replace("extraV950.centavos/100)\n}","extraV950.centavos/100);creditRenderSummaryV1002();\n}");
 replace('<div><span>Total</span><strong>${moeda(t.total)}</strong></div>', '<div><span>Total</span><strong>${moeda(t.total)}</strong></div>${creditSummaryHtmlV1002(o,Math.round(t.total*100))}');
 replace("{rotulo:'Total',valor:moeda(total.total)}]", "{rotulo:'Total',valor:moeda(total.total)},...creditDocumentSummaryV1002(extras,Math.round(total.total*100)).map(row=>({rotulo:row.label,valor:(row.cents<0?'− ':'')+moeda(Math.abs(row.cents)/100)}))]");
 return app;
}
