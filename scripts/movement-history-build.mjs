import {readFileSync} from 'node:fs';

export function applyMovementHistoryV1035(app){
 if(app.includes('// MOVEMENT_HISTORY_V1035'))return app;
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
 const replace=(before,after)=>{
  if(!app.includes(before)||app.indexOf(before)!==app.lastIndexOf(before))throw Error('Movement history anchor changed: '+before.slice(0,90));
  app=app.replace(before,()=>after);
 };
 const start=app.indexOf('function renderHistoricoPlanilhasM3(){');
 const end=app.indexOf('\nlet historicoTipo=',start);
 if(start<0||end<start)throw Error('Movement m3 renderer not found.');
 let part=app.slice(start,end);
 const patch=(before,after)=>{
  if(!part.includes(before))throw Error('Movement m3 anchor changed: '+before.slice(0,90));
  part=part.replaceAll(before,after);
 };
 patch("arr.forEach(x=>{const espN=Number(x.espessura||0);if(espN>0){const k=espN.toFixed(4);if(!espMap.has(k))espMap.set(k,{k,espessura:espN})}});",
       "arr.forEach(x=>{const espN=medidaHistoricoV1035(x.espessura),k=espN.toFixed(4);if(!espMap.has(k))espMap.set(k,{k,espessura:espN});});");
 patch("Number(x.espessura||0).toFixed(4)===ativa","medidaHistoricoV1035(x.espessura).toFixed(4)===ativa");
 patch("itensDia.map(x=>Number(x.comprimento||0)))].filter(n=>n>0)","itensDia.map(x=>medidaHistoricoV1035(x.comprimento)))]");
 patch("Number(x.comprimento||0)===comp","medidaHistoricoV1035(x.comprimento)===comp");
 patch("${numM1(comp)} m","${comp>0?numM1(comp)+' m':'Comprimento não informado'}");
 patch("${numCm(e.espessura)} cm","${e.espessura>0?numCm(e.espessura)+' cm':'Espessura não informada'}");
 patch("${numCm(espAtiva.espessura)} cm","${espAtiva.espessura>0?numCm(espAtiva.espessura)+' cm':'Espessura não informada'}");
 patch("${numCm(x.espessura)} cm","${medidaHistoricoV1035(x.espessura)>0?numCm(x.espessura)+' cm':'—'}");
 patch("${numM1(x.comprimento)} m","${medidaHistoricoV1035(x.comprimento)>0?numM1(x.comprimento)+' m':'—'}");
 app=app.slice(0,start)+read('ui/movement-history.js')+'\n'+part+app.slice(end);

 const button='<button type="button" class="btn btn-secondary historico-tipo-btn" data-histtipo="m2">';
 replace(button,'<button type="button" class="btn btn-secondary historico-tipo-btn" data-histtipo="linear">Metros lineares</button>\n'+button);
 let modes=0;
 app=app.replace(/((?:let )?historicoTipo=)\[([^\]]+)\]\.includes/g,(_,prefix,items)=>{
  modes++;return prefix+'['+items+",'linear'].includes";
 });
 if(modes<2)throw Error('History mode persistence or change handler not found.');
 replace("if(historicoTipo==='m2')renderHistoricoPlanilhasM2();","if(historicoTipo==='linear')renderHistoricoPlanilhasLinearV1035();\n  else if(historicoTipo==='m2')renderHistoricoPlanilhasM2();");
 replace("function renderHistoricoPlanilhasEstoque(){\n  if(lotePacotesEmCurso)return;",
         "function renderHistoricoPlanilhasEstoque(){\n  if(lotePacotesEmCurso)return;\n  if(document.getElementById('estoque')?.classList.contains('active')&&document.getElementById('estoqueHistoricoPainel')?.classList.contains('ativo'))abrirHistoricoMovimentosV701();");
 const controllerStart=app.indexOf('function renderHistoricoPlanilhasEstoque(){');
 const controllerEnd=app.indexOf("\ndocument.querySelectorAll('.historico-tipo-btn')",controllerStart);
 if(controllerStart<0||controllerEnd<controllerStart)throw Error('History controller not found.');
 let controller=app.slice(controllerStart,controllerEnd);
 const title=/if\(titulo\)titulo\.textContent=[^\n]+;/;
 if(!title.test(controller))throw Error('History title not found.');
 controller=controller.replace(title,"if(titulo)titulo.textContent='Histórico - '+nomeEstoque+' — '+({m3:'m³ Madeira',aplainados:'m³ Aplainados',unidade:'Unidades',m2:'m² Beneficiados',linear:'Metros lineares',granel:'m³ a granel'}[historicoTipo]||'m³ Madeira');");
 controller=controller.replace("if(historicoTipo==='linear')renderHistoricoPlanilhasLinearV1035();",
  "if(nota&&historicoTipo==='linear')nota.textContent='Entradas, saídas e transferências por espécie e produto, com a metragem registrada e sem conversão para volume.';\n  if(historicoTipo==='linear')renderHistoricoPlanilhasLinearV1035();");
 app=app.slice(0,controllerStart)+controller+app.slice(controllerEnd);

 replace("  if(!principal){renderEstoque();renderHistoricoPlanilhasEstoque();}",
  "  if(typeof atualizarEstoqueFixoV492==='function')atualizarEstoqueFixoV492();\n  if(typeof atualizarHistoricoTopoV507==='function')atualizarHistoricoTopoV507();\n  if(!principal){renderEstoque();renderHistoricoPlanilhasEstoque();}");
 replace('</head>','<style id="movement-history-v1035">'+read('ui/movement-history.css')+'</style></head>');
 return app;
}
