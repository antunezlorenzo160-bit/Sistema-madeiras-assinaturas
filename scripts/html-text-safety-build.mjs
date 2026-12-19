import {readFileSync} from 'node:fs';
export function applyHtmlTextSafetyV1020(app){
 if(app.includes('// HTML_TEXT_SAFETY_V1020'))return app;
 const replace=(before,after)=>{
  if(!app.includes(before)||app.indexOf(before)!==app.lastIndexOf(before))throw Error('HTML safety anchor changed: '+before.slice(0,85));
  app=app.replace(before,()=>after);
 };
 replace("          corpo.innerHTML=typeof htmlPlanilhaOrcamentoGuardado==='function'\n            ? htmlPlanilhaOrcamentoGuardado(o)\n            : '<strong>'+String(o.cliente||o.clienteBusca||'Cliente')+'</strong>';",
  "          if(typeof htmlPlanilhaOrcamentoGuardado==='function')corpo.innerHTML=htmlPlanilhaOrcamentoGuardado(o);\n          else customerHistoryFallbackV1020(corpo,o);");
 replace("          corpo.innerHTML='<strong>'+String(o.cliente||o.clienteBusca||'Cliente')+'</strong>';",
  '          customerHistoryFallbackV1020(corpo,o);');
 replace('   sel.innerHTML=\'<option value="">Administrador do sistema</option>\'+us.map(u=>`<option value="${u.id}">${u.nome} — ${u.funcao}</option>`).join(\'\');',
  '   localUserOptionsV1020(sel,us);');
 replace('class="usuario-status ${u.status}"', 'class="usuario-status ${u.status===\'ativo\'?\'ativo\':\'bloqueado\'}"');
 // HTML escaping does not protect a JavaScript string inside an onclick attribute.
 // Keep the already HTML-escaped title in data, and use a static handler.
 let pdfTitles=0;
 app=app.replace(/onclick="gerarPdfBloco\(this\.closest\('\.planilha-especie'\),'([^"\n]*)'\)"/g,(_,title)=>{
  pdfTitles++;
  return 'data-html-safe-pdf="'+title+'" onclick="gerarPdfBloco(this.closest(\'.planilha-especie\'),this.dataset.htmlSafePdf)"';
 });
 if(pdfTitles!==6)throw Error('HTML safety PDF anchors changed: '+pdfTitles);
 replace('</head>','<script>'+readFileSync(new URL('../ui/html-text-safety.js',import.meta.url),'utf8')+'</script></head>');
 return app;
}
