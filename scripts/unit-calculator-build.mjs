import {readFileSync} from 'node:fs';
export function applyUnitCalculatorV912(app){
 if(app.includes('// UNIT_CALCULATOR_V912'))return app;
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
 const replace=(a,b)=>{if(!app.includes(a))throw Error('Unidade integração: trecho ausente '+a.slice(0,130));app=app.replace(a,()=>b);};
 const area=(a,b,fn)=>{const start=app.indexOf(a),end=app.indexOf(b,start+a.length);if(start<0||end<0)throw Error('Unidade integração: área ausente '+a);app=app.slice(0,start)+fn(app.slice(start,end))+app.slice(end);};
 replace('id="btnModoUnidadeV911" disabled title="Lançamento por unidade em preparação" aria-label="Unidade — lançamento em preparação"','id="btnModoUnidadeV911" aria-label="Lançar por unidade"');
 replace('function calcPreview(){','// UNIT_CALCULATOR_V912\n'+read('public/unit-catalog-selection.mjs').replaceAll('export ','')+'\n'+read('ui/unit-catalog-selection.js')+'\n'+read('public/unit-calculator.mjs').replaceAll('export ','')+'\n'+read('ui/unit-calculator.js')+'\nfunction calcPreview(){if(modoMedida===\'unidade\')return unitCalcPreviewV912();');
 replace('async function lancar(){',"async function lancar(){\n if(modoMedida==='unidade'&&(window.__smLoadRecoveryNeedsReload||window.__smLoadDeductionJournal?.busy))return alert('Aguarde a gravação ou reabra o sistema para recuperar o estoque antes de lançar unidades.');");
 replace('function calcPreviewBaseV710(){','function calcPreviewBaseV710(){\n if(modoMedida===\'unidade\')return unitCalcPreviewV912();');
 replace('function atualizarVolumeAntesLancamento(){','function atualizarVolumeAntesLancamento(){\n if(modoMedida===\'unidade\')return;');
 replace('<div class="madeira-total-row">','<div id="unitCatalogFieldsV962" hidden style="grid-column:1/-1"><div class="unit-top-row-v964"><label>Espécie de Madeira<select id="unitSpeciesV962"></select></label><div id="unitTotalSlotV964"></div></div><div class="unit-type-row-v964"><label>Bitola (cm, opcional)<input id="unitThicknessV962" type="text" inputmode="decimal" autocomplete="off" placeholder="Opcional"></label><div><div class="calc-type-label-v830"><label for="unitProductV962">Tipo</label><span id="unitPriceV967" class="preco-bitola-ao-lado">— /un.</span></div><select id="unitProductV962"></select></div></div><div class="unit-launch-row-v964"><label>Largura (cm, opcional)<input id="unitWidthV962" type="text" inputmode="decimal" autocomplete="off" placeholder="Opcional"></label><div id="unitLaunchSlotV964"></div></div><div class="unit-length-row-v964"><label>Comprimento (m)<input id="unitLengthV962" type="text" inputmode="decimal" autocomplete="off" placeholder="Opcional"></label><span id="unitVariantSlotV964" hidden></span></div><p id="unitCatalogHintV962" class="muted"></p></div>'+'<div class="madeira-total-row">');
 replace('<div id="campoEspessura">','<div id="unitCalcDetailsV912" style="grid-column:1/-1" hidden></div><div id="campoEspessura">');
 replace('  atualizarDisponibilidadePlaina();atualizarPainelPacotes();calcPreview();renderLancamentos();',"  unitCalcModeV912();$('unitCalcDetailsV912').hidden=modoMedida!=='unidade';\n  atualizarDisponibilidadePlaina();atualizarPainelPacotes();calcPreview();renderLancamentos();");
 replace("$('modoM3').addEventListener('click',", "$('btnModoUnidadeV911').addEventListener('click',()=>{modoMedida='unidade';window.__v456Local.setItem('modo_medida_v1',modoMedida);aplicarModoMedida();});\n$('modoM3').addEventListener('click',");
 replace('function aplicarCobrancaOrcamento(x){','function aplicarCobrancaOrcamento(x){if(x.tipoMedida===\'unidade\')return unitRepriceV912(x);');
 replace('function mesmaBitolaCarga(a,b){',"function mesmaBitolaCarga(a,b){if((a.tipoMedida||a.tipoCadastro)==='unidade'||(b.tipoMedida||b.tipoCadastro)==='unidade')return unitSameStockV912(a,b);");
 replace('function mesmaBitolaTransferencia(a,b){',"function mesmaBitolaTransferencia(a,b){if((a.tipoMedida||a.tipoCadastro)==='unidade'||(b.tipoMedida||b.tipoCadastro)==='unidade')return unitSameStockV912(a,b);");
 replace('async function salvarTransferenciaEntreEstoquesOffline(item,sentido,transferirVerde=false){',"async function salvarTransferenciaEntreEstoquesOffline(item,sentido,transferirVerde=false){if(item.tipoMedida==='unidade')return unitStockTransactionV912(item,sentido,true);");
 area('async function lancar(){','// O número digitado adiciona pacotes',s=>{
  s=s.replace("      if(stockPurchaseCaptureV728(item,destino))return;", "      if(modoMedida==='unidade'){await unitStockTransactionV912(item,destino);atualizarTelasAposLancamento(destino);unitResetV912(q);calcPreview();return;}\n      if(stockPurchaseCaptureV728(item,destino))return;");
  s=s.replace("  // V350:", "  if(modoMedida==='unidade'){try{unitCatalogValidateV962(m);unitEntryV912(m,$('quantidade').value);}catch(error){return alert(error.message);}if(destinoSelecionado()==='plaina')return alert('O lançamento por unidade não usa a Plaina.');}\n  // V350:");
  s=s.replace("const vol=modoMedida==='granel'?", "const vol=modoMedida==='unidade'?q:modoMedida==='granel'?");
  s=s.replace("  const destino=destinoSelecionado();item.destino=destino;", "  if(modoMedida==='unidade')Object.assign(item,unitEntryV912(m,q,unitCatalogDimensionsV966()));\n  const destino=destinoSelecionado();item.destino=destino;");
  s=s.replace("  try{\n    if(destino==='orcamento')", "  try{\n    if(modoMedida==='unidade'&&destino!=='orcamento')await unitPrepareOpeningV912(m.id);\n    if(destino==='orcamento')");
  s=s.replaceAll("if(modoMedida==='m3')prepararProximoLancamentoM3();", "if(modoMedida==='unidade'){unitResetV912(q);calcPreview();}\n      else if(modoMedida==='m3')prepararProximoLancamentoM3();");
  return s.replace("return alert('Não foi possível salvar o lançamento no banco de dados.');", "return alert(modoMedida==='unidade'?String(e.message||e):'Não foi possível salvar o lançamento no banco de dados.');");
 });
 replace("qualidade:x.qualidade||'',bitolaUnidadeV910:x.bitolaUnidadeV910||'',codigo:x.codigo", "qualidade:x.qualidade||'',bitolaUnidadeV910:x.bitolaUnidadeV910||'',unitOpeningPostedV912:x.unitOpeningPostedV912||0,unitReferenceV968:x.unitReferenceV968||null,unitMeasurePricesV969:x.unitMeasurePricesV969||null,codigo:x.codigo");
 replace("    const t=x.tipoMedida||'m3';\n    const m2=t==='m2',linear=t==='linear',granel=t==='granel';", "    const t=x.tipoMedida||'m3';\n    if(t==='unidade'){const close=ultimoBlocoResumo?linhaTotalBlocoResumo():'';ultimoBlocoResumo='';totalBlocoResumo=0;return close+'<tr class=\"resumo-unidade-v912\" onclick=\"abrirPecasLinhaV224(\\'resumo\\',\\'\\',\\''+x._ids.join(',')+'\\')\"><td colspan=\"3\">'+esc(x.madeira)+'</td><td colspan=\"3\">'+unitQuantityTextV912(x.quantidade)+'</td></tr>';}\n    const m2=t==='m2',linear=t==='linear',granel=t==='granel';");
 replace('  const linhaTotalBlocoResumo=()=>{','  const linhaTotalBlocoResumo=()=>{\n    if(!ultimoBlocoResumo)return \'\';');
 replace('const totaisResumo={m3:0,m2:0,linear:0};','const totaisResumo={m3:0,m2:0,linear:0,unidade:0};');
 replace("if(t==='m2')totaisResumo.m2+=", "if(t==='unidade')totaisResumo.unidade+=Number(x.quantidade||0);else if(t==='m2')totaisResumo.m2+=");
 replace("  const partesVolume=[];", "  const partesVolume=[];if(totaisResumo.unidade>0)partesVolume.push(unitQuantityTextV912(totaisResumo.unidade));");
 replace("$('sumVolumeTopo').dataset.volumeLancado=modoMedida==='linear'", "$('sumVolumeTopo').dataset.volumeLancado=modoMedida==='unidade'?unitQuantityTextV912(topoTot):modoMedida==='linear'");
 // Species totals remain independent of physical volume in every existing summary.
 app=app.replaceAll('{nome,pecas:0,m3:0,m2:0,ml:0}','{nome,pecas:0,m3:0,m2:0,ml:0,unidade:0}');
 app=app.replaceAll("if(tipo==='m2')g.m2+=valor;", "if(tipo==='unidade')g.unidade+=Number(x.quantidade||0);else if(tipo==='m2')g.m2+=valor;");
 app=app.replaceAll("if(tipo!=='granel'&&x?.vendaFechadaM3", "if(tipo!=='unidade'&&tipo!=='granel'&&x?.vendaFechadaM3");
 app=app.replaceAll("g.ml>0?num2(g.ml)+' m':'']", "g.ml>0?num2(g.ml)+' m':'',g.unidade>0?unitQuantityTextV912(g.unidade):'']");
 area('function renderOrcamento(){',"$('orcDesconto').addEventListener",s=>s.replace("  const sub=orcamento.reduce", "  const unitRows=grupos.filter(row=>row.tipoMedida==='unidade');if(unitRows.length){if(!m3.length&&!m2.length&&!linear.length&&!granel.length)$('tbOrcamento').innerHTML='';$('tbOrcamento').insertAdjacentHTML('beforeend',unitBudgetRowsV912(unitRows));}\n  const sub=orcamento.reduce"));
 replace("      if(t==='granel')return `<tr><td>—</td>", "      if(t==='unidade')return '<tr><td>'+unitQuantityTextV912(x.quantidade)+'</td><td>'+esc(x.bitolaUnidadeV910)+'</td><td>—</td><td>—</td><td>'+unitQuantityTextV912(x.quantidade)+'</td><td>—</td><td>'+moeda(x.valor)+'</td></tr>';\n      if(t==='granel')return `<tr><td>—</td>");
 replace('function formatoMedidaItem(x){','function formatoMedidaItem(x){if(x.tipoMedida===\'unidade\')return x.bitolaUnidadeV910||\'Unidade\';');
 replace("      const med=t==='linear'", "      const med=t==='unidade'?esc(x.bitolaUnidadeV910||'Unidade'):t==='linear'");
 replace("    if(t==='linear')return esc(String(i.produto", "    if(t==='unidade')return esc(i.bitolaUnidadeV910||'Unidade');\n    if(t==='linear')return esc(String(i.produto");
 replace("    if(t==='m2')return num2(i.volume)+' m²';", "    if(t==='unidade')return unitQuantityTextV912(i.quantidade);\n    if(t==='m2')return num2(i.volume)+' m²';");
 replace("    if(t==='m2')return '/m²';", "    if(t==='unidade')return '/un.';\n    if(t==='m2')return '/m²';");
 replace('  function blocoRomaneioV418(g){','  function blocoRomaneioV418(g){\n    if(g.itens.every(row=>row.tipoMedida===\'unidade\'))return unitLoadTableV912(g,false,false);');
 replace("    return [...grupos.values()].map(g=>{\n      const metricas=somarMetricasRomaneioV418(g.itens);", "    return [...grupos.values()].map(g=>{\n      if(g.itens.every(row=>row.tipoMedida==='unidade'))return unitLoadTableV912(g,comercial,true);\n      const metricas=somarMetricasRomaneioV418(g.itens);");
 app=app.replaceAll("tipoCadastro:item.tipoMedida||'m3',","tipoCadastro:item.tipoMedida||'m3',...(item.tipoMedida==='unidade'?{bitolaUnidadeV910:item.bitolaUnidadeV910,qualidade:item.qualidade,produto:item.produto,especie:item.especie}:{}),");
 replace("$('quantidade').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();focoCampo('largura')}});", "$('quantidade').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();if(modoMedida==='unidade'){focoCampo('unitWidthV962');return;}focoCampo('largura')}});");
 replace("const m=madeiras.find(x=>x.id===$('calcMadeira').value);$('precoM3').value=m?Number(m.preco||0):0;if(modoMedida==='linear')", "const m=madeiras.find(x=>x.id===$('calcMadeira').value);$('precoM3').value=m?Number(m.preco||0):0;if(modoMedida==='unidade'){calcPreview();if(m)requestAnimationFrame(()=>$('quantidade').focus({preventScroll:true}));}else if(modoMedida==='linear')");
 replace("const nextField=modoMedida==='granel'?$('volumeGranelV384'):modoMedida==='m3fechado'?$('volumeFechadoV387'):$('largura');", "const nextField=modoMedida==='unidade'?$('quantidade'):modoMedida==='granel'?$('volumeGranelV384'):modoMedida==='m3fechado'?$('volumeFechadoV387'):$('largura');");
 // A unit row may contain a large integer count; inspection is one entry, not one DOM node per unit.
 app=app.replaceAll("const qtd=Math.max(1,Math.round(Number(x.quantidade||1)));", "const qtd=x.tipoMedida==='unidade'?1:Math.max(1,Math.round(Number(x.quantidade||1)));");
 app=app.replaceAll("const q=Math.max(1,Math.round(Number(x.quantidade||1)));", "const q=x.tipoMedida==='unidade'?1:Math.max(1,Math.round(Number(x.quantidade||1)));");
 app=app.replaceAll("${isLinearTotalV744(x)?'Metragem total':'Peça '+(i+1)}", "${x.tipoMedida==='unidade'?unitQuantityTextV912(x.quantidade):isLinearTotalV744(x)?'Metragem total':'Peça '+(i+1)}");
 replace('  function descricaoMedidaCargaV388(i){', "  function descricaoMedidaCargaV388(i){if(i.tipoMedida==='unidade')return (i.bitolaUnidadeV910||'Unidade')+' • '+i.qualidade;");
 replace("  if(!partesVolume.length){const unidadeVazia=", "  if(!partesVolume.length&&modoMedida==='unidade')partesVolume.push('0 un.');\n  if(!partesVolume.length){const unidadeVazia=");
 area('function aplicarTipoEstoque(tipo){',"document.querySelectorAll('.estoque-tipo-btn').forEach",s=>s.replace('preencherSelects();renderEstoque();', "if(estoqueTipo==='unidade'){$('labelMovQuantidade').textContent='Quantidade (un.)';$('movVolume').step='1';$('notaMovEstoque').textContent='Use Calculadora → Unidade para entrada, carga ou transferência.';$('labelEstQuantidade').textContent='Unidades em estoque';$('tituloPosicaoEstoque').textContent='Posição atual — Unidades';$('thSaldoEstoque').textContent='Saldo un.';$('thPrecoEstoque').textContent='Preço/un.';}preencherSelects();renderEstoque();"));
 // Unit stock is counted by warehouse; the catalog opening balance belongs to Estoque 1.
 app=app.replaceAll('data-esttipo="granel">m³ a granel</button>','data-esttipo="granel">m³ a granel</button><button type="button" class="btn btn-secondary estoque-tipo-btn" data-esttipo="unidade">Unidade</button>');
 replace("estoqueTipo=['m2','linear','granel'].includes(tipo)","estoqueTipo=['unidade','m2','linear','granel'].includes(tipo)");
 replace("  if(estoqueTipo==='granel'){", "  if(estoqueTipo==='unidade'){const nota=bloco.querySelector('.note');if(nota)nota.textContent='Unidades por produto, bitola e qualidade. O saldo inicial do cadastro pertence ao Estoque 1.';if(titulo)titulo.textContent=nomeEstoque+' — Unidades';unitStockSheetV912(dest,estoquePlanilhaAtivo);return;}\n  if(estoqueTipo==='granel'){");
 area('function renderEstoque(){',"let orcSubaba=",s=>s.replace("un=m2?'m²'", "un=estoqueTipo==='unidade'?'un.':m2?'m²'").replace("const saldo=m=>granel?", "const saldo=m=>estoqueTipo==='unidade'?unitAvailableV912(m,estoquePlanilhaAtivo):granel?").replace("${(m2||linear)?num2(q):num4(q)}", "${estoqueTipo==='unidade'?numCm(q):(m2||linear)?num2(q):num4(q)}"));
 replace("data-histtipo=\"granel\">m³ a granel</button>", "data-histtipo=\"granel\">m³ a granel</button><button type=\"button\" class=\"btn btn-secondary historico-tipo-btn\" data-histtipo=\"unidade\">Unidade</button>");
 replace("historicoTipo=['m2','granel'].includes(btn.dataset.histtipo)", "historicoTipo=['unidade','m2','granel'].includes(btn.dataset.histtipo)");
 replace("  if(historicoTipo==='m2')renderHistoricoPlanilhasM2();", "  if(historicoTipo==='unidade'){if(titulo)titulo.textContent=nomeEstoque+' — Unidades';if(nota)nota.textContent='Entradas e saídas por unidade, bitola e qualidade.';unitHistoryV912($('historicoPlanilhasEstoque'),historicoEstoqueAtivo);return;}\n  if(historicoTipo==='m2')renderHistoricoPlanilhasM2();");
 replace("  $('cadEstoque').value=m.estoque;", "  $('cadEstoque').readOnly=m.tipoCadastro==='unidade'&&Boolean(m.unitOpeningPostedV912);\n  $('cadEstoque').value=m.tipoCadastro==='unidade'&&m.unitOpeningPostedV912?unitAvailableV912(m,'estoque1')+unitAvailableV912(m,'estoque2'):m.estoque;");
 replace('function unitWoodClearV910(){', "function unitWoodClearV910(){\n $('cadEstoque').readOnly=false;");
 area('function htmlPlanilhaOrcamentoGuardado(', 'function pedidosConfirmadosOrdenados(',s=>s.replace('    return subtotalAnterior+titulo+', "    if(tipo==='unidade')return subtotalAnterior+(novoBloco?'<tr><th colspan=\"5\">'+esc(especie)+'</th></tr><tr><th>Un.</th><th>Bitola</th><th>Qualidade</th><th>Preço/un.</th><th>Valor</th></tr>':'')+'<tr><td>'+unitQuantityTextV912(x.quantidade)+'</td><td>'+esc(x.bitolaUnidadeV910)+'</td><td>'+esc(x.qualidade)+'</td><td>'+moeda(x.preco)+'</td><td>'+moeda(x.valor)+'</td></tr>';\n    return subtotalAnterior+titulo+"));
 replace("const comprimento=!porComprimento||tipo==='granel'?null", "const comprimento=!porComprimento||tipo==='granel'||tipo==='unidade'?null");
 replace("      const total=m3>0?num4(m3)+' m³'", "      const unitCount=itens.filter(row=>row.tipoMedida==='unidade').reduce((sum,row)=>sum+Number(row.quantidade||0),0);\n      const total=unitCount>0?unitQuantityTextV912(unitCount)+(m3>0?' · '+num4(m3)+' m³':'')+(m2>0?' · '+num2(m2)+' m²':'')+(m>0?' · '+num2(m)+' m':''):m3>0?num4(m3)+' m³'");
 replace("$('btnMovimentar').addEventListener('click',async()=>{", "$('btnMovimentar').addEventListener('click',async()=>{if(estoqueTipo==='unidade')return alert('Use Calculadora → Unidade para entrada, carga ou transferência de unidades.');");
 area('function preencherSelects(){','function preencherTiposLinearV381(){',s=>{const end=s.lastIndexOf('}');return s.slice(0,end)+'  unitCatalogRefreshV962();\n'+s.slice(end);});
 // No production services or metric inputs apply to a per-piece catalog item.
 replace('</head>',`<style id="unit-calculator-v912">#unitCatalogFieldsV962[hidden],#unitCalcDetailsV912[hidden]{display:none!important}
#unitCatalogFieldsV962 label{display:flex;flex-direction:column;gap:5px;min-width:0}
#unitCatalogFieldsV962 select,#unitCatalogFieldsV962 input{width:100%;min-width:0;box-sizing:border-box}
#unitCatalogFieldsV962>div{display:grid;gap:12px;align-items:end;margin-bottom:12px}
#unitCatalogFieldsV962 .unit-top-row-v964,#unitCatalogFieldsV962 .unit-launch-row-v964{grid-template-columns:minmax(0,1.8fr) minmax(100px,1fr)}
#unitCatalogFieldsV962 .unit-type-row-v964{grid-template-columns:minmax(95px,.8fr) minmax(0,1.8fr)}
#unitCatalogFieldsV962 .unit-length-row-v964{grid-template-columns:minmax(0,1fr)}
#unitVariantSlotV964[hidden]{display:none!important}
#unitCatalogHintV962:empty{display:none}
#unitCatalogHintV962{font-size:12px;margin:0}
body.calc-unit-v912 #unitLaunchSlotV964 #btnLancar{min-height:54px;width:100%}
html body.calc-unit-v912 #calculadora #btnVerdeOuCorrigirV260{display:none!important}
body.calc-unit-v912 #calculadora :is(#precoM2SoltoV314,#precoBitolaAoLado,.madeira-total-row,#unitCalcDetailsV912,.largura-lancar-row,#campoEspessura,.largura-lancar-row>div:first-child,.comprimento-servicos-row,#servicosM3Lancamento,#btnVerdeOuCorrigirV260,#opMadeiraVerde){display:none!important}body.calc-unit-v912 #calculadora .largura-lancar-row{grid-template-columns:minmax(0,1fr)!important}body.calc-unit-v912 #calculadora #btnLancar{width:100%}body.calc-unit-v912 #calculadora label:has(input[value="plaina"],input[value="verde1"],input[value="verde2"]){display:none!important}</style></head>`);
 return app;
}

export function applyUnitReceiptOuterV912(html){
 if(html.includes('// UNIT_RECEIPT_V912'))return html;
 const replace=(a,b)=>{if(!html.includes(a))throw Error('Comprovante unidade: trecho ausente '+a);html=html.replace(a,()=>b);};
 replace("const tipo=x.tipoMedida,medida=tipo==='granel'?", "// UNIT_RECEIPT_V912\n   const tipo=x.tipoMedida,medida=tipo==='unidade'?[x.bitolaUnidadeV910||'Unidade',x.qualidade].filter(Boolean).join(' · '):tipo==='granel'?");
 replace("n(x.quantidade)+' pç · '", "n(x.quantidade)+(tipo==='unidade'?' un. · ':' pç · ')");
 replace("(tipo==='m2'?'m²':tipo==='linear'?'m':'m³')", "(tipo==='unidade'?'un.':tipo==='m2'?'m²':tipo==='linear'?'m':'m³')");
 replace("const un=x.tipoMedida==='m2'?'m²'", "const un=x.tipoMedida==='unidade'?'un.':x.tipoMedida==='m2'?'m²'");
 return html;
}
