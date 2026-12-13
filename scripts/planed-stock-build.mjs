import {readFileSync} from 'node:fs';
export function applyPlanedStockV992(app){
 if(app.includes('// PLANED_STOCK_V992'))return app;
 const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8'),replace=(a,b)=>{if(!app.includes(a))throw Error('Aplainados: trecho ausente '+a.slice(0,90));app=app.replace(a,()=>b);};
 replace('function calcPreview(){','// PLANED_STOCK_V992\n'+read('public/closed-return-display.mjs').replaceAll('export ','')+'\n'+read('public/planed-stock.mjs').replaceAll('export ','')+'\n'+read('ui/planed-stock.js')+'\nfunction calcPreview(){');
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
 // History has independent controls (also moved into the phone header).
 const history='<button type="button" class="btn btn-secondary historico-tipo-btn" data-histtipo="m2">';replace(history,'<button type="button" class="btn btn-secondary historico-tipo-btn" data-histtipo="aplainados">m³ Aplainados</button>'+history);
 replace("let historicoTipo=['m2','granel'].includes", "let historicoTipo=['aplainados','m2','granel'].includes");
 replace("historicoTipo=['unidade','m2','granel'].includes", "historicoTipo=['aplainados','unidade','m2','granel'].includes");
 const start=app.indexOf('function renderHistoricoPlanilhasM3(){'),end=app.indexOf('\nfunction ',start+1);if(start<0||end<0)throw Error('Histórico m³ ausente.');
 let part=app.slice(start,end);const filter="(x.tipoCadastro||'m3')==='m3'";if(!part.includes(filter))throw Error('Filtro do histórico mudou.');
 part=part.replace(filter,"planedStockMatchesV992({...x,tipoMedida:x.tipoCadastro||x.tipoMedida||'m3'},historicoTipo==='aplainados'?'aplainados':'m3')");
 part=part.replace('`Histórico - ${nomeEstoque}`',"`Histórico - ${nomeEstoque} — ${historicoTipo==='aplainados'?'m³ Aplainados':'m³ Madeira'}`");
 part=part.replace('<th>pç</th>','<th>Qtd.</th>');
 part=part.replace('<div class="planilha-estoque-chip">${nomeEstoque}</div>',"<div class=\"planilha-estoque-chip\">${nomeEstoque}${historicoTipo==='aplainados'?' · Aplainados':''}</div>");
 part=part.replace('${numCm(x.largura)} cm',"${x.returnClosedVolumeV973&&Number(x.largura||0)===0?'Largura mista':numCm(x.largura)+' cm'}");
 app=app.slice(0,start)+part+app.slice(end);
 app=app.replaceAll("historicoTipo==='m2'?'m² Beneficiados'","historicoTipo==='aplainados'?'m³ Aplainados':historicoTipo==='m2'?'m² Beneficiados'");
 replace('function lastroLabelV826(item){return ',"function lastroLabelV826(item){const closed=closedReturnQuantityV997(item,[...estoque1Lancamentos,...estoque2Lancamentos]);if(closed)return closed;return ");
 return app;
}
