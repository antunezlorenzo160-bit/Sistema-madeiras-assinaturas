import {readFileSync} from 'node:fs';
export function applyProductionMeasuresV1013(app){
 if(app.includes('// PRODUCTION_MEASURES_V1013'))return app;
 const start=app.indexOf('function formatarMaterialCampoUnico('),end=app.indexOf('async function salvarMaterialUsadoProducao(',start);
 if(start<0||end<0)throw Error('Editor de medidas: funções ausentes.');
 const helper=readFileSync(new URL('../public/production-measure-editor.mjs',import.meta.url),'utf8').replace(/^export /gm,'');
 app=app.slice(0,start)+'// PRODUCTION_MEASURES_V1013\n'+helper+`\nfunction iniciarCaixinhasMaterialUsado(){
 document.querySelectorAll('.prod-material-boxes').forEach(grupo=>{
  if(grupo.dataset.pronto==='1')return;grupo.dataset.pronto='1';
  const source=document.createElement('input');source.className='prod-material-input';source.value=grupo.dataset.prodValor||'';grupo.append(source);
  mountProductionMeasuresV1013(source,{onCommit:value=>salvarMaterialUsadoProducao({dataset:{prodPedido:grupo.dataset.prodPedido,prodChave:grupo.dataset.prodChave},value})});
  const help=document.createElement('small');help.textContent='Quantidade × espessura (cm) × largura (cm) × comprimento real (m). Digite x entre as medidas. Espaço ou toque fora da caixinha para começar outra. Ex.: 1x5x15x5';grupo.append(help);
 });
 document.querySelectorAll('[data-planed-text]').forEach(source=>mountProductionMeasuresV1013(source));
}\n`+app.slice(end);
 return app;
}
