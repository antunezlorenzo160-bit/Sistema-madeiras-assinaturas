// Opt-in purchase cart. Physical stock is only created by the atomic server confirmation.
let stockPurchaseDraftV728=null,stockPurchaseBusyV728=false,stockPurchaseUnitV755=null;
const purchaseElV728=id=>document.getElementById(id),purchaseStorageV728=()=>'stock_purchase_v728:'+empresaV456;
const purchaseOwnerV728=()=>parent.__smEmployeeMember?.()?.papel==='admin';
function purchaseLaunchNoticeV1045(text){
 const button=purchaseElV728('btnLancar');if(!button)return;
 let node=purchaseElV728('purchaseLaunchStatusV1045');
 if(!node){
  if(!text)return;
  node=document.createElement('p');node.id='purchaseLaunchStatusV1045';node.className='note no-print';
  node.setAttribute('role','status');node.setAttribute('aria-live','polite');
  (button.closest('.largura-lancar-row')||button).after(node);
 }
 node.textContent=String(text||'');node.hidden=!text;
}
function purchaseTodayV819(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function purchaseDateDefaultV819(){const d=stockPurchaseDraftV728;if(d&&!stockPurchaseBusyV728&&!d.pending&&!d.confirmed&&d.operation!=='opening'&&!d.dateManualV819){d.date=purchaseTodayV819();purchaseElV728('purchaseDateV728').value=d.date;}}
function purchaseFreshV728(){return {id:crypto.randomUUID(),operation:'purchase',acknowledged:false,enabled:false,confirmed:false,pending:null,lines:[],stock:null,supplier:'',date:purchaseTodayV819(),dateManualV819:false,reference:'',unit:'',freight:'',other:'',freightIncluded:false,otherIncluded:false};}
function purchaseStoreV728(next){const raw=JSON.stringify(next);window.__v456Local.setItem(purchaseStorageV728(),raw);if(window.__v456Local.getItem(purchaseStorageV728())!==raw)throw Error('Não foi possível preservar o rascunho neste aparelho.');stockPurchaseDraftV728=next;}
function purchaseReadFieldsV728(){purchaseDateDefaultV819();return {...stockPurchaseDraftV728,operation:purchaseElV728('purchaseOperationV811')?.value||'purchase',acknowledged:purchaseElV728('purchaseOpeningAckV811')?.checked===true,...purchasePaymentDraftV757('purchasePay'),enabled:purchaseElV728('purchaseEnabledV728').checked,unitKindV755:purchaseUnitSymbolV755(modoMedida),supplier:purchaseElV728('purchaseSupplierV728').value.trim(),date:purchaseElV728('purchaseDateV728').value,reference:purchaseElV728('purchaseReferenceV728').value.trim(),unit:purchaseElV728('purchaseUnitV728').value,freight:purchaseElV728('purchaseFreightV728').value,other:purchaseElV728('purchaseOtherV728').value,freightIncluded:purchaseElV728('purchaseFreightIncludedV728').checked,otherIncluded:purchaseElV728('purchaseOtherIncludedV728').checked};}
function purchaseInputV728(){if(stockPurchaseBusyV728||stockPurchaseDraftV728?.pending||stockPurchaseDraftV728?.confirmed)return;try{const next=purchaseReadFieldsV728();if((stockPurchaseDraftV728.operation||'purchase')!==next.operation&&stockPurchaseDraftV728.lines.length){purchaseElV728('purchaseOperationV811').value=stockPurchaseDraftV728.operation||'purchase';throw Error('Comece uma nova lista antes de trocar entre compra e estoque inicial.');}if((stockPurchaseDraftV728.operation||'purchase')!==next.operation){next.unit='';next.acknowledged=false;purchaseElV728('purchaseUnitV728').value='';if(purchaseElV728('purchaseOpeningAckV811'))purchaseElV728('purchaseOpeningAckV811').checked=false;}purchaseStoreV728(next);purchaseRenderV728();}catch(e){purchaseElV728('purchaseStatusV728').textContent=e.message;}}
function purchasePayloadV728(draft,includePayment=true){if(draft.operation==='opening')return normalizeInitialStockV811({companyId:empresaV456,id:draft.id,date:draft.date,reference:draft.reference,stock:draft.stock,lines:draft.lines.map(({madeira,...line})=>line),operation:'opening',acknowledged:true});const base=normalizeStockPurchase({companyId:empresaV456,id:draft.id,date:draft.date,supplier:draft.supplier,reference:draft.reference,stock:draft.stock,freightCents:financeCents(draft.freight.trim()||'0'),otherCents:financeCents(draft.other.trim()||'0'),freightIncluded:draft.freightIncluded,otherIncluded:draft.otherIncluded,lines:draft.lines.map(({madeira,...line})=>line)});const payment=includePayment?purchasePaymentInputV757(draft,base.totalCents,base.date):undefined;return payment?{...base,payment}:base;}
function purchaseRawPayloadV728(draft){const parsed=purchasePayloadV728(draft);if(draft.operation==='opening')return {companyId:parsed.companyId,id:parsed.id,date:parsed.date,reference:parsed.reference,stock:parsed.stock,operation:'opening',acknowledged:draft.acknowledged===true,lines:parsed.lines.map(({amountCents,acquisitionCents,...line})=>line)};return {companyId:parsed.companyId,id:parsed.id,date:parsed.date,supplier:parsed.supplier,reference:parsed.reference,stock:parsed.stock,freightCents:parsed.freightCents,otherCents:parsed.otherCents,freightIncluded:parsed.freightIncluded,otherIncluded:parsed.otherIncluded,...(parsed.payment?{payment:parsed.payment}:{}),lines:parsed.lines.map(({amountCents,acquisitionCents,...line})=>line)};}
const purchaseUnitSymbolV755=kind=>kind==='linear'?'m':kind==='m2'?'m²':'m³';
function purchaseUnitLabelV755(){
 const unit=purchaseUnitSymbolV755(modoMedida);
 if(stockPurchaseDraftV728&&!stockPurchaseBusyV728&&!stockPurchaseDraftV728.pending&&!stockPurchaseDraftV728.confirmed){
  const previous=stockPurchaseUnitV755??stockPurchaseDraftV728.unitKindV755??'m³';
  if(previous!==unit)purchaseElV728('purchaseUnitV728').value='';
  stockPurchaseUnitV755=unit;
 }
 const label=purchaseElV728('purchaseUnitLabelV755');if(label)label.textContent=(stockPurchaseDraftV728?.operation==='opening'?'Custo inicial por ':'Preço de compra por ')+purchaseUnitSymbolV755(modoMedida)+' (R$)';
}
function purchaseLineTextV755(line){
 const kind=line.tipoMedida,unit=purchaseUnitSymbolV755(kind);
 const detail=kind==='granel'?'A granel':kind==='linear'?(line.produto+' · '+(Number(line.largura)>0?line.largura+' cm · ':'')+(line.linearTotalV744===true?'Metragem total':line.comprimento+' m · '+line.quantidade+' peças')):kind==='m2'?(line.largura+' cm · '+line.comprimento+' m · '+line.quantidade+' peças'+(line.purchasePacketsV755?' · '+line.purchasePacketsV755+' pacote(s)':'')):line.espessura+' × '+line.largura+' cm · '+line.comprimento+' m · '+(line.lastroM3V825===true?String(line.lastrosV826||1)+' Lstr':line.quantidade+' peças');
 return (line.tipoBitolaV829?line.tipoBitolaV829+' · ':'')+detail+' · '+num4(line.volume)+' '+unit+' · '+(line.unitCents===null?'Custo não informado':finMoneyV722(line.unitCents)+'/'+unit);
}
function purchaseTableHtmlV1044(lines){
 if(!lines.length)return '<p class="note">Preencha a medida na calculadora e toque em Lançar para adicionar.</p>';
 const groups=new Map();
 lines.forEach((line,index)=>{
  const key=JSON.stringify([line.madeiraId,line.madeira,line.tipoMedida,line.tipoBitolaV829,line.produto,line.unitCents,line.closedVolumeM3V1046===true]);
  if(!groups.has(key))groups.set(key,[]);groups.get(key).push({line,index});
 });
 const number=value=>esc(Number(value||0).toLocaleString('pt-BR',{maximumFractionDigits:4}));
 const rows=[...groups.values()].map(group=>{
  const first=group[0].line,unit=purchaseUnitSymbolV755(first.tipoMedida);
  const title=[first.madeira,first.closedVolumeM3V1046?'m³ fechado':null,first.tipoBitolaV829,first.produto].filter(Boolean).join(' · ');
  const cost=first.unitCents===null?'Custo não informado':'Preço de entrada: '+finMoneyV722(first.unitCents)+'/'+unit;
  return '<tr class="purchase-species-v1044"><th colspan="6" scope="rowgroup">'+esc(title)+'<small>'+esc(cost)+'</small></th></tr>'+group.map(({line,index})=>{
   const kind=line.tipoMedida,bulk=kind==='granel',total=kind==='linear'&&line.linearTotalV744===true;
   const quantity=bulk||line.closedVolumeM3V1046?'—':total?'Metragem total':line.lastroM3V825===true?number(line.lastrosV826||1)+' Lstr':number(line.quantidade)+' pç'+(line.purchasePacketsV755?'<small>'+number(line.purchasePacketsV755)+' pacote(s)</small>':'');
   return '<tr><td>'+quantity+'</td><td>'+(kind==='m3'?number(line.espessura):'—')+'</td><td>'+(bulk||!Number(line.largura)?'—':number(line.largura))+'</td><td>'+(bulk||total?'—':number(line.comprimento))+'</td><td>'+esc(num4(line.volume))+' '+esc(purchaseUnitSymbolV755(kind))+'</td><td class="no-print"><button type="button" class="btn btn-secondary" data-purchase-remove="'+index+'" aria-label="Retirar medida de '+esc(line.madeira)+'">Retirar</button></td></tr>';
  }).join('');
 }).join('');
 return '<div class="table-wrap purchase-table-wrap-v1044"><table class="purchase-table-v1044"><caption>Resumo da entrada no estoque</caption><thead><tr><th scope="col">Qtd.</th><th scope="col">Esp.<small>cm</small></th><th scope="col">Larg.<small>cm</small></th><th scope="col">Comp.<small>m</small></th><th scope="col">Volume/Área</th><th scope="col" class="no-print">Ação</th></tr></thead><tbody>'+rows+'</tbody></table></div>';
}
function stockPurchaseVisibilityV728(){
 const node=purchaseElV728('stockPurchaseV728');if(!node)return;
 const stock=['estoque1','estoque2'].includes(destinoSelecionado()),supported=['m3','m3fechado','granel','m2','linear'].includes(modoMedida);node.hidden=!purchaseOwnerV728()||!stock||!supported;
 if(!node.hidden&&!stockPurchaseDraftV728){purchaseMountV728();return;}
 if(!node.hidden&&stockPurchaseDraftV728?.pending)node.open=true;
 purchaseDateDefaultV819();
 purchaseUnitLabelV755();
 purchaseVolumePreviewV818();
}
function purchaseRenderV728(){
 const draft=stockPurchaseDraftV728;if(!draft)return;const opening=draft.operation==='opening';for(const node of purchaseElV728('stockPurchaseV728').querySelectorAll('[data-purchase-only-v811]'))node.hidden=opening;for(const id of ['purchaseOpeningNoteV811','purchaseOpeningAckLabelV811']){const n=purchaseElV728(id);if(n)n.hidden=!opening;}purchaseUnitLabelV755();
 purchaseElV728('purchaseFieldsV728').hidden=!draft.enabled;
 const linesHost=purchaseElV728('purchaseLinesV728'),linesSignature=JSON.stringify(draft.lines);
 // Keep remove buttons mounted across input blur/change so their click is not lost.
 if(linesHost.dataset.linesSignatureV753!==linesSignature){
 linesHost.innerHTML=purchaseTableHtmlV1044(draft.lines);
 linesHost.dataset.linesSignatureV753=linesSignature;
 }
 try{const totals=purchasePayloadV728(draft);purchaseElV728('purchaseTotalV728').textContent=opening?'Estoque inicial · Custo conhecido: '+finMoneyV722(totals.goodsCents)+(totals.unknownCostLines?' · '+totals.unknownCostLines+' item(ns) com custo não informado':''):(draft.stock==='estoque2'?'Estoque 2':'Estoque 1')+' · Madeira: '+finMoneyV722(totals.goodsCents)+' · Gastos acrescentados: '+finMoneyV722(totals.addedCents)+' · Compra: '+finMoneyV722(totals.totalCents);}catch{purchaseElV728('purchaseTotalV728').textContent=draft.lines.length+' item(ns) na lista. Preencha fornecedor, data e gastos para conferir o total.';}
 const locked=stockPurchaseBusyV728||!!draft.pending||draft.confirmed;
 for(const node of purchaseElV728('stockPurchaseV728').querySelectorAll('input,select,[data-purchase-remove]'))node.disabled=locked;
 purchaseElV728('purchaseConfirmV728').disabled=stockPurchaseBusyV728||draft.confirmed||!draft.lines.length||window.__v456Local.durable===false;
 purchaseElV728('purchaseConfirmV728').textContent=draft.pending?'Conferir confirmação / tentar novamente':(opening?'Confirmar estoque inicial':'Confirmar descarregamento e compra');
 purchaseElV728('purchaseNewV728').disabled=stockPurchaseBusyV728||!!draft.pending;
 if(!purchaseVolumePreviewV818()&&purchaseBaseVolumeV818)purchaseBaseVolumeV818();
}
function purchaseFillV728(){purchaseDateDefaultV819();const d=stockPurchaseDraftV728;for(const [id,key] of [['purchaseSupplierV728','supplier'],['purchaseDateV728','date'],['purchaseReferenceV728','reference'],['purchaseUnitV728','unit'],['purchaseFreightV728','freight'],['purchaseOtherV728','other']])purchaseElV728(id).value=d[key]||'';for(const [id,key] of [['purchaseEnabledV728','enabled'],['purchaseFreightIncludedV728','freightIncluded'],['purchaseOtherIncludedV728','otherIncluded']])purchaseElV728(id).checked=d[key]===true;if(purchaseElV728('purchaseOperationV811'))purchaseElV728('purchaseOperationV811').value=d.operation||'purchase';if(purchaseElV728('purchaseOpeningAckV811'))purchaseElV728('purchaseOpeningAckV811').checked=d.acknowledged===true;purchasePaymentFillV757('purchasePay',d);purchaseRenderV728();}
function stockPurchaseCaptureV728(item,destination){
 if(modoMedida==='m3fechado'&&item.vendaFechadaM3===true&&(!purchaseOwnerV728()||!stockPurchaseDraftV728||!purchaseElV728('purchaseEnabledV728')?.checked)){purchaseLaunchNoticeV1045('Para estocar m³ fechado, ative Entrada no estoque e escolha compra ou estoque inicial com um administrador.');return true;}
 if(!['m3','granel','m2','linear'].includes(item.tipoMedida)||!purchaseOwnerV728()||!stockPurchaseDraftV728||!purchaseElV728('purchaseEnabledV728').checked)return false;
 const status=purchaseElV728('purchaseStatusV728');purchaseElV728('stockPurchaseV728').open=true;
 purchaseLaunchNoticeV1045('');
 try{
  if(stockPurchaseBusyV728||stockPurchaseDraftV728.pending)throw Error('Confira a confirmação pendente antes de adicionar outra entrada.');
  if(stockPurchaseDraftV728.confirmed)throw Error('Esta compra já foi confirmada. Toque em Novo descarregamento.');
  if(!['m3','granel','m2','linear'].includes(item.tipoMedida))throw Error('Selecione uma unidade de compra válida.');
  const draft=purchaseReadFieldsV728();if(draft.stock&&draft.stock!==destination)throw Error('Confirme esta lista no estoque escolhido antes de trocar de estoque.');
  const closed=modoMedida==='m3fechado'&&item.vendaFechadaM3===true;
  const unitCents=draft.operation==='opening'&&!draft.unit.trim()?null:financeCents(draft.unit.trim());
  const line={...(item.tipoBitolaV829?{tipoBitolaV829:item.tipoBitolaV829}:{}),...(item.lastroM3V825===true?{lastroM3V825:true,lastrosV826:Number(item.lastrosV826||1)}:{}),id:item.id,madeiraId:item.madeiraId,madeira:item.madeira,tipoMedida:item.tipoMedida,largura:Number(item.largura||0),espessura:Number(item.espessura||0),comprimento:Number(item.comprimento||0),quantidade:Number(item.quantidade||0),volume:purchasePhysicalQuantityV755(item),estadoMadeira:item.tipoMedida==='m3'&&$('chkMadeiraVerde')?.checked?'verde':'seca',unitCents};
  if(closed)Object.assign(line,{closedVolumeM3V1046:true,largura:0,quantidade:0,volume:Number(item.volumeFechado??item.volume),estadoMadeira:$('chkVerdeFechado')?.checked?'verde':'seca'});
  // Validate physical quantity and price now; supplier may be completed before confirmation.
  if(line.estadoMadeira==='verde')line.secagemDias=Number(closed?(purchaseElV728('closedDryingDaysV1046')?.value||'60'):($('diasSecagemVerde')?.value||0));
  if(item.tipoMedida==='linear')Object.assign(line,{produto:String(item.produto||''),codigoProduto:String(item.codigoProduto||''),...(item.linearTotalV744===true?{linearTotalV744:true}:{})});
  if(item.tipoMedida==='m2'&&item.contadoComoPacote===true)Object.assign(line,{purchasePacketsV755:1,purchasePiecesPerPacketV755:Number(item.quantidade)});
  const next={...draft,stock:destination,supplier:draft.supplier||String(item.fornecedorOrigem||''),lines:groupStockPurchaseLinesV754([...draft.lines,line])};
  purchasePayloadV728({...next,supplier:next.supplier||'Fornecedor a preencher'},false);
  purchaseStoreV728(next);purchaseFillV728();status.textContent=next.lines.length<draft.lines.length+1?'Medida agrupada na lista: peças e volume somados. O estoque ainda não foi alterado.':'Item adicionado à lista. O estoque ainda não foi alterado.';
  if(closed)prepararProximoLancamentoFechadoV387();else if(item.tipoMedida==='m3')prepararProximoLancamentoM3();else if(item.tipoMedida==='granel'){$('volumeGranelV384').value='';calcPreview();}else{if(item.tipoMedida==='linear'&&window.__smCalcKeyboardV733?.canResetAfterLaunch()!==false)$('comprimento').value='';calcPreview();if(typeof atualizarPainelPacotes==='function')atualizarPainelPacotes();}
 }catch(e){if(item.contadoComoPacote===true&&typeof contadorPacotes!=='undefined'){contadorPacotes--;salvarContador();if(typeof atualizarPainelPacotes==='function')atualizarPainelPacotes();}status.textContent=e.message;purchaseLaunchNoticeV1045('Medida não adicionada. '+e.message);}
 return true;
}
async function purchaseRequestV728(payload){
 if(!purchaseOwnerV728())throw Error('A compra é exclusiva do responsável pela empresa.');
 if(!navigator.onLine)throw Error('Conecte-se à internet para confirmar. O rascunho foi preservado.');
 const user=authV456.currentUser;if(!user)throw Error('Entre novamente.');
 const response=await fetch('/.netlify/functions/'+(payload.operation==='opening'?'company-initial-stock':'company-stock-purchase'),{method:'POST',headers:{Authorization:'Bearer '+await user.getIdToken(),'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(30000)}),result=await response.json();
 if(!response.ok){const error=Error(result.error||'Não foi possível confirmar o descarregamento.');error.status=response.status;throw error;}return result;
}
async function purchaseRefreshStockV728(receipt){
 // Re-read current documents, never reinsert the original receipt quantity after a concurrent exit.
 const col=receipt.stock==='estoque2'?COL.estoque2:COL.estoque1;
 const [snapshots,history]=await Promise.all([Promise.all(receipt.lines.map(line=>getDocFromServer(doc(db,col,line.stockId)))),Promise.all(receipt.lines.map(line=>getDocFromServer(doc(db,COL.movimentos,line.movementId))))]);
 if(temOperacoesPendentesV428(col))throw Error('A compra está salva. Aguarde a sincronização do estoque antes de atualizar a tela.');
 const ids=new Set(receipt.lines.map(line=>line.stockId)),fresh=snapshots.filter(s=>s.exists()).map(s=>({...s.data(),id:s.id}));
 if(receipt.stock==='estoque2')estoque2Lancamentos=estoque2Lancamentos.filter(i=>!ids.has(i.id)).concat(fresh);else estoque1Lancamentos=estoque1Lancamentos.filter(i=>!ids.has(i.id)).concat(fresh);
 const movementIds=new Set(receipt.lines.map(line=>line.movementId));movimentos=movimentos.filter(i=>!movementIds.has(i.id)).concat(history.filter(s=>s.exists()).map(s=>({...s.data(),id:s.id})));
 lancamentos=lancamentos.filter(i=>!ids.has(i.id)).concat(fresh);save();renderEstoque();renderLancamentos();renderPlanilhasM3Especies();
}
async function purchaseConfirmV728(){
 if(stockPurchaseBusyV728||!purchaseOwnerV728()||stockPurchaseDraftV728.confirmed)return;
 const status=purchaseElV728('purchaseStatusV728');let payload;
 if(window.__v456Local.durable===false){status.textContent='Este navegador não está preservando o rascunho após fechar a página. Permita o armazenamento do site ou use uma janela normal antes de confirmar a compra.';return;}
 try{
  if(!navigator.onLine)throw Error('Conecte-se à internet para confirmar. O rascunho foi preservado.');
  if(!stockPurchaseDraftV728.pending){const next=purchaseReadFieldsV728();payload=purchaseRawPayloadV728(next);if(next.operation==='opening')normalizeInitialStockV811(payload);if(next.operation!=='opening'&&purchaseElV728('purchasePayModeV757'))payload.payment=purchasePaymentInputV757(next,purchasePayloadV728(next,false).totalCents,next.date,true);purchaseStoreV728({...next,pending:payload});}else payload=stockPurchaseDraftV728.pending;
 }catch(e){status.textContent=e.message;return;}
 stockPurchaseBusyV728=true;purchaseRenderV728();status.textContent=payload.operation==='opening'?'Confirmando estoque inicial…':'Confirmando estoque e compra…';let submitted=false;
 try{
  await sincronizarOfflineOps();await waitForPendingWrites(db);
  if(temOperacoesPendentesV428(COL.estoque1)||temOperacoesPendentesV428(COL.estoque2)||temOperacoesPendentesV428(COL.movimentos))throw Error('Há registros aguardando sincronização. Preserve o rascunho e tente novamente depois.');
  submitted=true;const result=await purchaseRequestV728(payload);purchaseStoreV728({...stockPurchaseDraftV728,pending:null,confirmed:true});
  financeLoadedRangeV722=null;
  status.textContent=payload.operation==='opening'?'Estoque inicial confirmado, sem compra, conta a pagar ou saída de caixa.':'Descarregamento confirmado: compra de '+finMoneyV722(result.receipt.totalCents)+' vinculada ao estoque e ao financeiro.';
  try{await purchaseRefreshStockV728(result.receipt);}catch(e){status.textContent+=' '+e.message+' A entrada já foi salva; não lance novamente.';}
 }catch(e){
  if(!submitted||[400,403,413].includes(e.status))try{purchaseStoreV728({...stockPurchaseDraftV728,pending:null});}catch{}
  status.textContent=e.message+(stockPurchaseDraftV728.pending?' Use Conferir confirmação / tentar novamente. A identificação foi preservada para não duplicar.':' O rascunho foi preservado.');
 }finally{stockPurchaseBusyV728=false;purchaseRenderV728();}
}
function purchaseMountV728(){
 const node=purchaseElV728('stockPurchaseV728');if(!node||!purchaseOwnerV728()||stockPurchaseDraftV728)return;
 try{const saved=JSON.parse(window.__v456Local.getItem(purchaseStorageV728())||'null');stockPurchaseDraftV728=saved&&typeof saved==='object'&&Array.isArray(saved.lines)&&saved.id?saved:purchaseFreshV728();}catch{stockPurchaseDraftV728=purchaseFreshV728();}
 if(!stockPurchaseDraftV728.pending&&!stockPurchaseDraftV728.confirmed){
  try{const lines=groupStockPurchaseLinesV754(stockPurchaseDraftV728.lines);if(JSON.stringify(lines)!==JSON.stringify(stockPurchaseDraftV728.lines))purchaseStoreV728({...stockPurchaseDraftV728,lines});}catch(e){purchaseElV728('purchaseStatusV728').textContent=e.message;}
 }
 purchaseFillV728();stockPurchaseVisibilityV728();
 for(const input of node.querySelectorAll('input,select'))input.addEventListener('change',()=>{if(input.id==='purchaseDateV728'&&!stockPurchaseBusyV728&&!stockPurchaseDraftV728.pending&&!stockPurchaseDraftV728.confirmed)stockPurchaseDraftV728.dateManualV819=true;purchasePaymentVisibilityV757('purchasePay');purchaseInputV728();});
 purchaseElV728('purchaseLinesV728').addEventListener('click',event=>{const button=event.target.closest('[data-purchase-remove]');if(!button||stockPurchaseBusyV728||stockPurchaseDraftV728.pending||stockPurchaseDraftV728.confirmed)return;try{purchaseStoreV728({...purchaseReadFieldsV728(),lines:stockPurchaseDraftV728.lines.filter((_,n)=>n!==Number(button.dataset.purchaseRemove))});purchaseRenderV728();purchaseElV728('purchaseStatusV728').textContent='Item retirado da lista. O estoque não foi alterado.';}catch(e){purchaseElV728('purchaseStatusV728').textContent=e.message;}});
 purchaseElV728('purchaseConfirmV728').onclick=purchaseConfirmV728;
 purchaseElV728('purchaseNewV728').onclick=()=>{if(stockPurchaseBusyV728||stockPurchaseDraftV728.pending)return;if(stockPurchaseDraftV728.lines.length&&!stockPurchaseDraftV728.confirmed&&!confirm('Descartar a lista ainda não confirmada?'))return;try{purchaseStoreV728(purchaseFreshV728());purchaseFillV728();purchaseLaunchNoticeV1045('');purchaseElV728('purchaseStatusV728').textContent='Novo descarregamento. Nenhum item adicionado ainda.';}catch(e){purchaseElV728('purchaseStatusV728').textContent=e.message;}};
 document.addEventListener('change',stockPurchaseVisibilityV728);
 if(stockPurchaseDraftV728.pending)purchaseElV728('purchaseStatusV728').textContent='Há uma confirmação pendente. Use Conferir confirmação / tentar novamente; não lance a compra outra vez.';
}
setTimeout(purchaseMountV728,0);

// V818: purchase/initial-inventory drafts are separate from normal calculator launches.
function purchaseVolumePreviewV818(){
 const draft=stockPurchaseDraftV728,output=purchaseElV728('sumVolumeTopo');
 if(!output||!draft?.enabled||!purchaseOwnerV728()||!purchaseElV728('purchaseEnabledV728')?.checked||!['estoque1','estoque2'].includes(destinoSelecionado())||draft.stock&&draft.stock!==destinoSelecionado()||!['m3','m3fechado','m2','linear','granel'].includes(modoMedida))return false;
 let units=0n;for(const line of draft.lines||[]){if(line.tipoMedida!==(modoMedida==='m3fechado'?'m3':modoMedida)||modoMedida==='m3fechado'&&!line.closedVolumeM3V1046||modoMedida==='m3'&&line.closedVolumeM3V1046)continue;const value=Number(line.volume),part=Math.round(value*1e9);if(!Number.isFinite(value)||value<0||!Number.isSafeInteger(part))return false;units+=BigInt(part);}
 const total=Number(units)/1e9,text=modoMedida==='m2'?num2(total)+' m²':modoMedida==='linear'?num2(total)+' m':num4(total)+' m³';if(output.textContent!==text)output.textContent=text;return true;
}
const purchaseBaseVolumeV818=typeof atualizarVolumeAntesLancamento==='function'?atualizarVolumeAntesLancamento:null;
if(purchaseBaseVolumeV818)atualizarVolumeAntesLancamento=function(){if(!purchaseVolumePreviewV818())purchaseBaseVolumeV818();};
