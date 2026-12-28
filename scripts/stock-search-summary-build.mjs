import {readFileSync} from 'node:fs';
import {parseExpressionAt} from 'acorn';
export function applyStockSearchSummaryV1036(app){
 if(app.includes('// STOCK_SEARCH_SUMMARY_V1036'))return app;
 const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
 const replace=(before,after)=>{
  if(!app.includes(before)||app.indexOf(before)!==app.lastIndexOf(before))throw Error('Stock summary anchor changed: '+before.slice(0,90));
  app=app.replace(before,()=>after);
 };
 const start=app.indexOf('function pcBuscarEspecie(');
 if(start<0)throw Error('Stock search missing.');
 const end=parseExpressionAt(app,start,{ecmaVersion:'latest'}).end;
 app=app.slice(0,start)+read('ui/stock-search-summary.js')+'\n'+read('ui/stock-search-function.js')+app.slice(end);
 const position=app.indexOf('function renderPlanilhasM3Especies(){');
 if(position<0)throw Error('Stock spreadsheet renderer missing.');
 const finish=parseExpressionAt(app,position,{ecmaVersion:'latest'}).end;
 const original=app.slice(position,finish),opening=original.indexOf('{')+1;
 // finally also runs for each unit-specific early return; the existing renderer and its sinks stay intact.
 const next=original.slice(0,opening)+'\n try {'+original.slice(opening,-1)+'\n }finally{\n if(!lotePacotesEmCurso&&document.getElementById("estoque")?.classList.contains("active")&&document.getElementById("estoquePrincipalPainel")?.classList.contains("ativo"))renderResumoEstoqueV1036();\n }\n}';
 app=app.slice(0,position)+next+app.slice(finish);
 replace('function pcLimparBuscaEspecie(focar=true){','instalarBuscaEstoqueV1036();\nfunction pcLimparBuscaEspecie(focar=true){');
 replace('</head>','<style id="stock-summary-v1036">'+read('ui/stock-search-summary.css')+'</style></head>');
 return app;
}
