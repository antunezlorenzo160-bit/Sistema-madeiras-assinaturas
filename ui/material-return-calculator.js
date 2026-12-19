// Reuses native fields and mode controls; every launch goes only through the return transaction.
function createReturnCalculatorV973(options){
 const el=id=>document.getElementById(id),add=(host,tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;host.append(n);return n;};
 const button=(host,text,fn)=>{const n=add(host,'button',text);n.type='button';n.className='btn btn-secondary';n.onclick=fn;return n;};
 const money=cents=>(cents/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
 const fieldIds=['calcMadeira','espessura','largura','comprimento','quantidade','volumeFechadoV387','volumeGranelV384','precoM3','calcTipoM3V829','lastroChooseV826','unitThicknessV962','unitWidthV962','unitLengthV962','unitSpeciesV962','unitProductV962','chkEndireitamento','chkAplainamento','chkVerdeFechado'];
 let originInfo=null,autoDestination=null,finishInfo=null,finishDestination=null;
 let creditPreview=null,refundProcessing=null,processingLabel=null,launchStatus=null,launchFailure='';
 const needsDestination=()=>!['estoque1','estoque2'].includes(stock.value)&&!(allSelected&&stock.value==='auto'&&!missingOrigins());
 function showLaunchStatus(text){if(launchStatus){launchStatus.textContent=text;launchStatus.hidden=!text;}}
 const refundProcessingEnabled=()=>Boolean(refundProcessing?.checked&&(allSelected?source.lines.some(line=>source.processing?.[line.key]?.aplainado):source.processing?.[lineKey]?.aplainado));
 let allSelected=false,allHost=null,totalButton=null,selectAllButton=null;
 let running=false,busy=false,snapshot=null,source=null,state=null,lineKey='',details=null,selector=null,stock=null,condition=null,reason=null,date=null,message=null,registered=null,receipts=[],recoverButton=null,retryButton=null,applying=false;
 const current=()=>source?.lines.find(row=>row.key===lineKey);
 function finishName(line){
  const kind=line.physical.tipoMedida||line.physical.tipoCadastro||'m3';
  if(kind!=='m3')return ({m2:'Beneficiado (m²)',linear:'Produto por metro linear',unidade:'Produto por unidade',granel:'A granel'})[kind]||'Acabamento a conferir';
  const info=source.processing?.[line.key];if(!info)return 'Acabamento não informado';
  return info.aplainado?(info.endireitado?'Aplainado · Endireitado':'Aplainado'):(info.endireitado?'Endireitado · Sem aplainamento':'Sem aplainamento');
 }
 function showFinish(){
  if(!finishInfo||!current())return;
  const lines=allSelected?source.lines.filter(line=>line.soldUnits>(state.returned[line.key]||0)):[current()];
  finishInfo.value=[...new Set(lines.map(finishName))].join(' / ');
  if(condition.value!=='available'){finishDestination.textContent=(condition.value==='damaged'?'Material danificado':'Material em avaliação')+': fica fora do estoque disponível.';return;}
  if(allSelected){finishDestination.textContent='Cada material aprovado seguirá para a planilha do seu tipo e acabamento, no destino selecionado.';return;}
  const line=current(),kind=line.physical.tipoMedida||line.physical.tipoCadastro||'m3',plan=kind==='m3'?(source.processing?.[line.key]?(source.processing[line.key].aplainado?'Aplainados':'Madeira normal'):'Acabamento a conferir'):kind==='m2'?'Beneficiados':kind==='linear'?'Metro linear':kind==='unidade'?'Unidades':'A granel',dest=stock.value==='estoque2'?'Estoque 2':stock.value==='estoque1'?'Estoque 1':'destino a escolher';
  finishDestination.textContent='Se aprovado: '+plan+' · '+dest+'. O acabamento vem do documento; devolver o valor dos serviços é uma escolha separada.';
 }

 const validStock=()=>['estoque1','estoque2'].includes(stock.value)?stock.value:'estoque1';
 const missingOrigins=()=>source.lines.some(line=>line.soldUnits>(state.returned[line.key]||0)&&!source.stockOrigins?.[line.key]);
 const formatTotals=totals=>Object.entries(totals).map(([unit,value])=>Number(value).toLocaleString('pt-BR',{minimumFractionDigits:unit==='un.'?0:4,maximumFractionDigits:4})+' '+unit).join(' · ')||'0,0000 m³';
 function selectAll(){
  if(busy||options.hasPending())return;
  allSelected=true;selector.value='__all__';document.body.classList.add('return-all-v974');allHost.hidden=false;
  stock.value=missingOrigins()?'':'auto';stock.disabled=false;stock.title='Escolha um destino para todos os materiais ou mantenha o retorno às origens registradas.';if(autoDestination){autoDestination.disabled=missingOrigins();autoDestination.hidden=false;}if(originInfo)originInfo.value=missingOrigins()?'':[...new Set(source.lines.filter(line=>line.soldUnits>(state.returned[line.key]||0)).map(line=>source.stockOrigins?.[line.key]).filter(Boolean))].map(value=>value==='estoque2'?'Estoque 2':'Estoque 1').join(' · ');freeze(false);preview();
 }

 const destinationEntries=()=>{const rows=allSelected?returnAllEntriesV974(source,state,condition.value,validStock()):[returnCalculatorEntryV973(current(),state,fields())];return ['estoque1','estoque2'].includes(stock.value)?rows.map(row=>({...row,stock:stock.value})):rows;};
 const fields=()=>{
  const value=id=>el(id)?.value||'';
  return {mode:modoMedida,espessura:value(modoMedida==='unidade'?'unitThicknessV962':'espessura'),largura:value(modoMedida==='unidade'?'unitWidthV962':'largura'),comprimento:value(modoMedida==='unidade'?'unitLengthV962':'comprimento'),quantidade:value('quantidade'),volume:modoMedida==='m3fechado'?value('volumeFechadoV387'):modoMedida==='linear'&&current()?.physical.linearTotalV744?value('comprimento'):value('volumeGranelV384'),condition:condition.value};
 };
 function check(){try{options.guard();}catch(error){if(running)stop(true);throw error;}if(!running)throw Error('Abra uma devolução antes de lançar.');}
 function selectLine(){
  if(busy)return;allSelected=false;document.body.classList.remove('return-all-v974');if(allHost)allHost.hidden=true;const line=current();if(!line)return;
  applying=true;
  try{
   const p=line.physical,kind=p.tipoMedida||p.tipoCadastro||'m3';
   cancelarCalculoEntradaV904();
   modoMedida=kind==='m3'&&(p.vendaFechadaM3||p.lastroM3V825)?'m3fechado':kind;
   aplicarModoMedida();
   for(const [id,key]of [['calcMadeira','madeiraId'],['espessura','espessura'],['largura','largura'],['comprimento','comprimento'],['calcTipoM3V829','tipoBitolaV829'],['unitThicknessV962','espessura'],['unitWidthV962','largura'],['unitLengthV962','comprimento']])if(el(id))el(id).value=String(p[key]??'');
   if(kind==='unidade'&&typeof unitCatalogRefreshV962==='function')unitCatalogRefreshV962(true);
   if(el('lastroChooseV826'))el('lastroChooseV826').value='pecas';
   if(el('quantidade'))el('quantidade').value=String(line.scale===1?line.soldUnits-(state.returned[line.key]||0):1);
   if(el('volumeFechadoV387'))el('volumeFechadoV387').value=String((line.soldUnits-(state.returned[line.key]||0))/line.scale);
   if(el('volumeGranelV384'))el('volumeGranelV384').value='';
   for(const id of ['chkEndireitamento','chkAplainamento'])if(el(id))el(id).checked=false;
   const origin=source.stockOrigins?.[line.key]||'';
   stock.value=origin;stock.disabled=false;if(originInfo)originInfo.value=origin?(origin==='estoque2'?'Estoque 2':'Estoque 1'):'';if(autoDestination){autoDestination.disabled=true;autoDestination.hidden=true;}
   stock.title='Escolha o destino da entrada deste material.';
  }finally{applying=false;}
  freeze(false);preview();
 }
 function preview(){
  if(!running)return false;
  if(applying)return true;
  try{
   check();
   const line=current();if(!line)return true;
   showLaunchStatus(launchFailure||(busy?'Registrando devolução…':options.hasPending()?'Confirmação pendente. Abra Devolução e use Conferir lançamento pendente antes de tentar novamente.':needsDestination()?'Escolha o destino no painel Devolução antes de lançar. '+(condition.value==='available'?'':'Material danificado ou em avaliação fica fora do estoque disponível.') :''));
   const p=line.physical;showFinish();
   if(processingLabel)processingLabel.hidden=!(allSelected?source.lines.some(row=>source.processing?.[row.key]?.aplainado):source.processing?.[lineKey]?.aplainado);
   if(el('calcMadeira')){el('calcMadeira').value=String(p.madeiraId||'');el('calcMadeira').disabled=true;}
   for(const id of ['calcTipoM3V829','unitSpeciesV962','unitProductV962'])if(el(id))el(id).disabled=true;
   if(el('btnLancar')){el('btnLancar').textContent=busy?'Registrando devolução…':'Lançar devolução';el('btnLancar').disabled=busy||options.hasPending();}
   let entries=null,entry=null,credit=0,projection=null,problem='';
   try{
    entries=destinationEntries();
    entry=entries[0];
    projection=materialReturnV970(source,state,{lines:entries,reason:reason.value||'Devolução de material',stock:validStock(),...(['estoque1','estoque2'].includes(stock.value)?{destinationV993:true}:{}),refundServices:false,...(refundProcessingEnabled()?{refundProcessingV992:true}:{}),calculator:true,...(allSelected?{all:true}:{})});credit=projection.creditCents;
   }catch(error){problem=error.message;}
   let amount=entry?Number(entry.quantity):0;
   let suffix=line.unit;
   if(entry?.pieces){amount=entry.pieces.reduce((sum,p)=>sum+Number(p.espessura)*Number(p.largura)*Number(p.comprimento)*Number(p.quantidade)/10000,0);suffix='m³';}
   else if(entry&&line.scale===1&&(p.tipoMedida||p.tipoCadastro)==='m2'){amount=Number(p.largura)/100*Number(p.comprimento)*Number(entry.quantity);suffix='m²';}
   else if(entry&&line.scale===1&&(p.tipoMedida||p.tipoCadastro)==='linear'){amount=Number(p.comprimento)*Number(entry.quantity);suffix='m';}
   if(el('previewVolume'))el('previewVolume').textContent=amount.toLocaleString('pt-BR',{maximumFractionDigits:6})+' '+suffix;
   if(el('previewTotal'))el('previewTotal').textContent=amount.toLocaleString('pt-BR',{maximumFractionDigits:6})+' '+suffix;
   if(el('previewValor')){el('previewValor').textContent=money(credit);if(el('previewValor').previousElementSibling)el('previewValor').previousElementSibling.textContent='Crédito a gerar';}
   if(creditPreview)creditPreview.textContent=projection?(source.financial?.status==='paid'?'Documento pago. ':source.financial?.status==='credit'?'Documento quitado com crédito. ':source.financial?.status==='partial'?'Documento parcialmente pago. ':'Nenhum pagamento registrado. ')+'Valor do material: '+money(projection.materialCents)+(projection.servicesCents?' · Serviços a devolver: '+money(projection.servicesCents):'')+' · Abatimento previsto: '+money(projection.debtReductionCents)+' · Crédito previsto: '+money(projection.creditCents):'Crédito previsto: selecione a quantidade que está sendo devolvida.';
   if(creditPreview&&(allSelected?source.lines.some(row=>source.processing?.[row.key]?.aplainado):source.processing?.[lineKey]?.aplainado))creditPreview.textContent+=refundProcessingEnabled()?' · Aplainamento e endireitamento incluídos na devolução.':' · Serviços não incluídos. Para devolver os serviços, marque a opção no painel Devolução.';
   if(el('labelPreview1'))el('labelPreview1').textContent='Quantidade a devolver';
   if(el('labelPreview2'))el('labelPreview2').textContent='Devolução atual';
   if(el('precoM3'))el('precoM3').value=String(line.materialCents/100/(line.soldUnits/line.scale));
   if(el('precoBitolaAoLado'))el('precoBitolaAoLado').textContent=money(Math.round(line.materialCents/(line.soldUnits/line.scale)))+'/'+line.unit;
   if(el('unitPriceV967'))el('unitPriceV967').textContent=money(Math.round(line.materialCents/(line.soldUnits/line.scale)))+'/un.';
   const totals=returnRemainingTotalsV974(source,state),totalText=formatTotals(totals);
   if(el('sumVolumeTopo'))el('sumVolumeTopo').textContent=totalText;
   if(el('labelTotalTopo'))el('labelTotalTopo').textContent='Total disponível no documento';
   if(el('precoFechadoV387'))el('precoFechadoV387').textContent=money(Math.round(line.materialCents/(line.soldUnits/line.scale)))+'/'+line.unit;
   if(allSelected){
    if(el('previewVolume'))el('previewVolume').textContent=(entries?.length||0)+' materiais';
    if(el('previewTotal'))el('previewTotal').textContent=totalText;
    if(el('labelPreview1'))el('labelPreview1').textContent='Todas as espécies e bitolas';
    if(el('labelPreview2'))el('labelPreview2').textContent='Devolução total';
   }
   if(totalButton){totalButton.disabled=busy||options.hasPending();totalButton.textContent=busy?'Registrando devolução total…':'Lançar devolução total';}
   const remaining=(line.soldUnits-(state.returned[line.key]||0))/line.scale;
   details.querySelector?.('summary')?.setAttribute('aria-label',options.hasPending()?'Devolução: confirmação pendente':'Devolução');
   message.textContent=(busy?'Registrando… ':options.hasPending()?'Confira a confirmação pendente antes de lançar novamente. ':'')+(allSelected?'Saldo total do documento: '+totalText:'Saldo para devolver: '+remaining.toLocaleString('pt-BR',{maximumFractionDigits:6})+' '+line.unit)+(problem?' · '+problem:'');
  }catch(error){message.textContent=error.message;}
  return true;
 }
 function showReceipts(){
  registered.replaceChildren();
  add(registered,'h3','Materiais devolvidos');
  if(!receipts.length)add(registered,'p','Os materiais aparecerão aqui conforme forem lançados.');
  for(const receipt of receipts){
   const row=add(registered,'div');row.className='return-origin-v970';
   for(const line of receipt.lines){add(row,'strong',line.description);add(row,'p',line.quantity.toLocaleString('pt-BR',{maximumFractionDigits:6})+' '+line.unit+' · Crédito: '+money(line.creditCents)+(line.debtReductionCents?' · Abatimento: '+money(line.debtReductionCents):'')+' · '+({available:'Retorno ao '+(line.stock==='estoque2'?'Estoque 2':'Estoque 1')+(line.acabamentoV992==='aplainado'?' · Aplainados':''),inspection:'Em avaliação',damaged:'Danificado'})[line.condition]);for(const piece of line.pieces||[])add(row,'p',piece.quantidade+' pç · '+piece.espessura+' × '+piece.largura+' cm × '+piece.comprimento+' m');}
   button(row,'Ver comprovante',()=>{try{stop();options.showReceipt(receipt);abrirInicioDestinoV492('materialReturnsV970');}catch(error){details.open=true;message.textContent=error.message;}});
  }
  if(receipts.length&&window.__smExchangeV990)button(registered,'Escolher materiais substitutos',()=>window.__smExchangeV990.begin([...receipts]).catch(error=>{launchFailure=error.message;showLaunchStatus(launchFailure);details.open=true;message.textContent=error.message;}));
  const abated=receipts.reduce((sum,r)=>sum+(r.debtReductionCents||0),0);if(abated)add(registered,'p','Abatimento da dívida registrado: '+money(abated));
  add(registered,'strong','Crédito registrado nesta devolução: '+money(receipts.reduce((sum,r)=>sum+r.creditCents,0)));
 }
 function accept(result){
  const receipt=result.receipt;
  if(!receipts.some(row=>row.id===receipt.id)){
   receipts.push(receipt);
   if(result.state){state.returned={...result.state.returned};state.revision=result.state.revision;if(result.state.servicesReturnedV992)state.servicesReturnedV992={...result.state.servicesReturnedV992};}
   else{for(const line of receipt.lines)state.returned[line.key]=(state.returned[line.key]||0)+line.units;state.revision++;}
   if(result.financial)source.financial=result.financial;
  }
  launchFailure='';showLaunchStatus('Devolução registrada. Confira os materiais abaixo.');
  showReceipts();recoverButton.hidden=true;
  if(el('quantidade'))el('quantidade').value='1';
  if(el('volumeFechadoV387'))el('volumeFechadoV387').value='';
  if(el('volumeGranelV384'))el('volumeGranelV384').value='';
  if(modoMedida==='m3'&&el('largura'))el('largura').value='';
  if(result.refreshRequired){stop(true);options.showReceipt(receipt);abrirInicioDestinoV492('materialReturnsV970');}
 }
 async function launch(){
  if(!running)return;
  if(busy)return;busy=true;launchFailure='';let failure='';
  try{
   check();if(options.hasPending())throw Error('Confira a confirmação pendente antes de lançar novamente.');
   if(needsDestination())throw Error('Escolha o destino da devolução: Estoque 1 ou Estoque 2.'+(condition.value==='available'?'':' O destino identifica onde o material será recebido; ele não entra no estoque disponível.'));
   const line=current(),entries=destinationEntries();
   if(!crmDate(date.value)||date.value<source.date||date.value>crmToday())throw Error('Confira a data da devolução.');
   // Freeze controls before awaiting any network request. The immutable command is persisted first.
   freeze(true);showLaunchStatus('Registrando devolução…');
   const result=await options.confirm({entries,all:allSelected,stock:validStock(),destinationV993:['estoque1','estoque2'].includes(stock.value),condition:condition.value,reason:reason.value.trim()||'Devolução de material',date:date.value,refundProcessingV992:refundProcessingEnabled()});
   accept(result);
  }catch(error){failure=error.message;launchFailure=failure;showLaunchStatus(failure);details.open=true;message.textContent=failure;recoverButton.hidden=!options.hasPending();if(needsDestination())stock.focus?.();launchStatus?.scrollIntoView?.({block:'nearest',behavior:'smooth'});}
  finally{busy=false;if(running){freeze(options.hasPending());if(!options.hasPending())preview();if(failure)message.textContent=failure;}}
 }
 function freeze(disabled){
  for(const n of [selector,condition,reason,date,...(refundProcessing?[refundProcessing]:[])])n.disabled=disabled;
  stock.disabled=disabled;
  if(totalButton)totalButton.disabled=disabled;
  if(selectAllButton)selectAllButton.disabled=disabled;
  for(const id of fieldIds){const n=el(id);if(n)n.disabled=disabled||allSelected||['calcMadeira','calcTipoM3V829','unitSpeciesV962','unitProductV962'].includes(id);}
  const launch=el('btnLancar');if(launch)launch.disabled=disabled;
  if(recoverButton)recoverButton.hidden=!options.hasPending();
  if(retryButton)retryButton.hidden=!options.hasPending();
 }
 async function recover(){
  if(busy)return;busy=true;
  try{check();const result=await options.recover();if(result)accept(result);else message.textContent='Confirmação ainda não localizada. Use Repetir lançamento pendente para reenviar os mesmos dados.';}
  catch(error){message.textContent=error.message;}
  finally{busy=false;if(running){freeze(options.hasPending());if(!options.hasPending())preview();}}
 }
 function start(nextSource,nextState){
  if(options.hasPending())throw Error('Confira a confirmação pendente antes de iniciar outra devolução.');
  if(running)stop();
  options.guard();
  const host=el('calculadora');if(!host)throw Error('A calculadora não está disponível.');
  cancelarCalculoEntradaV904();
  snapshot={valueLabel:el('previewValor')?.previousElementSibling?.textContent,stock:typeof estoqueCargaAtual==='undefined'?null:estoqueCargaAtual,storedMode:window.__v456Local?.getItem('modo_medida_v1'),mode:modoMedida,destino:typeof destinoAtual==='undefined'?null:destinoAtual,fields:fieldIds.map(id=>{const n=el(id);return [id,n?{value:n.value,checked:n.checked,disabled:n.disabled}:null];}),radios:[...document.querySelectorAll('input[name="destinoLancamento"],input[name="estoqueCarga"]')].map(n=>[n,n.checked])};
  source=nextSource;state=nextState;lineKey=source.lines.find(line=>line.soldUnits>(state.returned[line.key]||0))?.key||source.lines[0]?.key;
  if(!lineKey){snapshot=null;throw Error('Não há materiais nesta entrega.');}
  running=true;allSelected=false;receipts=[];launchFailure='';document.body.classList.add('return-mode-v973');
  details=document.createElement('details');details.id='returnCalcPanelV973';details.className='card';details.open=true;host.prepend(details);
  add(details,'summary','Devolução');
  add(details,'strong',source.customer.name);add(details,'p',(source.kind==='order'?'Pedido: ':'Carregamento: ')+source.id);
  add(details,'p','Cada lançamento devolve o material com desconto, abate o saldo a pagar e gera crédito apenas sobre o que já foi pago. Frete e acréscimos ficam fora. Nos aplainados, o responsável pode optar por devolver os serviços originais.');
  const label=(name)=>add(details,'label',name);
  selector=add(label('Material da venda'),'select');selector.add(new Option('Selecionar tudo — devolução total','__all__'));
  for(const line of source.lines)selector.add(new Option('Item '+(Number(line.key)+1)+' · '+line.description+' · '+finishName(line),line.key));
  selector.value=lineKey;selector.onchange=()=>{if(selector.value==='__all__')selectAll();else{lineKey=selector.value;selectLine();}};
  selectAllButton=button(details,'Selecionar tudo',selectAll);
  originInfo=add(label('Origem registrada no documento'),'input');originInfo.readOnly=true;originInfo.placeholder='Origem não registrada';originInfo.value='';
  stock=add(label('Destino da devolução'),'select');stock.add(new Option('Escolha o destino…',''));stock.add(new Option('Estoque 1','estoque1'));stock.add(new Option('Estoque 2','estoque2'));autoDestination=new Option('Retornar cada material à sua origem registrada','auto');stock.add(autoDestination);
  finishInfo=add(label('Acabamento do item — conforme documento'),'input');finishInfo.readOnly=true;
  finishDestination=add(details,'p');finishDestination.setAttribute('role','status');
  condition=add(label('Condição'),'select');for(const [v,t]of [['available','Aprovado para retornar ao estoque'],['inspection','Em avaliação'],['damaged','Danificado']])condition.add(new Option(t,v));condition.value='available';
  processingLabel=label('Devolver aplainamento e endireitamento cobrados na venda');processingLabel.hidden=true;
  refundProcessing=add(processingLabel,'input');refundProcessing.type='checkbox';refundProcessing.checked=false;refundProcessing.onchange=()=>preview();
  reason=add(label('Motivo'),'input');reason.value='Sobra de material na obra';reason.maxLength=1000;
  date=add(label('Data'),'input');date.type='date';date.value=crmToday();date.min=source.date;date.max=crmToday();
  for(const n of [stock,condition,reason,date])n.oninput=()=>preview();
  button(details,'Conferir documento',()=>{try{options.openDocument(source);}catch(error){details.open=true;message.textContent=error.message;}});
  button(details,'Voltar às devoluções',()=>{try{stop();abrirInicioDestinoV492('materialReturnsV970');options.resume();}catch(error){details.open=true;message.textContent=error.message;}});
  message=add(details,'p');message.setAttribute('role','status');
  recoverButton=button(details,'Conferir lançamento pendente',recover);recoverButton.hidden=true;
  const retry=retryButton=button(details,'Repetir lançamento pendente',async()=>{
   if(busy||!options.hasPending())return;busy=true;
   try{check();const result=await options.retry();accept(result);}catch(error){message.textContent=error.message;}finally{busy=false;if(running){freeze(options.hasPending());if(!options.hasPending())preview();}}
  });retry.hidden=true;
  // Pending status remains explicit even while the disclosure is collapsed.
  const pendingObserver=new MutationObserver(()=>{retry.hidden=!options.hasPending();recoverButton.hidden=!options.hasPending();});
  pendingObserver.observe(message,{childList:true,characterData:true,subtree:true});details._pendingObserver=pendingObserver;
  allHost=document.createElement('div');allHost.id='returnAllActionV974';allHost.className='card';allHost.hidden=true;
  add(allHost,'strong','Todas as espécies e bitolas — saldo restante do documento');totalButton=button(allHost,'Lançar devolução total',launch);host.prepend(allHost);host.prepend(details);
  launchStatus=document.createElement('p');launchStatus.id='returnLaunchStatusV999';launchStatus.className='card';launchStatus.setAttribute('role','status');launchStatus.setAttribute('aria-live','polite');launchStatus.hidden=true;host.append(launchStatus);
  creditPreview=document.createElement('p');creditPreview.id='returnCreditPreviewV976';creditPreview.className='card';creditPreview.setAttribute('role','status');host.append(creditPreview);
  registered=document.createElement('div');registered.id='returnCalcRegisteredV973';registered.className='card';host.append(registered);showReceipts();
  try{abrirInicioDestinoV492('calculadora');selectLine();details.open=false;}
  catch(error){stop();throw error;}
 }
 function stop(force=false){
  if(!running)return;
  if(busy&&!force)throw Error('Aguarde o registro da devolução antes de sair.');
  running=false;cancelarCalculoEntradaV904();details?._pendingObserver?.disconnect();details?.remove();registered?.remove();allHost?.remove();creditPreview?.remove();launchStatus?.remove();document.body.classList.remove('return-mode-v973');document.body.classList.remove('return-all-v974');
  const previous=snapshot;snapshot=null;
  if(previous){
   modoMedida=previous.mode;
   aplicarModoMedida();
   for(const [id,data]of previous.fields){const n=el(id);if(n&&data){n.value=data.value;n.checked=data.checked;n.disabled=data.disabled;}}
   for(const [n,checked]of previous.radios)n.checked=checked;
   if(previous.stock!==null)estoqueCargaAtual=previous.stock;
   if(previous.destino!==null){destinoAtual=previous.destino;window.__v456Local?.setItem('destino_lancamento_v1',previous.destino);}
   if(previous.storedMode==null)window.__v456Local?.removeItem('modo_medida_v1');else window.__v456Local?.setItem('modo_medida_v1',previous.storedMode);
   if(el('previewValor')?.previousElementSibling&&previous.valueLabel!=null)el('previewValor').previousElementSibling.textContent=previous.valueLabel;
   calcPreview();
  }
 }
 return {start,stop,preview,launch,selectAll,active:()=>running,refresh:()=>{if(running)preview();}};
}
