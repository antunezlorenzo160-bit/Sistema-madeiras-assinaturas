import {readFileSync} from 'node:fs';
export function applyProductionPlanedV1012(app){
 if(app.includes('// PRODUCTION_PLANED_V1012'))return app;
 const replace=(a,b)=>{if(!app.includes(a))throw Error('Produção aplainados: trecho ausente '+a.slice(0,70));app=app.replace(a,()=>b);};
 replace('function calcPreview(){','// PRODUCTION_PLANED_V1012\n'+readFileSync(new URL('../ui/production-planed.js',import.meta.url),'utf8')+'\nfunction calcPreview(){');
 replace('${tituloBloco}<div style="padding:7px 0;border-top:1px solid #31443a">','${tituloBloco}<div style="padding:7px 0;border-top:1px solid #31443a">${productionPlanedHtmlV1012(o,i,chaveMaterial)}');
 replace('function mesmaBitolaCarga(a,b){',"function mesmaBitolaCarga(a,b){if((a.tipoMedida||a.tipoCadastro||'m3')==='m3'&&(b.tipoMedida||b.tipoCadastro||'m3')==='m3'&&(a.acabamentoV992==='aplainado')!==(b.acabamentoV992==='aplainado'))return false;");
 replace('pedidoId,itemIndex,linhaIndex,tipoLinha,',"pedidoId,itemIndex,linhaIndex,tipoLinha,...(l.acabamentoV992?{acabamentoV992:l.acabamentoV992,estoqueOrigem:l.estoqueOrigem}:{}),");
 replace("    l=calc.linhas[linhaIndex];","    if(calc.erros?.length)return alert(calc.erros.join(' '));\n    l=calc.linhas[linhaIndex];");
 replace("  $('quantidade').value=l.quantidade;", "  if(l.estoqueOrigem){const stock=document.querySelector('input[name=\"estoqueCarga\"][value=\"'+l.estoqueOrigem+'\"]');if(stock){stock.checked=true;stock.dispatchEvent(new Event('change',{bubbles:true}));}}\n  $('quantidade').value=l.quantidade;");
 replace('const conferenciaMaterialMeta=producaoCalcPendente?{...producaoCalcPendente}:null;',"const conferenciaMaterialMeta=producaoCalcPendente?{...producaoCalcPendente}:null;if(conferenciaMaterialMeta?.acabamentoV992){item.acabamentoV992=conferenciaMaterialMeta.acabamentoV992;item.estoqueOrigem=conferenciaMaterialMeta.estoqueOrigem;}");
 app=app.replaceAll("tipoCadastro:item.tipoMedida||'m3',...(item.tipoMedida==='unidade'?", "tipoCadastro:item.tipoMedida||'m3',...(item.acabamentoV992?{acabamentoV992:item.acabamentoV992}:{}),...(item.tipoMedida==='unidade'?");
 replace('<span><b>${escProd(x.quantidade)} pç</b>', '<span>${x.acabamentoV992?`<b>Aplainados prontos · ${x.estoqueOrigem==="estoque2"?"Estoque 2":"Estoque 1"}</b> · `:"Madeira normal · "}<b>${escProd(x.quantidade)} pç</b>');
 return app;
}
