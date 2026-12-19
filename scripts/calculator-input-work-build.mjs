import {readFileSync} from 'node:fs';
export function applyCalculatorInputWorkV904(app){
 if(app.includes('// CALCULATOR_INPUT_WORK_V904'))return app;
 const start=app.indexOf("['largura','comprimento'].forEach(id=>$(id).addEventListener('input'"),end=app.indexOf('// Ao tocar nos campos',start);
 if(start<0||end<start)throw Error('Calculator input listeners changed');
 let listeners=app.slice(start,end);
 const original="  if(modoMedida==='m3'||modoMedida==='m3fechado')atualizarPrecoBitolaCalculadora();else calcPreview();";
 if(!listeners.includes(original))throw Error('Calculator dimension listener changed');
 listeners=listeners.replace(original,"  agendarCalculoEntradaV904(modoMedida==='m3'||modoMedida==='m3fechado');");
 listeners=listeners.replaceAll("addEventListener('input',calcPreview)","addEventListener('input',()=>agendarCalculoEntradaV904())");
 listeners=listeners.replace("$('espessura').addEventListener('input',atualizarPrecoBitolaCalculadora);","$('espessura').addEventListener('input',()=>agendarCalculoEntradaV904(true));");
 // Granel dimensions keep their synchronous volume calculation, then schedule pricing.
 listeners=listeners.replace(" $('volumeGranelV384').value=Number.isFinite(total)&&total>0?String(Number(total.toFixed(8))):'';\n calcPreview();", " $('volumeGranelV384').value=Number.isFinite(total)&&total>0?String(Number(total.toFixed(8))):'';\n agendarCalculoEntradaV904();");
 app=app.slice(0,start)+'// CALCULATOR_INPUT_WORK_V904\n'+readFileSync(new URL('../ui/calculator-input-work.js',import.meta.url),'utf8')+'\n'+listeners+app.slice(end);
 const a=app.indexOf('function prepararProximoLancamentoM3(){'),b=app.indexOf('// Renderizações fora da tela',a);
 const reset=app.slice(a,b);if(!reset.includes('  atualizarPrecoBitolaCalculadora();'))throw Error('Calculator reset changed');
 app=app.slice(0,a)+reset.replace('  atualizarPrecoBitolaCalculadora();',"  if(typeof agendarCalculoEntradaV904==='function')agendarCalculoEntradaV904(true);else atualizarPrecoBitolaCalculadora();")+app.slice(b);
 const entry='async function lancar(){';if(!app.includes(entry))throw Error('Calculator entry missing');
 return app.replace(entry,entry+"\n if(typeof cancelarCalculoEntradaV904==='function')cancelarCalculoEntradaV904();");
}
