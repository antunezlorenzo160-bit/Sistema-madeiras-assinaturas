function unitCalcModeV912(){
 const active=modoMedida==='unidade';document.body.classList.toggle('calc-unit-v912',active);
 $('btnModoUnidadeV911').classList.toggle('active',active);
 unitCatalogRefreshV962(true);
 if(!active)return;
 const selectedStock=document.querySelector('input[name="estoqueCarga"]:checked');if(selectedStock?.value.startsWith('verde')){const target=selectedStock.value==='verde2'?'estoque2':'estoque1',radio=document.querySelector('input[name="estoqueCarga"][value="'+target+'"]');if(radio){radio.checked=true;estoqueCargaAtual=target;}}
 $('labelCalcMadeiraV384').textContent='Produto cadastrado / qualidade';
 $('labelQuantidade').textContent='Quantidade (un.)';$('labelPreco').textContent='Preço por unidade (R$)';
 $('labelTotalTopo').textContent='Unidades lançadas';$('labelPreview1').textContent='Preço por unidade';$('labelPreview2').textContent='Quantidade';
 $('labelSumVolume').textContent='Quantidades por unidade';$('btnLancar').textContent='Lançar unidades';
 if(destinoSelecionado()==='plaina'){
  document.querySelector('input[name="destinoLancamento"][value="orcamento"]').checked=true;
  destinoAtual='orcamento';window.__v456Local.setItem('destino_lancamento_v1',destinoAtual);
 }
}
function unitCalcPreviewV912(){
 const wood=madeiras.find(row=>String(row.id)===String($('calcMadeira').value)),q=Number($('quantidade').value),valid=Number.isSafeInteger(q)&&q>0&&q<=1000000;
 let price=0,priceError='';
 try{if(wood?.tipoCadastro==='unidade')price=unitPriceV968(wood,typeof unitCatalogDimensionsV966==='function'?unitCatalogDimensionsV966():{});}catch(error){priceError=error.message;}
 let tier='';
 if(!priceError&&wood?.unitMeasurePricesV969?.length&&valid&&typeof attachPriceV710==='function'&&typeof applyDocumentPrices==='function'&&typeof destinoSelecionado==='function'){
  try{
   const destination=destinoSelecionado();
   if(['orcamento','carga'].includes(destination)){
    const others=destination==='orcamento'?orcamento:carregamentos.filter(row=>row.grupoCargaId===sessaoCargaAtual&&row.cargaStatus==='montagem');
    const candidate=unitEntryV912(wood,q,unitCatalogDimensionsV966()),attached=attachPriceV710(candidate,others),priced=applyDocumentPrices([...others,attached],{lastOnly:true})[0];
    price=priced.preco;tier=priced.priceTierV1||'varejo';
   }
  }catch(error){priceError=error.message;price=0;}
 }
 const hint=$('unitCatalogHintV962');if(hint){const reference=!priceError&&wood?.unitMeasurePricesV969?.length?unitMeasureReferenceV969(wood,typeof unitCatalogDimensionsV966==='function'?unitCatalogDimensionsV966():{}):null;hint.textContent=priceError||(!wood?'Escolha a espécie e o tipo.':reference?'Referência: '+reference.espessura+' × '+reference.largura+' cm × '+reference.comprimento+' m'+(tier?' · '+(tier==='atacado'?'Atacado':'Varejo'):''):'');}

 $('precoM3').value=price;
 const unitPrice=$('unitPriceV967');if(unitPrice)unitPrice.textContent=wood?.tipoCadastro==='unidade'&&!priceError?moeda(price)+'/un.':'— /un.';
 $('previewVolume').textContent=moeda(price)+'/un.';$('previewTotal').textContent=unitQuantityTextV912(valid?q:0);$('previewValor').textContent=moeda(valid?Math.round(price*100)*q/100:0);
 const details=$('unitCalcDetailsV912');if(details)details.textContent=wood?.tipoCadastro==='unidade'?[wood.produto,wood.bitolaUnidadeV910,'Qualidade '+wood.qualidade,'Saldo inicial do cadastro: Estoque 1'].filter(Boolean).join(' · '):'Selecione o produto cadastrado por unidade.';
 const rows=fonteResumoAtual().filter(row=>row.tipoMedida==='unidade');$('sumVolumeTopo').textContent=unitQuantityTextV912(rows.reduce((sum,row)=>sum+Number(row.quantidade||0),0));
}
function unitResetV912(q){
 if(String($('quantidade').value)!==String(q)||window.__smCalcKeyboardV733?.canResetAfterLaunch()===false)return;
 $('quantidade').value='1';
 const width=$('unitWidthV962');if(!width)return;width.value='';
 const focus=()=>{if(width.value!==''||modoMedida!=='unidade'||window.__smCalcKeyboardV733?.canRestoreFocus(width)===false)return;try{width.focus({preventScroll:true});}catch{}};
 requestAnimationFrame(focus);setTimeout(focus,80);setTimeout(focus,220);
}
let unitOpeningBusyV912=false;
async function unitPrepareOpeningV912(id){
 let wood=madeiras.find(row=>String(row.id)===String(id));if(!wood||wood.tipoCadastro!=='unidade'||wood.unitOpeningPostedV912)return;
 if(unitOpeningBusyV912||lotePacotesEmCurso||window.__smLoadRecoveryNeedsReload||window.__smLoadDeductionJournal.busy)throw Error('Aguarde a gravação do saldo inicial por unidade.');
 unitOpeningBusyV912=true;
 const journal=window.__smLoadDeductionJournal,company=empresaV456;
 try{
  exigirEscritaPlano();
  if(await journal.recover()){window.__smLoadRecoveryNeedsReload=true;throw Error('Reabra o sistema para carregar o saldo recuperado.');}
  wood=madeiras.find(row=>String(row.id)===String(id));if(!wood||wood.unitOpeningPostedV912)return;
  if(empresaV456!==company)throw Error('A empresa mudou. Reabra a calculadora.');
  const quantity=Number(wood.estoque||0);if(!Number.isSafeInteger(quantity)||quantity<0||quantity>1000000)throw Error('Confira o saldo inicial inteiro no cadastro por unidade.');
  const now=Date.now(),nextWood={...wood,unitOpeningPostedV912:now,atualizadoEm:now},nextWoods=madeiras.map(row=>row.id===wood.id?nextWood:row);
  const operations=[{nome:COL.madeiras,id:wood.id,obj:nextWood,modo:'set'}],stock=estoque1Lancamentos.slice(),history=movimentos.slice();
  if(quantity){
   const line={...unitEntryV912(wood,quantity),id:'unidade-inicial-'+wood.id,destino:'estoque1',unitOpeningV912:true,atualizadoEm:now};
   if(stock.some(row=>row.id===line.id))throw Error('O saldo inicial já existe. Sincronize antes de continuar.');
   stock.push(line);operations.push({nome:COL.estoque1,id:line.id,obj:line,modo:'set'});
   const movement={...line,id:crypto.randomUUID(),data:nowBR(),tipo:'entrada',tipoCadastro:'unidade',origem:'Estoque 1',origemMovimentacao:'Estoque inicial por unidade',saldo:unitStockCountV912(stock,wood.id)};
   history.unshift(movement);operations.push({nome:COL.movimentos,id:movement.id,obj:movement,modo:'set'});
  }
  for(const op of operations){const ref=doc(db,op.nome,op.id);employeeCheckLoadWrite(ref,op.obj,op.modo);employeeAssertWrite(ref);}
  const queue=window.__smMergeLoadDeductionQueue(offlineOps(),operations,now,()=>crypto.randomUUID());
  try{await journal.commit([[STORAGE.madeiras,JSON.stringify(nextWoods)],['estoque1_lancamentos_v1',JSON.stringify(stock)],[STORAGE.movimentos,JSON.stringify(history)],[OFFLINE_OPS_KEY,JSON.stringify(queue)]]);}catch(error){window.__smLoadRecoveryNeedsReload=true;throw error;}
  madeiras=nextWoods;estoque1Lancamentos=stock;movimentos=history;
  agendarSyncLancamentoV902();
 }catch(error){if(journal.busy)window.__smLoadRecoveryNeedsReload=true;throw error;}
 finally{unitOpeningBusyV912=false;}
}
function unitBudgetRowsV912(rows){
 if(!rows.length)return '';
 return '<tr class="orc-tipo-titulo"><td colspan="11">Madeiras por unidade</td></tr><tr><th colspan="3">Produto / bitola / qualidade</th><th colspan="2">Quantidade</th><th colspan="3">Preço/un.</th><th colspan="3">Valor</th></tr>'+rows.map(row=>'<tr><td colspan="3">'+esc(row.madeira)+'</td><td colspan="2">'+unitQuantityTextV912(row.quantidade)+'</td><td colspan="3">'+moeda(row.preco)+'</td><td colspan="3">'+moeda(row.valor)+'</td></tr>').join('');
}
function unitLoadTableV912(group,commercial=false,priced=false){
 const quantity=group.itens.reduce((sum,row)=>sum+Number(row.quantidade||0),0);
 const header='<tr><th>Un.</th><th>Bitola</th><th>Qualidade</th>'+(priced?'<th>Preço un.</th><th>valor</th>':'')+'</tr>';
 const rows=group.itens.map(row=>{const amount=commercial?Number(row._valorComercial||0):Number(row.valor||0),q=Number(row.quantidade||0);return '<tr><td>'+Number(q).toLocaleString('pt-BR')+'</td><td>'+esc(row.bitolaUnidadeV910||'—')+'</td><td>'+esc(row.qualidade||'—')+'</td>'+(priced?'<td>'+moeda(q?amount/q:0)+'/un.</td><td>'+moeda(amount)+'</td>':'')+'</tr>';}).join('');
 return '<section class="v401-carga-grupo v406-carga-bloco"><table class="v404-carga-tabela"><thead><tr><th colspan="'+(priced?5:3)+'">'+esc(group.titulo)+'</th></tr>'+header+'</thead><tbody>'+rows+'</tbody><tfoot><tr class="v599-total-medida"><td colspan="'+(priced?5:3)+'">Total: '+unitQuantityTextV912(quantity)+'</td></tr></tfoot></table></section>';
}
function unitAvailableV912(wood,stock){
 const rows=stock==='estoque2'?estoque2Lancamentos:estoque1Lancamentos;
 return unitStockCountV912(rows,wood.id)+(!wood.unitOpeningPostedV912&&stock!=='estoque2'?Number(wood.estoque||0):0);
}
function unitStockSheetV912(host,stock){
 const rows=madeiras.filter(wood=>wood.tipoCadastro==='unidade');
 host.innerHTML='<div class="table-wrap"><table><thead><tr><th>Produto / bitola / qualidade</th><th>Saldo</th><th>Preço/un.</th></tr></thead><tbody>'+rows.map(wood=>'<tr><td>'+esc(wood.nome)+'</td><td>'+unitQuantityTextV912(unitAvailableV912(wood,stock))+'</td><td>'+moeda(wood.preco)+'</td></tr>').join('')+'</tbody></table></div>';
 if(!rows.length)host.textContent='Nenhum produto por unidade cadastrado.';
}
function unitHistoryV912(host,stock){
 const rows=movimentos.filter(row=>row.tipoCadastro==='unidade'&&row.origem===(stock==='estoque2'?'Estoque 2':'Estoque 1'));
 host.innerHTML='<div class="table-wrap"><table><thead><tr><th>Data</th><th>Produto</th><th>Movimento</th><th>Quantidade</th></tr></thead><tbody>'+rows.map(row=>'<tr><td>'+esc(row.data||'')+'</td><td>'+esc(row.madeira||'')+'</td><td>'+esc(row.tipo==='saida'?'Saída':row.tipo==='entrada'?'Entrada':'Ajuste')+'</td><td>'+unitQuantityTextV912(row.quantidade||row.volume)+'</td></tr>').join('')+'</tbody></table></div>';
}
let unitWriteBusyV912=false;
async function unitStockTransactionV912(item,target,transfer=false){
 if(unitWriteBusyV912||window.__smLoadRecoveryNeedsReload||window.__smLoadDeductionJournal.busy)throw Error('Aguarde a gravação das unidades.');
 unitWriteBusyV912=true;
 const journal=window.__smLoadDeductionJournal,company=empresaV456;
 try{
  exigirEscritaPlano();
  if(await journal.recover()){window.__smLoadRecoveryNeedsReload=true;throw Error('Reabra o sistema para carregar o estoque recuperado.');}
  if(company!==empresaV456)throw Error('A empresa mudou. Reabra a calculadora.');
  if(transfer&&lancamentos.some(row=>String(row.id)===String(item.id)&&row.destino==='transferencia'))return;
  const sourceStock=transfer?(target==='2para1'?'estoque2':'estoque1'):null,destinationStock=transfer?(target==='2para1'?'estoque1':'estoque2'):target;
  if(!['estoque1','estoque2'].includes(destinationStock)||transfer&&!['1para2','2para1'].includes(target))throw Error('Selecione os estoques da operação.');
  const stock1=estoque1Lancamentos.slice(),stock2=estoque2Lancamentos.slice(),source=sourceStock==='estoque2'?stock2:stock1,destination=destinationStock==='estoque2'?stock2:stock1;
  if(!transfer&&destination.some(row=>String(row.id)===String(item.id)))return;
  const now=Date.now(),operations=[],newMovements=[];let value=Number(item.valor),remaining=Number(item.quantidade);
  if(!Number.isSafeInteger(remaining)||remaining<1||item.tipoMedida!=='unidade')throw Error('Quantidade por unidade inválida.');
  if(transfer){
   value=0;
   for(let index=source.length-1;index>=0&&remaining>0;index--){
    const old=source[index];if(!unitSameStockV912(old,item))continue;
    const available=Number(old.quantidade);if(!Number.isSafeInteger(available)||available<0)throw Error('Confira o saldo por unidade.');
    const take=Math.min(available,remaining);if(!take)continue;remaining-=take;const part=Math.round(Number(old.valor||0)*100*take/available)/100;value+=part;
    if(take===available){source.splice(index,1);operations.push({nome:COL[sourceStock],id:old.id,modo:'delete'});}
    else{const next={...old,quantidade:available-take,volume:available-take,volumeReal:available-take,valor:Math.round((Number(old.valor||0)-part)*100)/100,atualizadoEm:now};source[index]=next;operations.push({nome:COL[sourceStock],id:next.id,obj:next,modo:'set'});}
   }
   if(remaining>0)throw Error('ESTOQUE_INSUFICIENTE|'+(Number(item.quantidade)-remaining)+'|'+item.quantidade+'|'+(sourceStock==='estoque2'?'Estoque 2':'Estoque 1'));
  }
  const line={...item,id:transfer?crypto.randomUUID():item.id,destino:destinationStock,volume:Number(item.quantidade),volumeReal:Number(item.quantidade),valor:Math.round(value*100)/100,atualizadoEm:now,...(transfer?{transferencia:true,transferenciaDe:sourceStock==='estoque2'?'Estoque 2':'Estoque 1',transferenciaPara:destinationStock==='estoque2'?'Estoque 2':'Estoque 1'}:{})};
  destination.push(line);operations.push({nome:COL[destinationStock],id:line.id,obj:line,modo:'set'});
  const movement=(stock,type)=>({...item,id:crypto.randomUUID(),tipo:type,tipoCadastro:'unidade',data:nowBR(),origem:stock==='estoque2'?'Estoque 2':'Estoque 1',volume:Number(item.quantidade),quantidade:Number(item.quantidade),valor:line.valor,saldo:unitStockCountV912(stock==='estoque2'?stock2:stock1,item.madeiraId),atualizadoEm:now,...(transfer?{transferencia:true,transferenciaDe:line.transferenciaDe,transferenciaPara:line.transferenciaPara}:{})});
  if(transfer)newMovements.push(movement(sourceStock,'saida'));
  newMovements.push(movement(destinationStock,'entrada'));
  for(const row of newMovements)operations.push({nome:COL.movimentos,id:row.id,obj:row,modo:'set'});
  for(const op of operations){const ref=doc(db,op.nome,op.id);employeeCheckLoadWrite(ref,op.obj,op.modo);employeeAssertWrite(ref);}
  const summary=[...lancamentos,{...item,destino:transfer?'transferencia':destinationStock,...(transfer?{transferencia:true,transferenciaDe:line.transferenciaDe,transferenciaPara:line.transferenciaPara,valor:line.valor}:{})}],history=[...newMovements,...movimentos],queue=window.__smMergeLoadDeductionQueue(offlineOps(),operations,now,()=>crypto.randomUUID());
  const entries=[[destinationStock==='estoque2'?'estoque2_lancamentos_v1':'estoque1_lancamentos_v1',JSON.stringify(destination)],[STORAGE.lancamentos,JSON.stringify(summary)],[STORAGE.movimentos,JSON.stringify(history)],[OFFLINE_OPS_KEY,JSON.stringify(queue)]];
  if(transfer)entries.push([sourceStock==='estoque2'?'estoque2_lancamentos_v1':'estoque1_lancamentos_v1',JSON.stringify(source)]);
  try{await journal.commit(entries);}catch(error){window.__smLoadRecoveryNeedsReload=true;throw error;}
  if(company!==empresaV456){window.__smLoadRecoveryNeedsReload=true;throw Error('A empresa mudou. Reabra o sistema para carregar os dados.');}
  estoque1Lancamentos=stock1;estoque2Lancamentos=stock2;lancamentos=summary;movimentos=history;
  agendarSyncLancamentoV902();
 }finally{unitWriteBusyV912=false;}
}
