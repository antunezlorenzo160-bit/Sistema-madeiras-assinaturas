import {applyClosedStockV1046} from './closed-stock-build.mjs';
import {applyBudgetPriceGuardV1043} from './budget-price-guard-build.mjs';
import {applyCompanyDocumentFieldsV1042} from './company-document-fields-build.mjs';
import {applyInterfacePolishV1041} from './interface-polish-build.mjs';
import {applyCalculatorBudgetV1040} from './calculator-budget-build.mjs';
import {applyOrdersV1039} from './orders-build.mjs';
import {applyStockSearchSummaryV1036} from './stock-search-summary-build.mjs';
import {applyMovementHistoryV1035} from './movement-history-build.mjs';
import {applyXssOutputContextsV1027} from './xss-output-contexts-build.mjs';
import {applyUniqueBlockIdsV1026} from './unique-block-ids-build.mjs';
import {applyOfflineStockQueueV1025} from './offline-stock-queue-build.mjs';
import {applyHtmlLoadActionsV1022} from './html-load-actions-build.mjs';
import {applyHtmlRecordActionsV1021} from './html-record-actions-build.mjs';
import {applyHtmlTextSafetyV1020} from './html-text-safety-build.mjs';
import {applySearchSelectV1016} from './search-select-build.mjs';
import {applyProductionMeasuresV1013} from './production-measures-build.mjs';
import {applyProductionPlanedV1012} from './production-planed-build.mjs';
import {applyPlanedStockV992} from './planed-stock-build.mjs';
import {applyMaterialExchangesV990} from './material-exchanges-build.mjs';
import {applyCustomerCreditV978} from './customer-credit-build.mjs';
import {applyClosedOrderDisplayV972} from './closed-order-display-build.mjs';
import {applyMaterialReturnsV970} from './material-returns-build.mjs';
import {applyBudgetExtrasV950} from './budget-extras-build.mjs';
import {applyCustomerHistoryV938} from './customer-history-build.mjs';
import {applyClosedOrderLoadV930} from './closed-order-load-build.mjs';
import {applyDirectedLoadListingV926} from './directed-load-listing-build.mjs';
import {appReleaseArtifactsV924} from './app-release-build.mjs';
import {linearReferencePreviewEntryV920} from './linear-reference-entry-build.mjs';
import {applyLinearReferenceV919} from './linear-reference-build.mjs';
import {applyCrmV913} from './crm-build.mjs';
import {applyUnitCalculatorV912,applyUnitReceiptOuterV912} from './unit-calculator-build.mjs';
import {applyUnitWoodV910} from './unit-wood-build.mjs';
import {applyLaunchLatencyV901} from './launch-latency-build.mjs';
import {applyLoadDeductionEfficiencyV796} from './load-deduction-efficiency-build.mjs';
import {applyOfflineSyncBatchesV794} from './offline-sync-batches-build.mjs';
import {applyLoadCompletionV792,applyOfflineSyncStateV792} from './load-completion-build.mjs';
import {applyLoadRecordIntegrityV791} from './load-record-integrity-build.mjs';
import {applyRomaneioTotalsV789} from './romaneio-totals-build.mjs';
import {applyRuntimeEfficiencyV782} from './runtime-efficiency-build.mjs';
import {applyDurableRecordStorageV779} from './durable-record-storage-build.mjs';
import {applyCompactStorageV778} from './compact-storage-build.mjs';
import {applyPacketBatchV777} from './packet-batch-build.mjs';
import {applyOrderDocumentBuildV767} from './order-document-build.mjs';
import {applyDeliveryReceiptOuterV765} from './delivery-receipt-build.mjs';
import {applyLinearTotalV744} from './linear-total-build.mjs';
import {readFileSync,writeFileSync,rmSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
export function financePreviewContext(context){return context!=='production';}
export function applyPendingPreview(html){
 const marker='const TEMPLATE=',start=html.indexOf(marker)+marker.length;let end=start+1;
 if(start<marker.length||html[start]!=='"')throw Error('Aplicação não encontrada.');
 for(;end<html.length;end++){if(html[end]==='\\'){end++;continue;}if(html[end]==='"'){end++;break;}}
 let app=JSON.parse(html.slice(start,end));if(app.includes('// PENDING_PREVIEW_V710'))return html;
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
 const replace=(a,b)=>{if(!app.includes(a)||app.indexOf(a)!==app.lastIndexOf(a))throw Error('Trecho da prévia mudou: '+a.slice(0,80));app=app.replace(a,()=>b);};
 // Enter is already handled by the customer search listener.
 replace('    onkeydown="if(event.key===\'Enter\'){event.preventDefault();buscarClientePedidos();}"\n','');
 const baseFields=`<div id="cadPrecosBaseM3" style="grid-column:1/-1;display:none">
   <div class="grid">
     <div><label for="cadBaseVarejoM3">Varejo base (R$/m³)</label><input id="cadBaseVarejoM3" type="number" min="0" step="0.01" inputmode="decimal" placeholder="Opcional"></div>
     <div><label for="cadBaseAtacadoM3">Atacado base (R$/m³)</label><input id="cadBaseAtacadoM3" type="number" min="0" step="0.01" inputmode="decimal" placeholder="Opcional"></div>
   </div>
   <small class="note">Cadastre bitolas quando precisarem de preço ou regra própria. As demais usam o preço-base da espécie.</small>
   <div><label for="cadTiposGeraisM3">Tipos gerais da espécie</label>
     <textarea id="cadTiposGeraisM3" rows="3" maxlength="1000" placeholder="Tábua&#10;Prancha&#10;Caibro"></textarea>
     <small class="note">Um tipo por linha. Os tipos gerais aparecem em qualquer espessura.</small>
   </div>
 </div>`;
 replace('<div id="cadBitolasBox"',baseFields+'<div id="cadBitolasBox"');
 replace('O preço da bitola é o preço-base. Se nenhuma regra se aplicar, ele será usado.','O preço preenchido na bitola tem prioridade sobre o preço-base da espécie.');
 replace("  $('cadBitolasBox').style.display=m3?'':'none';","  $('cadPrecosBaseM3').style.display=m3?'':'none';\n  $('cadBitolasBox').style.display=m3?'':'none';");
 replace("  const bitolas=cadastroTipo==='m3'?cadBitolasLer():[];",`  const bitolas=cadastroTipo==='m3'?cadBitolasLer():[];
  const tiposGeraisM3=cadastroTipo==='m3'?m3GeneralTypes($('cadTiposGeraisM3').value):[];
  const varejoBase=cadastroTipo==='m3'?Number($('cadBaseVarejoM3').value||0):0;
  const atacadoBase=cadastroTipo==='m3'?Number($('cadBaseAtacadoM3').value||0):0;
  if([varejoBase,atacadoBase].some(valor=>!Number.isFinite(valor)||valor<0))return alert('Informe preços-base válidos.');
  if(atacadoBase>0&&varejoBase>0&&atacadoBase>varejoBase&&!confirm('O Atacado base está maior que o Varejo base. Deseja salvar assim mesmo?'))return;`);
 replace("if(cadastroTipo==='m3'&&!bitolas.length)return alert('Adicione pelo menos uma bitola.');","if(cadastroTipo==='m3'&&!bitolas.length&&!varejoBase)return alert('Informe o varejo base ou cadastre uma bitola.');");
 replace("    precoVerde:cadastroTipo==='m3'?", "    precoBaseVarejoM3:varejoBase,precoBaseAtacadoM3:atacadoBase,tiposGeraisM3,\n    precoVerde:cadastroTipo==='m3'?");
 replace("$('cadPrecoVerde').value='';cadBitolasPreencher", "$('cadPrecoVerde').value='';$('cadBaseVarejoM3').value='';$('cadBaseAtacadoM3').value='';$('cadTiposGeraisM3').value='';cadBitolasPreencher");
 replace("  $('cadPrecoVerde').value=m.precoVerde||'';", `  $('cadPrecoVerde').value=m.precoVerde||'';
  const madeiraM3=(m.tipoCadastro||'m3')==='m3';
  $('cadBaseVarejoM3').value=madeiraM3?(m.precoBaseVarejoM3??(!m.bitolas?.length?m.preco:0))||'':'';
  $('cadBaseAtacadoM3').value=madeiraM3?(m.precoBaseAtacadoM3??(!m.bitolas?.length?m.precoAtacado:0))||'':'';
  $('cadTiposGeraisM3').value=madeiraM3?m3GeneralTypes(m.tiposGeraisM3).join('\\n'):'';`);
 replace('precoVerde:Number(x.precoVerde||0),estoque:', 'precoVerde:Number(x.precoVerde||0),precoBaseVarejoM3:Number(x.precoBaseVarejoM3||0),precoBaseAtacadoM3:Number(x.precoBaseAtacadoM3||0),tiposGeraisM3:m3GeneralTypes(x.tiposGeraisM3),estoque:');
 replace('    const base=Number(bitola.precoVarejo??bitola.preco??0);','    const base=Number(bitola.precoVarejo??bitola.preco??0)||Number(madeira?.precoBaseVarejoM3||0);');
 replace("  }else if(esp && bits.length){",`  }else if(Number(madeira?.precoBaseVarejoM3)>0&&(tipoBitolaV829||!exigeTipo)){
    const preco=Number(madeira.precoBaseVarejoM3);
    $('precoM3').value=preco;
    $('precoBitolaAoLado').textContent=moeda(preco)+'/m³';
    $('precoBitolaAoLado').classList.remove('sem-preco');
  }else if(exigeTipo||(esp&&bits.length)){`);
 replace('const baseVarejo=Number(b.precoVarejo??b.preco??0);','const baseVarejo=Number(b.precoVarejo??b.preco??0)||Number(m.precoBaseVarejoM3||0);');
 replace('const baseAtacado=Number(b.precoAtacado||0);','const baseAtacado=Number(b.precoAtacado||0)||Number(m.precoBaseAtacadoM3||0);');
 replace('      return cab+regras;',`      const varejo=Number(m.precoBaseVarejoM3||0),atacado=Number(m.precoBaseAtacadoM3||0);
      const base=varejo||atacado?\`<tr class="cad-m3-regra-v338"><td colspan="3">Preço-base da espécie</td><td>\${atacado?moeda(atacado):'—'}</td><td>\${varejo?moeda(varejo):'—'}</td></tr>\`:'';
      return cab+base+(base&&!bitsV347.length?'':regras);`);
 replace('    m.preco=Math.round((Number(m.preco||0)*fator+Number.EPSILON)*100)/100;',`    m.preco=Math.round((Number(m.preco||0)*fator+Number.EPSILON)*100)/100;
    if((m.tipoCadastro||'m3')==='m3'){
      for(const campo of ['precoBaseVarejoM3','precoBaseAtacadoM3']){
        if(Number(m[campo])>0)m[campo]=Math.round((Number(m[campo])*fator+Number.EPSILON)*100)/100;
      }
    }`);
 const pure=['public/linear-reference.mjs','public/document-pricing.mjs','public/compact-load-tables.mjs','public/compact-documents.mjs','public/sheet-item-totals.mjs','public/stock-charts.mjs','public/company-finance.mjs','public/load-transport.mjs','public/load-sales.mjs','public/minimum-profit.mjs','public/purchase-payments.mjs','public/customer-credit.mjs','public/sale-receipts.mjs','public/cash-book.mjs','public/stock-purchase.mjs','public/initial-stock.mjs','public/opening-stock-cost.mjs','public/finance-reconciliation.mjs','public/shared-trips.mjs','public/linear-total.mjs','public/log-purchase.mjs','public/log-labour.mjs','public/order-document.mjs','public/order-copy.mjs'].map(p=>read(p).replace(/^import .*;\n/gm,'').replaceAll('export ','')).join('\n');
 const helpers=read('ui/load-production-delivery.js')+'\n'+read('ui/preview-pricing.js')+'\n'+read('ui/compact-print-settings.js')+'\n'+read('ui/sheet-totals.js')+'\n'+read('ui/history-paint.js')+'\nsetTimeout(()=>startHistoryPaintV802(document,window),0);\n'+read('ui/stock-charts.js')+'\n'+read('ui/company-finance.js')+'\n'+read('ui/reports.js')+'\n'+read('ui/load-transport.js')+'\n'+read('ui/stock-purchase.js')+'\n'+read('ui/shared-trips.js')+'\n'+read('ui/log-purchase.js')+'\n'+read('ui/log-labour.js')+'\n'+read('ui/purchase-payments.js')+'\n'+read('ui/cash.js')+'\n'+read('ui/sale-receipts.js')+'\n'+read('ui/initial-debt.js')+'\n'+read('ui/desktop-dashboard.js')+'\n'+read('ui/delivery-receipt.js')+'\n'+read('ui/order-document.js');
 replace('function calcPreview(){','// PENDING_PREVIEW_V710\n'+pure+'\n'+helpers+'\nfunction calcPreview(){');
 app=app.replace('function calcPreview(){', 'function calcPreview(){calcPreviewBaseV710();stockPurchaseVisibilityV728();document.getElementById("pricePreviewV710")?.remove();previewDocumentValueV710();}\nfunction calcPreviewBaseV710(){');
 replace('orcamento.push(oi);','orcamento.push(attachPriceV710(oi,orcamento));\n      repriceBudgetV710();\n      Object.assign(oi,orcamento.find(i=>i.id===oi.id)||oi);');
 replace('function renderOrcamento(){\n  if(lotePacotesEmCurso)return;','function renderOrcamento(){\n  if(lotePacotesEmCurso)return;\n  repriceBudgetV710();\n  priceDocumentNoticeV710(orcamento,document.getElementById("orcamento"));');
 replace('function renderLancamentos(){\n  if(lotePacotesEmCurso)return;','function renderLancamentos(){\n  if(lotePacotesEmCurso)return;\n  repriceLoadsV710();\n  priceDocumentNoticeV710(typeof carregamentos!=="undefined"?carregamentos.filter(i=>i.grupoCargaId===sessaoCargaAtual&&i.cargaStatus==="montagem"):[],document.getElementById("resumoCalculadoraExport"));');
 replace('function renderLancamentos(){',read('ui/calculator-block-edit.js')+'\nfunction renderLancamentos(){');
 replace("  const mostrarValor=false; // valor removido do resumo da calculadora por pedido do usuário",`  const rowsByBlock=new Map();
  for(const row of fonteResumo){
    const chave=chaveBlocoResumoV598(row);
    if(!rowsByBlock.has(chave))rowsByBlock.set(chave,[]);
    rowsByBlock.get(chave).push(row);
  }
  const mostrarValor=false; // valor removido do resumo da calculadora por pedido do usuário`);
 replace("${medidasBlocoResumo?' — '+esc(medidasBlocoResumo):''}","${medidasBlocoResumo?' — '+esc(medidasBlocoResumo):''}${resumoBlocoBotao(chaveBlocoResumo,rowsByBlock,destino)}");

 replace('    carregamentos.push({...salvo});\n    lancamentos.push({...salvo});','    const priced=attachPriceV710(salvo,carregamentos.filter(i=>i.grupoCargaId===salvo.grupoCargaId));\n    Object.assign(salvo,priceLoadServices(priced));\n    carregamentos.push({...salvo});\n    lancamentos.push({...salvo});\n    repriceLoadsV710();\n    Object.assign(salvo,carregamentos.find(i=>i.id===salvo.id)||salvo);');
 // The reusable-client listener lives outside V407's closure; use its own field schema.
 replace('for(const[k]of camposClienteV407){const campo=form.querySelector(', 'for(const[k]of camposClientesV492){const campo=form.querySelector(');
 // V756: owner-only log purchases live inside Toras, backed by the private financial API.
 replace('import { iniciarCubagemToras, criarSincronismoToras } from "/toras.mjs";', 'import { iniciarCubagemToras, criarSincronismoToras, volumeToras, chaveEspecieToras, instalarAtalhosToras, prepararProximaToraV1048 } from "/toras.mjs";');
 replace('iniciarCubagemToras({...sincronismoListaToras,storage:', 'iniciarCubagemToras({montarFinanceiro:mountLogLabourV804,montarCompras:mountLogPurchaseV756,...sincronismoListaToras,storage:');
 // V755: purchase packets carry their true count even when measures were grouped.
 app=app.replaceAll('g.pacotes+=1','g.pacotes+=purchasePacketCountV755(x)');
 app=app.replaceAll('if(x.contadoComoPacote===true)g.pacotes', 'if(x.contadoComoPacote===true&&purchasePacketCountV755(x)>0)g.pacotes');
 replace('const pecasPacote=Number(x.quantidade||0);', 'const pacotesLinha=purchasePacketCountV755(x),pecasPacote=pacotesLinha>0?Number(x.purchasePiecesPerPacketV755||x.quantidade||0):0;');
 replace('g.pecasTotal+=pecasPacote;', 'g.pecasTotal+=Number(x.quantidade||0);');
 replace("const k=chaveAgrupamentoItem(x)+(t==='m2'?`|Q${Number(x.quantidade||0).toFixed(6)}`:'');", "const k=chaveAgrupamentoItem(x)+(t==='m2'?`|Q${Number(x.purchasePiecesPerPacketV755||x.quantidade||0).toFixed(6)}`:'');");
 replace('pecasPacote:Number(x.quantidade||0)', 'pecasPacote:Number(x.purchasePiecesPerPacketV755||x.quantidade||0)');
 // V761: stock rows show total pieces; unknown packet counts never mix with counted packets.
 const replaceStockV761=(a,b)=>{const start=app.indexOf('function renderPlanilhasM3Especies(){'),next=app.indexOf("\ndocument.querySelectorAll('.planilha-estoque-btn')",start+20),end=next<0?app.length:next,source=app.slice(start,end);if(start<0||!source.includes(a)||source.indexOf(a)!==source.lastIndexOf(a))throw Error('Trecho m² mudou: '+a.slice(0,80));app=app.slice(0,start)+source.replace(a,()=>b)+app.slice(end);};
 replaceStockV761('<thead><tr><th>pk</th><th>pç</th><th>largura</th><th>comprimento</th><th>área</th></tr></thead>', '<thead><tr><th>pacotes</th><th>peças totais</th><th>largura</th><th>comprimento</th><th>área</th></tr></thead>');
 replaceStockV761('<td>${g.pecasPacote}pç</td>', '<td>${g.pecasTotal}pç</td>');
 replaceStockV761('if(x.contadoComoPacote===true&&purchasePacketCountV755(x)>0)g.pacotes+=purchasePacketCountV755(x);', 'if(pacotesLinha>0)g.pacotes+=pacotesLinha;');
 replaceStockV761("<td>${g.pacotes>0?g.pacotes:(g.semContador>0?'—':'0')}</td>", "<td>${g.pacotes>0?g.pacotes:(g.semContador>0?'—':'0')}${g.pacotes>0?'<small class=\"packet-size-v761\">'+g.pecasPacote+' pç/pct</small>':''}</td>");
 replaceStockV761('const pacotes=filtrados.filter(x=>x.contadoComoPacote===true).length;', 'const pacotes=filtrados.reduce((sum,x)=>sum+purchasePacketCountV755(x),0);');
 replaceStockV761('<small>Pacotes nesta largura</small>', '<small>Pacotes informados nesta largura</small>');
 replaceStockV761('<td><strong>${pacotesComp} pct</strong></td>', "<td><strong>${pacotesComp>0?pacotesComp+' pct':'—'}</strong></td>");
 replaceStockV761("${blocos||'<div class=\"empty\">Sem peças nesta largura.</div>'}", "<p class=\"note packet-note-v761\">Peças totais incluem os pacotes. — indica quantidade de pacotes não informada.</p>${blocos||'<div class=\"empty\">Sem peças nesta largura.</div>'}");
 // V765: signed orders share the existing recipient link, without downloading a PDF.
 if(financePreviewContext(process.env.CONTEXT)){
  const surplusMathStart=app.indexOf('function numeroProd(v){'),surplusMathEnd=app.indexOf('function chaveUsoProducaoCalc(',surplusMathStart);
  if(surplusMathStart<0||surplusMathEnd<0)throw Error('Cálculo das sobras não encontrado.');
  replace(app.slice(surplusMathStart,surplusMathEnd),read('public/production-surplus.mjs').replaceAll('export ','')+'\n'+read('ui/production-surplus.js')+'\n');
  const surplusStart=app.indexOf('    const sobras=calc.sobras&&calc.sobras.length?');
  const surplusEnd=app.indexOf('\n',surplusStart);
  if(surplusStart<0||surplusEnd<0)throw Error('Lista de sobras não encontrada.');
  replace(app.slice(surplusStart,surplusEnd),'    const sobras=productionSurplusHtml(o,n,calc);');

  replace('      const nome=nomeClienteCargaV407(itens);\n','');
  replace('<div class="v392-carga-ident"><strong>${esc(nome)} • ${esc(totais)}</strong>',
    '<div class="v392-carga-ident"><strong>Carregamento · ${esc(totais)}</strong>');
  replace('.v392-carga-topo{padding:12px;display:flex;justify-content:space-between;gap:12px;align-items:flex-start;flex-wrap:wrap}',
    '.v392-carga-topo{padding:12px;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:12px;align-items:start}');
  replace('.v392-carga-ident{min-width:0;flex:1}', '.v392-carga-ident{min-width:0;overflow-wrap:anywhere}');
  replace('.v392-carga-acoes{display:flex;gap:7px;flex-wrap:wrap;justify-content:flex-end}',
    '.v392-carga-acoes{grid-column:1/-1;min-width:0;display:flex;gap:7px;flex-wrap:wrap;justify-content:flex-start}');
  replace('display:block;width:300px;max-width:100%;height:auto;background:#fff;border:1px solid #bbb',
    'display:block;width:min(100%,220px);height:auto;aspect-ratio:3/1;object-fit:contain;box-sizing:border-box;padding:3px;background:#fff;border:1px solid #bbb');

 }
  replace('Será criado um link de confirmação para o cliente. O pedido ficará entregue e aguardará a assinatura.','O cliente pode confirmar o recebimento pelo link da promissória.');
  replace('Conecte à internet para gerar o link e registrar a entrega com segurança.','Conecte à internet para registrar a entrega.');
  replace('convite=await parent.__v456CreateDeliverySignature(id);\n  }catch(e)',"convite=await parent.__v456CreateDeliverySignature(id,'mark-delivered');\n  }catch(e)");
  replace('Não foi possível registrar a entrega nem gerar o link.','Não foi possível registrar a entrega.');
  replace('  window.mostrarConviteAssinaturaV683?.(convite);\n}', '}');
  const legacyButton=/<button class="btn btn-secondary" onclick="reabrirConviteAssinaturaV683\('[^']*'\)">Ver link e código da assinatura<\/button>/;
  if(!legacyButton.test(app))throw Error('Botão antigo de assinatura não encontrado.');
  app=app.replace(legacyButton,'<span>A entrega é confirmada pelo link da promissória.</span>');
  const legacyFunction=/async function reabrirConviteAssinaturaV683\(id\)\{[\s\S]*?\nwindow\.reabrirConviteAssinaturaV683=reabrirConviteAssinaturaV683;/;
  if(!legacyFunction.test(app))throw Error('Ação antiga de assinatura não encontrada.');

 replace('<div class="row-actions no-print" style="margin:0"><button class="btn btn-secondary" onclick="copiarBloco(\'orcGuardado_${o.id}\')">', '<div class="row-actions no-print" style="margin:0">${status===\'entregue\'&&o.assinaturaStatus===\'assinado\'?`<button type="button" class="btn btn-primary" data-delivery-receipt-v765="${esc(o.id)}">Compartilhar comprovante</button>`:\'\'}<button class="btn btn-secondary" onclick="copiarBloco(\'orcGuardado_${o.id}\')">');
 replace(" if(control.dataset?.employeeContinueLoad)", " if(control.dataset?.deliveryReceiptV765)return parent.__smEmployeeCan('orders');\n if(control.dataset?.employeeContinueLoad)");
 replace(`onclick="copiarBloco('resumoCalculadoraExport')">Copiar resumo</button>`,'data-share-document="resumo">Compartilhar link</button>');
 replace('id="btnCopiarResumoOrc">Copiar resumo</button>','data-share-document="orcamento">Compartilhar link</button>');
 const budgetCopy='async function copiarResumoOrcamento(){';
 const budgetCopyBinding="$('btnCopiarResumoOrc').addEventListener('click',copiarResumoOrcamento);";
 const copyStart=app.indexOf(budgetCopy),copyEnd=app.indexOf(budgetCopyBinding,copyStart);
 if(copyStart<0||copyEnd<0)throw Error('Trecho de cópia do orçamento não encontrado.');
 replace(app.slice(copyStart,copyEnd+budgetCopyBinding.length),'');
 replace(`onclick="copiarBloco('orcGuardado_\${o.id}')">Copiar</button>`,'data-share-document="pedido">Compartilhar link</button>');
 replace("data-share-document=\"pedido\">Compartilhar link</button>","data-share-document=\"pedido\">Compartilhar link</button>${finOwnerV722()&&['confirmado','entregue'].includes(status)?`<button type=\"button\" class=\"btn btn-secondary\" data-promissoria-order=\"${esc(o.id)}\">Promiss\u00f3ria</button>`:''}");
 replace('function resolverBloco(alvo){',read('ui/persistent-transfer-link.js')+'\n'+read('ui/document-share.js')+'\nfunction resolverBloco(alvo){');
 replace(" if(control.dataset?.deliveryReceiptV765)",` if(control.dataset?.shareDocument){
  if(control.dataset.shareDocument==='resumo')return employeeSelectedDestination()!=='carga'&&employeeDestinationAllowed();
  return parent.__smEmployeeCan(control.dataset.shareDocument==='pedido'?'orders':'budgets');
 }
 if(control.dataset?.deliveryReceiptV765)`);
 // V752: remove the optional identification helper requested by the user.
 replace('<small id="ajudaIdentificacaoMovimento" class="muted">Opcional. Se não preencher, o histórico mostrará —.</small>', '');
 // V751: short labels for the calculator load actions; handlers stay untouched.
 replace("guardar.textContent='Guardar carregamento'", "guardar.textContent='Guardar carga'");
 replace("bg.textContent=carga?'Fechar carregamento':'Guardar resumo'", "bg.textContent=carga?'Fechar carga':'Guardar resumo'");
 replace("bn.textContent=carga?'Novo carregamento':'Novo resumo'", "bn.textContent=carga?'Nova carga':'Novo resumo'");
 replace("bl.textContent=carga?'Apagar carregamento':'Apagar resumo'", "bl.textContent=carga?'Apagar carga':'Apagar resumo'");
 // Desktop edge scrolling passes through editable fields; pointerdown still stops it.
 replace("function alvoBordaV514(x,y,direcao){let el=document.elementFromPoint(x,y);","function alvoBordaV514(x,y,direcao){let el=document.elementFromPoint(x,y);const campo=el?.closest('input,textarea,select,[contenteditable]:not([contenteditable=\"false\"])');if(campo)el=campo.parentElement;");
 replace("if(sobre?.closest('input,textarea,select,[role=\"dialog\"],#calcFerramentasV492'))fator=0;","const campo=sobre?.closest('input,textarea,select,[contenteditable]:not([contenteditable=\"false\"])');if(sobre?.closest('[role=\"dialog\"]')||(sobre?.closest('#calcFerramentasV492')&&!campo))fator=0;");
 // Mobile keeps the native keyboard focused while launch completes, and honors explicit hiding.
 replace('function prepararProximoLancamentoM3(){', 'function prepararProximoLancamentoM3(){\n  if(window.__smCalcKeyboardV733?.canResetAfterLaunch()===false)return;');
 replace('async function lancar(){', 'async function lancar(){\n  window.__smCalcKeyboardV733?.beginLaunch();');
 replace("      largura.value='';\n      largura.focus({preventScroll:true});\n      largura.select();", "      if(largura.value!==''||window.__smCalcKeyboardV733?.canRestoreFocus(largura)===false)return;\n      if(document.activeElement!==largura)largura.focus({preventScroll:true});\n      largura.select();");
 app=app.replaceAll("setTimeout(()=>{ $('comprimento').focus(); $('comprimento').select(); },0);", "setTimeout(()=>{const field=$('comprimento');if(window.__smCalcKeyboardV733?.canRestoreFocus(field)===false)return;if(document.activeElement!==field)field.focus();field.select();},0);");
 for(const id of ['volumeGranelV384','volumeFechadoV387']){
  app=app.replaceAll("setTimeout(()=>{try{$('"+id+"').focus();$('"+id+"').select()}catch(e){}},0)","setTimeout(()=>{try{const field=$('"+id+"');if(window.__smCalcKeyboardV733?.canRestoreFocus(field)===false)return;if(document.activeElement!==field)field.focus();field.select();}catch(e){}},0)");
  app=app.replaceAll("setTimeout(()=>{try{$('"+id+"')?.focus();$('"+id+"')?.select()}catch(e){}},0)","setTimeout(()=>{try{const field=$('"+id+"');if(window.__smCalcKeyboardV733?.canRestoreFocus(field)===false)return;if(document.activeElement!==field)field?.focus();field?.select();}catch(e){}},0)");
 }
 app=app.replaceAll("if(!ativo||ativo.tagName!=='INPUT')$('largura').focus({preventScroll:true});", "if((!ativo||ativo.tagName!=='INPUT')&&window.__smCalcKeyboardV733?.canRestoreFocus($('largura'))!==false)$('largura').focus({preventScroll:true});");
 replace("if(modoMedida==='granel')$('volumeGranelV384')?.focus();else if(modoMedida==='m3fechado')$('volumeFechadoV387')?.focus();else $('largura').focus()", "const nextField=modoMedida==='granel'?$('volumeGranelV384'):modoMedida==='m3fechado'?$('volumeFechadoV387'):$('largura');if(window.__smCalcKeyboardV733?.canRestoreFocus(nextField)!==false&&document.activeElement!==nextField)nextField?.focus({preventScroll:true})");
 replace("control.dataset?.reportView==='finance'","['finance','cash'].includes(control.dataset?.reportView)");
 replace("control.closest?.('#financePanelV722')","control.closest?.('#financePanelV722,#sharedTripsV741,#torasPurchasesV756,#logLabourV804,#cashPanelV759')");
 app=app.replace('</body>','<script id="mobile-calculator-keyboard-v733">'+read('ui/mobile-calculator-keyboard.js')+'</script></body>');
 app=app.replace('</head>','<style id="mobile-calculator-keyboard-v733-style">'+read('ui/mobile-calculator-keyboard.css')+'</style></head>');
 // New stock exits keep an immutable instant for cost chronology, including offline recovery.
 replace("    const mov={\n      id:crypto.randomUUID(),\n      ...(ehCarga?", "    const mov={\n      costRecordedAtV728:Date.now(),\n      id:crypto.randomUUID(),\n      ...(ehCarga?");
 replace("const mov={id:crypto.randomUUID(),data:nowBR(),madeira:item.madeira,madeiraId:item.madeiraId,tipo:'entrada',origem:nome,", "const mov={id:crypto.randomUUID(),costRecordedAtV728:Date.now(),data:nowBR(),madeira:item.madeira,madeiraId:item.madeiraId,tipo:'entrada',origem:nome,");
 // Opt-in purchase capture happens before the legacy stock arrays or offline queue are touched.
 replace("      const eh2=destino==='estoque2',col=eh2?COL.estoque2:COL.estoque1,nome=eh2?'Estoque 2':'Estoque 1';", "      if(stockPurchaseCaptureV728(item,destino))return;\n      const eh2=destino==='estoque2',col=eh2?COL.estoque2:COL.estoque1,nome=eh2?'Estoque 2':'Estoque 1';");
 replace('<div id="cargaEstoqueEscolha"',read('ui/stock-purchase.html')+'<div id="cargaEstoqueEscolha"');
 // Reopening a saved quote is not consent to reprice its historical lines.
 replace('orcamento=itens.map(x=>aplicarCobrancaOrcamento(x));','orcamento=itens.map(x=>aplicarCobrancaOrcamento(x.autoPriceV1?{...x,autoPriceV1:{...x.autoPriceV1,locked:true}}:x));');
 // Shared journeys are organized beside the original load list; finance keeps only a link/results.
 replace('<section id="carregamentos" class="tab"></section>', '<section id="carregamentos" class="tab"><div id="sharedTripHostV742" hidden>'+read('ui/shared-trips.html')+'</div></section>');
 replace("<section id=\"v408-listagem\" class=\"v408-listagem\" ${naLista?'':'hidden'}>","<section id=\"v408-listagem\" class=\"v408-listagem\" ${naLista?'':'hidden'}>\n      ${tripLoadToolbarV742()}");
 replace('return `<button type="button" class="v408-destino-linha"', 'return `<div class="trip-list-row-v742">${tripLoadSelectorV742(gid,itens,destino)}<button type="button" class="v408-destino-linha"');
 replace('onclick="abrirCarregamentoV408(this.dataset.gid)"', 'onclick="if(!window.tripHandleLoadClickV742(this.dataset.gid))abrirCarregamentoV408(this.dataset.gid)"');
 replace('<span class="v408-destino-seta" aria-hidden="true">›</span>\n      </button>`;', '<span class="v408-destino-seta" aria-hidden="true">›</span>\n      </button></div>`;');
 app=app.replaceAll("el.hidden=!aparece;","el.hidden=!aparece;if(el.closest('.trip-list-row-v742'))el.closest('.trip-list-row-v742').hidden=!aparece;");
 // Reports are separate from stock. Navigation permissions remain in the existing guard.
 const reports=read('ui/reports.html').replace('__REPORT_STOCK_CHARTS__',read('ui/stock-charts.html')).replace('__REPORT_FINANCE__',read('ui/company-finance.html')).replace('__REPORT_CASH__',read('ui/cash.html'));
 replace('<section id="estoque" class="tab">',reports+'<section id="estoque" class="tab">');
 const loadMenu='<button type="button" class="inicio-atalho-v464" data-inicio-destino="carregamentos">';
 replace(loadMenu,'<button type="button" class="inicio-atalho-v464" data-inicio-destino="relatorios"><strong>Gráficos e relatórios</strong><span>Indicadores e acompanhamento</span></button>'+loadMenu);
 replace("return 'R$ '+val.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:4})+unidadePrecoLinhaV399(i);", "return 'R$ '+val.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:4})+unidadePrecoLinhaV399(i)+(i.servicePricingV727===true&&Number(i.valorServicos)>0?' (com serviços)':'');");
 app=applyOfflineSyncStateV792(app);
 app=applyLoadCompletionV792(app);
 app=applyLoadRecordIntegrityV791(app);
 app=applyRomaneioTotalsV789(app);
 app=applyRuntimeEfficiencyV782(app);
 app=applyCompactStorageV778(app);
 app=applyDurableRecordStorageV779(app);
 app=applyPacketBatchV777(app);
 replace("    const nome=nomeClienteCargaV407(itens);\n    const totais=[r.m3", "    const totais=[r.m3");
 replace("gerarPdfBloco(doc,'Carregamento original — '+nome+(totais?' • '+totais:''))","gerarPdfBloco(doc,'Carregamento'+(totais?' · '+totais:''))");
 replace('>PDF original</button>','>Gerar PDF</button>');
 // Apply incoming changes with one offline queue read and persist only changed lists.
 const syncStart=app.indexOf('async function sincronizarSomenteCadastros(){');
 const syncEnd=app.indexOf('function iniciarSincronismoTempoReal(){',syncStart);
 if(syncStart<0||syncEnd<0)throw Error('Aplicação dos dados sincronizados não localizada.');
 let sync=app.slice(syncStart,syncEnd);
 const syncReplace=(from,to)=>{
  if(!sync.includes(from)||sync.indexOf(from)!==sync.lastIndexOf(from))throw Error('Trecho de sincronismo mudou: '+from);
  sync=sync.replace(from,()=>to);
 };
 syncReplace('    let mudouMadeiras=false;',`    const pendingCollections=new Set(offlineOps().map(op=>op.nome));
    const pendente=nome=>confirmacoesPendentesV700.has(nome)||pendingCollections.has(nome);
    const changedKeys=[];
    let mudouMadeiras=false;`);
 sync=sync.replaceAll('temOperacoesPendentesV428(', 'pendente(');
 for(const [assignment,key] of [
  ['madeiras=normalizarMadeiras(servidorMadeiras);','STORAGE.madeiras'],
  ['estoque1Lancamentos=servidorEst1;',"'estoque1_lancamentos_v1'"],
  ['estoque2Lancamentos=servidorEst2;',"'estoque2_lancamentos_v1'"],
  ['carregamentos=servidorCargas;',"'carregamentos_lancamentos_v1'"],
  ['movimentos=servidorMovimentos.sort((a,b)=>Number(b.atualizadoEm||0)-Number(a.atualizadoEm||0));','STORAGE.movimentos'],
  ['orcamento=servidorOrcamento.map(x=>aplicarCobrancaOrcamento(x));','STORAGE.orcamento']
 ])syncReplace(assignment,assignment+'\n      changedKeys.push(['+key+','+assignment.split('=')[0]+']);');
 const persistStart=sync.indexOf('    window.__v456Local.setItem(STORAGE.madeiras,JSON.stringify(madeiras));');
 const persistEnd=sync.indexOf('    if(mudouMadeiras||mudouEstoque){',persistStart);
 if(persistStart<0||persistEnd<0)throw Error('Gravação do sincronismo não localizada.');
 sync=sync.slice(0,persistStart)+'    for(const [key,rows] of changedKeys)window.__v456Local.setItem(key,JSON.stringify(rows));\n\n'+sync.slice(persistEnd);
 app=app.slice(0,syncStart)+sync+app.slice(syncEnd);
 // Screen changes only paint the destination and never persist data.
 const tabRender="if(btn.dataset.tab==='estoque')abrirSubabaEstoque('principal');renderAll()";
 replace(tabRender,"if(btn.dataset.tab==='estoque')abrirSubabaEstoque('principal')");
 replace("  window.__smRolarConteudo({top:0,behavior:'auto'});\n}", "  window.__smRolarConteudo({top:0,behavior:'auto'});\n  agendarRenderDaTela(nome);\n}");
 replace('function renderAll(){',read('ui/screen-render.js')+'\nfunction renderAll(){');
 replace("  if(orcSubaba==='guardados')renderOrcamentosGuardados();","  if(orcSubaba==='atual')agendarRenderDaTela('orcamento');\n  if(orcSubaba==='guardados')renderOrcamentosGuardados();");
 replace('await prepararOrcamentoAtivoV704();\niniciarSincronismoTempoReal();','prepararOrcamentoAtivoV704().finally(()=>{if(readyV456)iniciarSincronismoTempoReal();});');
 replace("  ['render',()=>renderAll()],\n  ['modo-medida',()=>aplicarModoMedida()],\n  ['selects-2',()=>preencherSelects()]","  ['modo-medida',()=>aplicarModoMedida()]");
 replace('  async function excluirCarregamentoMontagemV397(gid){',read('ui/load-delete-before-deduction.js')+'\n  async function excluirCarregamentoMontagemV397(gid){');
 const deleteStart=app.indexOf('  async function excluirCarregamentoMontagemV397(gid){');
 const deleteEnd=app.indexOf('  async function ajustarCargaPelaPlanilhaV392(',deleteStart);
 let loadDelete=app.slice(deleteStart,deleteEnd);
 loadDelete=loadDelete.replace("    const itens=itensMontagemGrupoV397(gid);\n    if(!itens.length)return alert('Este carregamento não está mais em montagem.');", "    const itens=itensGrupoCargaV400(gid);\n    if(!podeExcluirCargaSemBaixa(itens))return alert('Este carregamento não pode mais ser excluído.');\n    if(baixasEmCurso.size||cargaMutationDepthV396)return alert('Aguarde a operação atual neste carregamento.');\n    const fechada=itens.some(row=>window.statusEfetivoCargaV589(row)==='aguardando_conferencia');");
 loadDelete=loadDelete.replace(/    if\(!confirm\(.*\)\)return;/,"    if(!confirm(`Excluir o carregamento de ${nome}? Esta ação apaga a carga inteira.`))return;");
 loadDelete=loadDelete.replace('    iniciarMutacaoCargaV396();','    baixasEmCurso.add(String(gid));\n    iniciarMutacaoCargaV396();').replace('    try{\n      const ids=', '    try{\n      if(fechada)await excluirCargaFechadaSemBaixa(gid,itens);\n      const ids=').replace('      itens.forEach(x=>{','      if(!fechada)itens.forEach(x=>{').replace("alert('Carregamento em montagem excluído.');","alert('Carregamento excluído.');").replace("alert('Não foi possível confirmar a exclusão deste carregamento. Verifique a conexão e tente novamente.');","alert(e?.message||'Não foi possível confirmar a exclusão deste carregamento.');").replace('      finalizarMutacaoCargaV396();','      baixasEmCurso.delete(String(gid));\n      finalizarMutacaoCargaV396();');
 if(!loadDelete.includes('await excluirCargaFechadaSemBaixa'))throw Error('Exclusão da carga aguardando conferência não localizada.');
 app=app.slice(0,deleteStart)+loadDelete+app.slice(deleteEnd);
 replace('>Continuar carregamento</button><button type="button" class="btn btn-danger" onclick="excluirCarregamentoMontagemV397','>Continuar carregamento</button>`:\'\'}\n            ${podeExcluirCargaSemBaixa(itens)?`<button type="button" class="btn btn-danger" onclick="excluirCarregamentoMontagemV397');
 // Document rows describe the cut pieces. Stock and deduction still use the source rows.
 const deliveryRows='itensGrupoCargaV400(gid).map(linhaEntregaCarga)';
 const documentRows=['gerarTextoCargaV409','documentoCopiaPadronizadaV405','documentoRomaneioV418','documentoCargaConferenciaV401'];
 for(const name of documentRows){
  const start=app.indexOf('function '+name+'('), end=app.indexOf('const itens=itensGrupoCargaV400(gid);',start);
  if(start<0||end<0||app.indexOf('function ',start+9)<end)throw Error('Linhas do documento não localizadas: '+name);
  app=app.slice(0,end)+app.slice(end).replace('const itens=itensGrupoCargaV400(gid);','const itens='+deliveryRows+';');
 }
 replace('grupos.map(([gid,itens],idx)=>{\n      const x=itens[0]','grupos.map(([gid,originais],idx)=>{\n      const itens=originais.map(linhaEntregaCarga);\n      const x=itens[0]');
 replace("grupos.map(([gid,itens],idx)=>{\n      if(estadoCargasV408.gid!==gid)return '';","grupos.map(([gid,originais],idx)=>{\n      if(estadoCargasV408.gid!==gid)return '';\n      const itens=originais.map(linhaEntregaCarga);");
 replace('const itens=itensGrupoCargaV400(gid),r=resumoGrupoV392(itens);','const itens='+deliveryRows+',r=resumoGrupoV392(itens);');
 replace('  let l;\n  if(tipoLinha===\'m2\'){','  let l, medidasEntrega;\n  if(tipoLinha===\'m2\'){');
 replace('    l=calc.linhas[linhaIndex];\n  }\n  if(!l)return alert','    l=calc.linhas[linhaIndex];\n    if(l)medidasEntrega=medidasEntregaProducao(item,pecasEntregaProducao(item,calc.linhas,linhaIndex,l.equiv));\n  }\n  if(!l)return alert');
 replace('    equivBruta:Math.max(0,Number(l.equiv??l.quantidade??0)),','    ...(medidasEntrega?{medidasEntrega}:{}),\n    equivBruta:Math.max(0,Number(l.equiv??l.quantidade??0)),');
 app=applyOrderDocumentBuildV767(app);
 replace('${orderDocButtonV767(gid)}','${orderDocButtonV767(gid)}${podeCopia&&finOwnerV722()?promissoriaButton(gid):""}');
 // The load's customer, pricing and transport helpers are private to this closure.
 const loadInit='  garantirAreaCarregamentosV392();\n  const abrirAntigoV392=';
 replace(loadInit,read('public/promissoria-parcelas.mjs').replaceAll('export ','')+'\n'+read('public/promissoria-document.mjs').replaceAll('export ','')+'\n'+read('ui/promissoria-load-items.js')+'\n'+read('ui/promissoria.js')+'\n'+loadInit);
 replace('function gruposMedidasCargaV599(linhas){','function gruposMedidasCargaV599(linhas,porComprimento=true){');
 replace("const comprimento=tipo==='granel'?null:Number(item.comprimento||0);","const comprimento=!porComprimento||tipo==='granel'?null:Number(item.comprimento||0);");
 app=applyLinearTotalV744(app);
 app=applyOfflineSyncBatchesV794(app);
 app=applyLoadDeductionEfficiencyV796(app);
 app=applyLaunchLatencyV901(app);
 // Deletion and stock deduction are implemented in different modules of the same frame.
 replace('  const baixasEmCurso=new Set();','');
 replace('let cargaMutationVersionV396=0,cargaMutationDepthV396=0;', 'let cargaMutationVersionV396=0,cargaMutationDepthV396=0;\nconst baixasEmCurso=new Set();');

 // V798: measurement inputs do not request browser autofill or text correction.
 app=app.replace(/<input\b(?=[^>]*\bid="(?:espessura|largura|comprimento|quantidade)")[^>]*>/g,tag=>tag.replace(/\s(?:autocomplete|autocorrect|autocapitalize|spellcheck)="[^"]*"/g,'').replace(/>$/,' autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false">'));
 // Menu action icons are cloned into the sidebar along with their existing controls.
 const menuIconsV731={'Sair da conta':['🚪','Sair da conta'],'⚙ Configurações':['⚙','Configurações'],'Clientes':['👥','Clientes'],'Empresa':['🏢','Empresa'],'Madeiras':['🌳','Madeiras'],'Calculadora':['🧮','Calculadora'],'Orçamentos':['📝','Orçamentos'],'Pedidos':['📋','Pedidos'],'Estoque':['📦','Estoque'],'Movimentações':['🔄','Movimentações'],'Gráficos e relatórios':['📊','Gráficos e relatórios'],'Carregamentos':['🚚','Carregamentos']};
 const menuIconV731=icon=>'<i class="menu-acao-v731" aria-hidden="true">'+icon+'</i> ';
 app=app.replace(/(<button\b[^>]*class="[^"]*\binicio-atalho-v464\b[^"]*"[^>]*>\s*<strong>)([^<]+)(<\/strong>)/g,(original,start,title,end)=>{const entry=menuIconsV731[title.trim()];return entry?start+menuIconV731(entry[0])+entry[1]+end:original;});
 replace("irInicioV525.innerHTML='<strong>Início</strong>","irInicioV525.innerHTML='<strong>"+menuIconV731('🏠')+"Início</strong>");
 app=app.replace('</head>','<style>#employee-production-home::before,#employee-production-menu::before{content:"🏭";display:inline-block;width:1.3em;margin-inline-end:.2em;text-align:center}.inicio-atalho-v464 .menu-acao-v731{display:inline-block;width:1.3em;margin-inline-end:.2em;font-style:normal;line-height:1;text-align:center;vertical-align:-.05em}</style></head>');
 replace('function renderEstoque(){\n  if(lotePacotesEmCurso)return;','function renderEstoque(){\n  if(lotePacotesEmCurso)return;\n  queueStockChartsV720();');
 replace('function renderPlanilhasM3Especies(){\n  if(lotePacotesEmCurso)return;','function renderPlanilhasM3Especies(){\n  if(lotePacotesEmCurso)return;\n  queueStockChartsV720();');
 replace('function avisoHistoricoV701(texto){','function avisoHistoricoV701(texto){\n queueStockChartsV720(texto);');
 // Plate input uses an inline handler; expose its real helper from the load module.
 replace('  window.atualizarTransportePendenteV414=atualizarTransportePendenteV414;','  window.atualizarTransportePendenteV414=atualizarTransportePendenteV414;\n  window.preencherTaraPorPlacaV587=preencherTaraPorPlacaV587;');
 // Freight billed to the customer and real transport costs are distinct.
 replace("${podeCopia?formularioFinanceiroHtmlV403(gid,idx,'original',itens):''}","${podeCopia?formularioFinanceiroHtmlV403(gid,idx,'original',itens):''}${podeCopia?loadTransportFormV723(gid,idx,originalFinanceiro.frete):''}");
 app=app.replace('<label>Frete (R$)<input data-fin-campo="frete"','<label>Frete cobrado do cliente (R$)<input data-fin-campo="frete"');
 app=app.replace('<label>Outras despesas (R$)<input data-fin-campo="outras"','<label>Outros valores cobrados do cliente (R$)<input data-fin-campo="outras"');
 replace(' document.body.appendChild(area);',' compactPrintClone(c,{detailed:window.__v456Local.getItem("compact_pdf_details_v712")==="true"});\n document.body.appendChild(area);');
 app=app.replace(/<body([^>]*)>/, '<body$1><aside class="no-print preview-notice-v783" style="padding:10px;background:#fff0ca;color:#493b19;font:14px system-ui">Prévia para testes. Use documentos de teste e preserve os registros da empresa.</aside>');
 replace("return `<section class=\"v585-subtotais-especies\"><h3>Totais físicos e subtotal por espécie</h3><div class=\"v585-subtotais-grade\">${cards}</div></section>`;","return `<details class=\"v585-subtotais-especies v714-subtotais-recolher\"><summary>Totais físicos e subtotal por espécie</summary><div class=\"v585-subtotais-grade\">${cards}</div></details>`;");
 app=app.replace('</head>','<style id="preview-layout-v710">'+read('ui/preview-layout.css')+'\n'+read('ui/stock-charts.css')+'\n'+read('ui/reports.css')+'\n'+read('ui/load-transport.css')+'\n'+read('ui/stock-purchase.css')+'</style></head>');
 app=applyDirectedLoadListingV926(app);
 app=applyClosedOrderLoadV930(app);
 // Closed-volume rows keep their length visible when the mobile grid hides its column.
 replace('<td>${medidaFechada}</td><td>${compOrcamento(x)}</td>','<td>${medidaFechada}<span class="orc-m3-medi-cmdp-screen"> · ${compOrcamento(x)}</span></td><td>${compOrcamento(x)}</td>');
 // Native disclosure keeps the customer search visible and preserves the live form nodes.
 replace('<h2>Cadastro de clientes</h2><p class="note">','<h2>Cadastro de clientes</h2><details id="clienteCadastroCamposV932"><summary style="cursor:pointer;padding:12px 0;font-weight:700;color:var(--accent)">Cadastrar / editar cliente</summary><p class="note">');
 replace('</form><div id="clienteStatusV492"','</form></details><div id="clienteStatusV492"');
 replace('clienteEditV492=c.id;for(const[k]of camposClientesV492)','clienteEditV492=c.id;document.getElementById("clienteCadastroCamposV932").open=true;for(const[k]of camposClientesV492)');
 app=applyUnitWoodV910(app);
 app=applyUnitCalculatorV912(app);
 app=applyLinearReferenceV919(app);
 app=applyCrmV913(app,{enabled:financePreviewContext(process.env.CONTEXT)});
  app=app.replace(legacyFunction,'');
 if(financePreviewContext(process.env.CONTEXT))app=applyMaterialReturnsV970(app);
 app=applyCustomerHistoryV938(app,{enabled:financePreviewContext(process.env.CONTEXT)});
 app=applyBudgetExtrasV950(app);
 app=app.replace('</head>','<style id="share-dialog-v983">'+read('ui/share-dialog.css')+'</style></head>');
 app=applyClosedOrderDisplayV972(app);
 app=applyHtmlTextSafetyV1020(app);
 if(financePreviewContext(process.env.CONTEXT))app=applyCustomerCreditV978(app);
 if(financePreviewContext(process.env.CONTEXT))app=applyMaterialExchangesV990(app);
 if(financePreviewContext(process.env.CONTEXT)){app=applyPlanedStockV992(app);app=applyProductionPlanedV1012(app);app=applyProductionMeasuresV1013(app);app=applySearchSelectV1016(app);}
 app=applyOfflineStockQueueV1025(app);
 app=applyHtmlRecordActionsV1021(app);
 app=applyHtmlLoadActionsV1022(app);
 app=applyXssOutputContextsV1027(app,{preview:financePreviewContext(process.env.CONTEXT)});
 app=applyUniqueBlockIdsV1026(app);
 app=applyMovementHistoryV1035(app);
 app=applyStockSearchSummaryV1036(app);
 app=applyOrdersV1039(app);
 app=applyCalculatorBudgetV1040(app);
 app=applyInterfacePolishV1041(app);
 app=applyCompanyDocumentFieldsV1042(app);
 app=applyBudgetPriceGuardV1043(app);
 app=applyClosedStockV1046(app);
 return applyUnitReceiptOuterV912(applyDeliveryReceiptOuterV765(html.slice(0,start)+JSON.stringify(app).replaceAll('</','<\\/')+html.slice(end),read('ui/delivery-receipt-root.js')));
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){const path=process.argv[2]||new URL('../public/index.html',import.meta.url);const releaseArtifacts=appReleaseArtifactsV924(applyPendingPreview(readFileSync(path,'utf8')),readFileSync(new URL('../public/sw.js',import.meta.url),'utf8'),readFileSync(new URL('../ui/app-update-root.js',import.meta.url),'utf8'),readFileSync(new URL('../public/toras.mjs',import.meta.url),'utf8'));writeFileSync(path,releaseArtifacts.html);writeFileSync(new URL('../public/sw.js',import.meta.url),releaseArtifacts.worker);writeFileSync(new URL('../Netlify/Funtions/lib/finance-context.mjs',import.meta.url),'// Generated by the build. Preview and production records are isolated.\nexport const FINANCE_PREVIEW='+financePreviewContext(process.env.CONTEXT)+';\n');const linearEntry=linearReferencePreviewEntryV920(readFileSync(path,'utf8'),financePreviewContext(process.env.CONTEXT));if(linearEntry!==null)writeFileSync(new URL('../public/previa-linear-v919.html',import.meta.url),linearEntry);else rmSync(new URL('../public/previa-linear-v919.html',import.meta.url),{force:true});console.log('Prévia: precificação, planilhas e impressão compacta preparadas; movimentação original preservada.');}

