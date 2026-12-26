// A6_OUTPUT_CONTEXTS_V1027 — escape at HTML output; no stock, price or permission changes.
const changes=[
  {"label": "Vencimento livre do serviço de toras", "before": "'+stockChartLabelV720(row.payment.dueDate):", "after": "'+esc(stockChartLabelV720(row.payment.dueDate)):", "count": 1},
  {label:"Previsão livre do pedido em produção",context:"production",before:"${o.dataEntrega?dataEntregaBR(o.dataEntrega):'não definida'}",after:"${o.dataEntrega?esc(dataEntregaBR(o.dataEntrega)):'não definida'}",count:1},
  {
    "label": "Medida livre no estoque",
    "before": "formatoMedidaItem(x).replace(' x ',' × ')",
    "after": "esc(formatoMedidaItem(x).replace(' x ',' × '))",
    "count": 1
  },
  {
    "label": "Descrição livre na lista de peças de carga",
    "before": "${descricaoMedidaCargaV388(x)}",
    "after": "${esc(descricaoMedidaCargaV388(x))}",
    "count": 1
  },
  {
    "label": "Espécie na consulta vazia da calculadora",
    "before": "— ${madeiraOrcamentoV595.nome}</div>",
    "after": "— ${esc(madeiraOrcamentoV595.nome)}</div>",
    "count": 1
  },
  {
    "label": "Quantidade textual nas tabelas",
    "before": "${linearPieceTextV744(x)}",
    "after": "${esc(linearPieceTextV744(x))}",
    "count": 11
  },
  {
    "label": "Quantidade textual na tabela linear",
    "before": "'+linearPieceTextV744(x)+'",
    "after": "'+esc(linearPieceTextV744(x))+'",
    "count": 1
  },
  {
    "label": "IDs de unidades fora do código de onclick",
    "before": "'<tr class=\"resumo-unidade-v912\" onclick=\"abrirPecasLinhaV224(\\'resumo\\',\\'\\',\\''+x._ids.join(',')+'\\')\"><td colspan=\"3\">'",
    "after": "'<tr class=\"resumo-unidade-v912\" data-html-unit-ids=\"'+esc(x._ids.join(','))+'\" onclick=\"abrirPecasLinhaV224(\\'resumo\\',\\'\\',this.dataset.htmlUnitIds)\"><td colspan=\"3\">'",
    "count": 1
  },
  {
    "label": "Prefixos de IDs purchasePaymentFieldsV757",
    "before": "function purchasePaymentFieldsV757(prefix){return '<fieldset class=\"purchase-payment-v757\" data-payment-prefix=\"'+prefix+'\"><legend>Pagamento da compra</legend><label>Condição<select id=\"'+prefix+'ModeV757\"><option value=\"\">Selecione</option><option value=\"cash\">À vista — pago integralmente</option><option value=\"credit\">A prazo — ainda não pago</option><option value=\"partial\">Pagamento parcial</option></select></label><label id=\"'+prefix+'DueLabelV757\">Vencimento do restante<input type=\"date\" id=\"'+prefix+'DueV757\"></label><label id=\"'+prefix+'AmountLabelV757\">Valor já pago (R$)<input inputmode=\"decimal\" id=\"'+prefix+'AmountV757\"></label><label id=\"'+prefix+'DateLabelV757\">Data do pagamento (saída do dinheiro)<input type=\"date\" id=\"'+prefix+'DateV757\"></label></fieldset>';}",
    "after": "function purchasePaymentFieldsV757(prefix){return '<fieldset class=\"purchase-payment-v757\" data-payment-prefix=\"'+esc(prefix)+'\"><legend>Pagamento da compra</legend><label>Condição<select id=\"'+esc(prefix)+'ModeV757\"><option value=\"\">Selecione</option><option value=\"cash\">À vista — pago integralmente</option><option value=\"credit\">A prazo — ainda não pago</option><option value=\"partial\">Pagamento parcial</option></select></label><label id=\"'+esc(prefix)+'DueLabelV757\">Vencimento do restante<input type=\"date\" id=\"'+esc(prefix)+'DueV757\"></label><label id=\"'+esc(prefix)+'AmountLabelV757\">Valor já pago (R$)<input inputmode=\"decimal\" id=\"'+esc(prefix)+'AmountV757\"></label><label id=\"'+esc(prefix)+'DateLabelV757\">Data do pagamento (saída do dinheiro)<input type=\"date\" id=\"'+esc(prefix)+'DateV757\"></label></fieldset>';}",
    "count": 1
  },
  {
    "label": "Prefixos de IDs saleReceiptPaymentFieldsV807",
    "before": "function saleReceiptPaymentFieldsV807(prefix){return '<fieldset class=\"purchase-payment-v757\" data-sale-receipt-prefix=\"'+prefix+'\"><legend>Recebimento da venda</legend><label>Condição<select id=\"'+prefix+'ModeV757\"><option value=\"\">Selecione</option><option value=\"cash\">À vista — recebido integralmente</option><option value=\"credit\">A prazo — ainda não recebido</option><option value=\"partial\">Recebimento parcial</option></select></label><label id=\"'+prefix+'DueLabelV757\">Vencimento do restante<input type=\"date\" id=\"'+prefix+'DueV757\"></label><label id=\"'+prefix+'AmountLabelV757\">Valor já recebido (R$)<input inputmode=\"decimal\" id=\"'+prefix+'AmountV757\"></label><label id=\"'+prefix+'DateLabelV757\">Data do recebimento (entrada do dinheiro)<input type=\"date\" id=\"'+prefix+'DateV757\"></label></fieldset>';}",
    "after": "function saleReceiptPaymentFieldsV807(prefix){return '<fieldset class=\"purchase-payment-v757\" data-sale-receipt-prefix=\"'+esc(prefix)+'\"><legend>Recebimento da venda</legend><label>Condição<select id=\"'+esc(prefix)+'ModeV757\"><option value=\"\">Selecione</option><option value=\"cash\">À vista — recebido integralmente</option><option value=\"credit\">A prazo — ainda não recebido</option><option value=\"partial\">Recebimento parcial</option></select></label><label id=\"'+esc(prefix)+'DueLabelV757\">Vencimento do restante<input type=\"date\" id=\"'+esc(prefix)+'DueV757\"></label><label id=\"'+esc(prefix)+'AmountLabelV757\">Valor já recebido (R$)<input inputmode=\"decimal\" id=\"'+esc(prefix)+'AmountV757\"></label><label id=\"'+esc(prefix)+'DateLabelV757\">Data do recebimento (entrada do dinheiro)<input type=\"date\" id=\"'+esc(prefix)+'DateV757\"></label></fieldset>';}",
    "count": 1
  },
  {
    "label": "Valores do histórico de toras row.quantidade",
    "before": "'+row.quantidade+'",
    "after": "'+esc(row.quantidade)+'",
    "count": 2
  },
  {
    "label": "Valores do histórico de toras row.diametro",
    "before": "'+row.diametro+'",
    "after": "'+esc(row.diametro)+'",
    "count": 1
  },
  {
    "label": "Valores do histórico de toras row.comprimento",
    "before": "'+row.comprimento+'",
    "after": "'+esc(row.comprimento)+'",
    "count": 1
  },
  {
    "label": "Valores do histórico de toras row.totalQuantity",
    "before": "'+row.totalQuantity+'",
    "after": "'+esc(row.totalQuantity)+'",
    "count": 1
  },
  {
    "label": "Valores do histórico de toras line.quantidade",
    "before": "'+line.quantidade+'",
    "after": "'+esc(line.quantidade)+'",
    "count": 3
  },
  {
    "label": "Valores do histórico de toras line.diametro",
    "before": "'+line.diametro+'",
    "after": "'+esc(line.diametro)+'",
    "count": 1
  },
  {
    "label": "Valores do histórico de toras line.comprimento",
    "before": "'+line.comprimento+'",
    "after": "'+esc(line.comprimento)+'",
    "count": 3
  },
  {
    "label": "Datas livres do pedido",
    "context": "preview",
    "before": "${dataEntregaBR(o.dataEntrega)}",
    "after": "${esc(dataEntregaBR(o.dataEntrega))}",
    "count": 1
  },
  {
    "label": "Previsão livre do pedido",
    "context": "preview",
    "before": "${o.dataEntrega?dataEntregaBR(o.dataEntrega):'a combinar'}",
    "after": "${o.dataEntrega?esc(dataEntregaBR(o.dataEntrega)):'a combinar'}",
    "count": 1
  },
  {
    "label": "Chave do período em SVG",
    "before": "data-chart-period=\"'+r.key+'\"",
    "after": "data-chart-period=\"'+esc(r.key)+'\"",
    "count": 1
  },
  {
    "label": "Chaves do período em tabela",
    "before": "data-sc-row=\"'+row.key+'\"",
    "after": "data-sc-row=\"'+esc(row.key)+'\"",
    "count": 1
  },
  {
    "label": "Chave do botão de período",
    "before": "data-chart-period=\"'+row.key+'\"",
    "after": "data-chart-period=\"'+esc(row.key)+'\"",
    "count": 1
  },
  {
    "label": "Percentual persistido da cópia comercial",
    "before": "value=\"${g.percentual??''}\"",
    "after": "value=\"${esc(g.percentual??'')}\"",
    "count": 1
  },
  {
    "label": "Parcela no diálogo de recebimento",
    "before": "${parcela?'Recebimento da parcela '+parcela:'Recebimento do pedido'}",
    "after": "${parcela?'Recebimento da parcela '+esc(parcela):'Recebimento do pedido'}",
    "count": 1
  },
  {
    "label": "Rótulos de serviço sem markup",
    "before": "${rotulo}${ref?` <span class=\"orc-ref-inline\">${ref}</span>`:''}",
    "after": "${esc(rotulo)}${ref?` <span class=\"orc-ref-inline\">${esc(ref)}</span>`:''}",
    "count": 1
  }
];
export function applyXssOutputContextsV1027(app,{preview=true}={}){
 if(app.includes('<!-- A6_OUTPUT_CONTEXTS_V1027 -->'))return app;
 for(const {label,before,after,count,context} of changes){
  if(context&&context!==(preview?'preview':'production'))continue;
  const actual=app.split(before).length-1;
  if(actual!==count)throw Error('A6 anchor changed: '+label+' ('+actual+'/'+count+')');
  app=app.replaceAll(before,after);
 }
 let dates=0;
 app=app.split('\n').map(line=>{
  if(!line.includes('.innerHTML')&&!(line.includes('return ')&&line.includes('</')))return line;
  return line.replace(/(?<=\+)stockChartLabelV720\(([^()]*)\)(?=\+)/g,(_,args)=>{dates++;return 'esc(stockChartLabelV720('+args+'))';});
 }).join('\n');
 if(dates!==21)throw Error('A6 HTML date anchors changed: '+dates);
 if(!app.includes('</head>'))throw Error('A6 head missing');
 return app.replace('</head>','<!-- A6_OUTPUT_CONTEXTS_V1027 --></head>');
}
