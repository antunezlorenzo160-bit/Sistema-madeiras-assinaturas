import {readFileSync} from 'node:fs';
export function applyPlanedStockV992(app){
 if(app.includes('// PLANED_STOCK_V992'))return app;
 const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8'),replace=(a,b)=>{if(!app.includes(a))throw Error('Aplainados: trecho ausente '+a.slice(0,90));app=app.replace(a,()=>b);};
 replace('function calcPreview(){','// PLANED_STOCK_V992\n'+read('public/planed-stock.mjs').replaceAll('export ','')+'\n'+read('ui/planed-stock.js')+'\nfunction calcPreview(){');
 const pc='<button class="pc-stock-tab" data-pcstocktab="m2">';replace(pc,'<button class="pc-stock-tab" data-pcstocktab="aplainados">m³ Aplainados</button>'+pc);
 const tab='<button type="button" class="btn btn-secondary estoque-tipo-btn" data-esttipo="m2">';app=app.replaceAll(tab,'<button type="button" class="btn btn-secondary estoque-tipo-btn" data-esttipo="aplainados">m³ Aplainados</button>'+tab);
 replace("estoqueTipo=['unidade','m2','linear','granel'].includes(tipo)","estoqueTipo=['aplainados','unidade','m2','linear','granel'].includes(tipo)");
 replace("estoqueTipo=['m2','linear','granel'].includes(tipo)","estoqueTipo=['aplainados','m2','linear','granel'].includes(tipo)");
 replace("  }else if(n==='m2'){","  }else if(n==='aplainados'){pcTrocarModoEstoquePC('aplainados');\n  }else if(n==='m2'){");
 replace("  if(estoqueTipo==='unidade'){const nota=bloco.querySelector", "  if(estoqueTipo==='aplainados'){renderPlanedStockV992(dest,bloco,fonte,nomeEstoque);return;}\n  if(estoqueTipo==='unidade'){const nota=bloco.querySelector");
 replace("const itens=fonte.filter(x=>(x.tipoMedida||'m3')==='m3'&&!ehMadeiraVerde(x));", "const itens=fonte.filter(x=>planedStockMatchesV992(x,'m3')&&!ehMadeiraVerde(x));");
 app=app.replaceAll("const tipo=['m2','linear','granel'].includes(estoqueTipo)","const tipo=['aplainados','m2','linear','granel'].includes(estoqueTipo)");
 app=app.replaceAll("arr.filter(x=>(x.tipoMedida||'m3')===tipo)","arr.filter(x=>planedStockMatchesV992(x,tipo))");
 app=app.replaceAll("arr.filter(x=>(x.tipoMedida||'m3')===estoqueTipo)","arr.filter(x=>planedStockMatchesV992(x,estoqueTipo))");
 app=app.replaceAll("tipo==='m2'?'m² Beneficiados'","tipo==='aplainados'?'m³ Aplainados':tipo==='m2'?'m² Beneficiados'");
 app=app.replaceAll("estoqueTipo==='m2'?'m² Beneficiados'","estoqueTipo==='aplainados'?'m³ Aplainados':estoqueTipo==='m2'?'m² Beneficiados'");
 replace("pcMarcarAbaEstoque(estoqueTipo==='m2'?'m2':", "pcMarcarAbaEstoque(estoqueTipo==='aplainados'?'aplainados':estoqueTipo==='m2'?'m2':");
 return app;
}
