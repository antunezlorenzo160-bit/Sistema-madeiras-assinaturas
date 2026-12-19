// Move record identifiers out of executable event attributes.
export function applyHtmlRecordActionsV1021(app){
 if(app.includes('<!-- HTML_RECORD_ACTIONS_V1021 -->'))return app;
 const productionStart=app.indexOf('function renderTelaProducao('),productionEnd=app.indexOf('\nfunction ',productionStart+1);
 if(productionStart<0||productionEnd<0)throw Error('Production renderer boundary changed.');
 let actions=0;
 app=app.replace(/\b(onclick|onchange)="([^"\n]*'\$\{(m|o)\.id\}'[^"\n]*)"/g,(_,event,handler,record,offset)=>{
  const literal="'${"+record+".id}'";
  if(handler.split(literal).length!==2)throw Error('Repeated record identifier in event handler.');
  actions++;
  const escape=offset>=productionStart&&offset<productionEnd?'escProd':'esc';
  return 'data-html-safe-record-id="${'+escape+'('+record+'.id)}" '+event+'="'+handler.replace(literal,'this.dataset.htmlSafeRecordId')+'"';
 });
 if(actions!==24)throw Error('Record action anchors changed: '+actions);
 const replace=(before,after)=>{
  if(!app.includes(before)||app.indexOf(before)!==app.lastIndexOf(before))throw Error('Record HTML anchor changed: '+before.slice(0,80));
  app=app.replace(before,()=>after);
 };
 replace('id="orcGuardado_${o.id}"','id="orcGuardado_${esc(o.id)}"');
 replace('onclick="gerarPdfBloco(\'orcGuardado_${o.id}\',\'Orçamento - ${esc(o.cliente||\'Cliente\')}\')"',
  'data-html-safe-order-block="orcGuardado_${esc(o.id)}" data-html-safe-order-pdf="Orçamento - ${esc(o.cliente||\'Cliente\')}" onclick="gerarPdfBloco(this.dataset.htmlSafeOrderBlock,this.dataset.htmlSafeOrderPdf)"');
 replace('</head>','<!-- HTML_RECORD_ACTIONS_V1021 --></head>');
 return app;
}
