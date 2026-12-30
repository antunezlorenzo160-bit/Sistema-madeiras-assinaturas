// PRICING_PREVIEW_V710 — company settings; active load follows enabled rules, closed documents stay fixed.
let pricePolicyV710=(()=>{try{return normalizePricePolicy(JSON.parse(window.__v456Local.getItem('price_policy_v710')||'{}'));}catch{return normalizePricePolicy();}})();
let pricePolicyUnavailableV1031=false;
function pricePolicyAllowedV1031(write=false){
 const member=parent.__smEmployeeMember?.(),access=parent.__smAccessState?.();
 if(access&&!(write?access.write:access.read))return false;
 if(write)return member?.papel==='admin';
 return member?.papel==='admin'||['calculator','budgets','orders','catalog','stock','loads'].some(area=>parent.__smEmployeeCan?.(area,false));
}
function attachPriceV710(item,others=[]){
 const existing=others.find(x=>x.autoPriceV1)?.autoPriceV1;
 if(parent.__smEmployeeMember&&!pricePolicyAllowedV1031())pricePolicyUnavailableV1031=true;
 if(pricePolicyUnavailableV1031&&!existing?.policy)throw Error('Limites de preço indisponíveis. Conecte-se com uma conta autorizada e atualize antes de lançar.');
 if(!(existing?.policy||pricePolicyV710).enabled||!(item.tipoMedida==='unidade'&&item.unitPricePairV969)&&others.some(x=>!x.autoPriceV1))return item;
 const wood=madeiras.find(x=>String(x.id)===String(item.madeiraId));
 const normalized=wood?{...wood,bitolas:normalizarBitolasCadastroV347(wood.bitolas||[])}:{};
 const pair=catalogPricePair(item,normalized);
 return {...item,autoPriceV1:{...pair,policy:existing?.policy||JSON.parse(JSON.stringify(pricePolicyV710))}};
}
function samePricedRowV782(previous,next){
 if(previous===next)return true;
 const keys=Object.keys(next);if(keys.length!==Object.keys(previous).length)return false;
 return keys.every(key=>Object.is(previous[key],next[key])||(key==='autoPriceV1'&&JSON.stringify(previous[key])===JSON.stringify(next[key])));
}
function queuePricedRowsV710(operations){
 if(!operations.length)return;
 if(operations.length===1||lotePacotesEmCurso||!window.__smMergeLoadDeductionQueue){
  for(const {nome,id,obj} of operations)enfileirarOffline(nome,id,obj,'set');
  return;
 }
 const queue=window.__smMergeLoadDeductionQueue(offlineOps(),operations,Date.now(),()=>crypto.randomUUID());
 salvarOfflineOps(queue);
}
function updatePricedRowsV710(items,collectionName,budget=false,previous=items,sharedOperations=null){
 if(parent.__smAccessState?.()?.write===false)return previous;
 const operations=sharedOperations||[];
 const priced=applyDocumentPrices(items).map(i=>i.autoPriceV1&&!i.autoPriceV1.locked?(budget?aplicarCobrancaOrcamento(i):(i.tipoMedida==='unidade'?unitRepriceV912(i):i.tipoMedida==='linear'?cobrarServicosLinear(i):i.servicePricingV727===true?priceLoadServices(i):{...i,valor:Number(i.volume||0)*Number(i.preco||0)})):i);
 let summaryIndex=null,changed=false;
 for(let n=0;n<items.length;n++){
  const old=previous[n],next=priced[n];
  if(samePricedRowV782(old,next)){priced[n]=old;continue;}
  changed=true;
  const send=old.preco!==next.preco||old.valor!==next.valor||old.priceTierV1!==next.priceTierV1||old.priceWarningV1!==next.priceWarningV1||JSON.stringify(old.autoPriceV1)!==JSON.stringify(next.autoPriceV1);
  if(!send)continue;
  operations.push({nome:collectionName,id:next.id,obj:next,modo:'set'});
  if(!summaryIndex){summaryIndex=new Map();for(let index=0;index<lancamentos.length;index++)if(!summaryIndex.has(lancamentos[index].id))summaryIndex.set(lancamentos[index].id,index);}
  const index=summaryIndex.get(next.id);if(index!==undefined)lancamentos[index]={...lancamentos[index],...next};
 }
 if(!sharedOperations)queuePricedRowsV710(operations);
 return changed?priced:previous;
}
function repriceBudgetV710(checkpoint=false){
 if(parent.__smAccessState?.()?.write===false)return;
 if(lotePacotesEmCurso&&!checkpoint)return;
 if(!orcamento.some(i=>i.autoPriceV1&&!i.autoPriceV1.locked))return;
 const next=updatePricedRowsV710(orcamento,COL.orcamento,true);if(next===orcamento)return;
 orcamento=next;window.__v456Local.setItem(STORAGE.orcamento,JSON.stringify(orcamento));
}
function repriceLoadsV710(checkpoint=false){
 if(parent.__smAccessState?.()?.write===false)return;
 if(lotePacotesEmCurso&&!checkpoint)return;
 if(parent.__smEmployeeMember?.()?.papel!=='admin')return;
 if(typeof carregamentos==='undefined')return;
 adoptCurrentLoadPricingV730();
 const groups=new Map(),changed=new Map(),operations=[];
 for(const row of carregamentos){const key=String(row.grupoCargaId||'');if(!groups.has(key))groups.set(key,[]);groups.get(key).push(row);}
 for(const items of groups.values()){
  if(items.some(row=>row.cargaStatus!=='montagem'||row.cargaBaixadaEm||!row.autoPriceV1)||!items.some(row=>!row.autoPriceV1.locked))continue;
  const next=updatePricedRowsV710(items,COL.cargas,false,items,operations);if(next===items)continue;
  for(let index=0;index<items.length;index++)if(next[index]!==items[index])changed.set(next[index].id,next[index]);
 }
 if(!changed.size)return;
 queuePricedRowsV710(operations);
 carregamentos=carregamentos.map(row=>changed.get(row.id)||row);
 window.__v456Local.setItem('carregamentos_lancamentos_v1',JSON.stringify(carregamentos));window.__v456Local.setItem(STORAGE.lancamentos,JSON.stringify(lancamentos));
}
async function pricePolicyRequestV710(input,trace={}){
 trace.stage='autenticação';
 const user=authV456.currentUser,company=parent.__smEmployeeMember?.()?.empresaId;if(!user)throw Error('Entre com sua conta.');
 if(!pricePolicyAllowedV1031(!!input))throw Object.assign(Error('Consulta ou alteração dos limites não permitida.'),{status:403});
 const token=await user.getIdToken();trace.stage='consulta';
 const response=await fetch('/.netlify/functions/company-price-policy',{method:input?'POST':'GET',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},...(input?{body:JSON.stringify(input)}:{}),signal:AbortSignal.timeout(8000)});
 trace.httpStatus=response.status;const requestId=response.headers?.get?.('x-nf-request-id');if(typeof requestId==='string'&&/^[a-zA-Z0-9_:-]{1,150}$/.test(requestId))trace.requestId=requestId;trace.stage='resposta';
 const data=await response.json();if(!pricePolicyAllowedV1031(!!input)||authV456.currentUser!==user||parent.__smEmployeeMember?.()?.empresaId!==company||data.empresaId&&data.empresaId!==company)throw Object.assign(Error('A conta ou empresa mudou. Atualize a página.'),{status:403});
 if(!response.ok)throw Object.assign(Error(data.error||'Não foi possível consultar os preços.'),{status:response.status});
 if(!data.policy||typeof data.policy.enabled!=='boolean'||!data.policy.limits||typeof data.policy.limits!=='object'||!Number.isSafeInteger(data.policy.revision)||data.policy.revision<0)throw Error('Resposta dos limites inválida. Os preços salvos foram preservados.');return data.policy;
}
function mountPricePolicyV710(){
 if(document.getElementById('pricePolicyV710'))return;
 const host=document.getElementById('cadastro');if(!host)return;
 if(!pricePolicyAllowedV1031()){pricePolicyUnavailableV1031=true;return;}
 try{const cached=window.__v456Local.getItem('price_policy_v710');if(!cached)throw Error();normalizePricePolicy(JSON.parse(cached));pricePolicyUnavailableV1031=false;}catch{pricePolicyUnavailableV1031=true;}
 const card=document.createElement('article');card.id='pricePolicyV710';card.className='card';
 card.innerHTML='<h3>Preços automáticos por documento</h3><p>Some todas as espécies do orçamento ou carregamento. Até o limite: varejo. Acima: atacado. Cada modalidade tem seu próprio limite. Em Unidade, o atacado começa ao atingir a quantidade mínima; m³ de madeira e granel somam juntos.</p><p>Usa o volume físico, sem acréscimo de CMDP. A carga atual em montagem também recebe a regra ao ativar. Documentos fechados mantêm os preços salvos. Madeira verde mantém seu preço próprio.</p><form id="pricePolicyFormV710"><label><input id="pricePolicyEnabledV710" type="checkbox"> Ativar preços automáticos</label><div class="grid"><label>Varejo até (m³)<input id="priceLimitM3V710" type="number" min="0" step="0.0001"></label><label>Varejo até (m²)<input id="priceLimitM2V710" type="number" min="0" step="0.01"></label><label>Varejo até (metros lineares)<input id="priceLimitLinearV710" type="number" min="0" step="0.01"></label><label>Atacado a partir de (unidades)<input id="priceLimitUnitV969" type="number" min="1" step="1"></label></div><p>Campo vazio mantém varejo nessa unidade. Se faltar preço de atacado, mantém varejo e mostra um aviso no documento. A carga atual em montagem acompanha os limites ativados. Documentos fechados e orçamentos salvos mantêm seus preços.</p><button class="btn btn-primary" type="submit">Salvar limites da empresa</button><button class="btn btn-secondary" type="button" id="pricePolicyReloadV710">Atualizar limites</button></form><p id="pricePolicyStatusV710" role="status"></p>';
 host.appendChild(card);
 const status=card.querySelector('[role=status]');const form=card.querySelector('form');
 const fill=()=>{document.getElementById('pricePolicyEnabledV710').checked=pricePolicyV710.enabled;for(const [u,id] of [['m3','priceLimitM3V710'],['m2','priceLimitM2V710'],['linear','priceLimitLinearV710'],['unidade','priceLimitUnitV969']])document.getElementById(id).value=pricePolicyV710.limits[u]??'';};fill();
 const set=(p,trace={})=>{trace.stage='normalização';pricePolicyV710=normalizePricePolicy(p);pricePolicyUnavailableV1031=false;trace.stage='armazenamento local';window.__v456Local.setItem('price_policy_v710',JSON.stringify(pricePolicyV710));trace.stage='campos da tela';fill();trace.stage='cálculos da carga';repriceLoadsV710();trace.stage='prévia do cálculo';calcPreview();};
 let consultationBusyV1050=false;
 const clearDetails=()=>card.querySelector('[data-price-diagnostic-v1050]')?.remove();
 const diagnostic=(trace,error)=>{clearDetails();const detail=document.createElement('details'),summary=document.createElement('summary'),pre=document.createElement('pre'),copy=document.createElement('button');detail.dataset.priceDiagnosticV1050='';summary.textContent='Detalhes da consulta';pre.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere';const code=typeof error?.code==='string'||typeof error?.code==='number'?String(error.code).slice(0,80):String(error?.name||'Erro').slice(0,80);pre.textContent='Etapa: '+trace.stage+'\nHTTP: '+(trace.httpStatus??'sem resposta recebida pelo navegador')+'\nCódigo: '+code+(trace.requestId?'\nRequisição: '+trace.requestId:'');copy.type='button';copy.className='btn btn-secondary';copy.textContent='Copiar diagnóstico';copy.onclick=async()=>{try{await navigator.clipboard.writeText(pre.textContent);copy.textContent='Diagnóstico copiado';}catch{copy.textContent='Selecione e copie os detalhes acima';}};detail.append(summary,pre,copy);card.append(detail);};
 const reload=async()=>{
  if(consultationBusyV1050)return;
  consultationBusyV1050=true;const button=document.getElementById('pricePolicyReloadV710');button.disabled=true;const trace={stage:'consulta',httpStatus:null};let received=false;
  clearDetails();status.textContent='Consultando os limites de preço…';
  try{const policy=await pricePolicyRequestV710(undefined,trace);received=true;set(policy,trace);status.textContent='Limites de preço consultados.';}
  catch(error){
   if(error.status===401||error.status===403)pricePolicyUnavailableV1031=true;
   status.textContent=received?'Limites recebidos, mas não foi possível atualizar esta tela. Recarregue a página antes de continuar.':pricePolicyUnavailableV1031?'Limites indisponíveis. Atualize com uma conta autorizada antes de lançar.':error?.name==='TimeoutError'||error?.code===23?'A consulta demorou além do tempo de espera. Limites salvos neste aparelho preservados. Tente novamente.':'Não foi possível consultar os limites. Dados salvos neste aparelho preservados. Tente novamente.';
   diagnostic(trace,error);
  }finally{consultationBusyV1050=false;button.disabled=false;}
 };

 const admin=pricePolicyAllowedV1031(true);form.hidden=!admin;
 if(!admin){status.textContent='Somente o responsável pela empresa pode configurar os limites.';}
 form.onsubmit=async e=>{e.preventDefault();const button=form.querySelector('button');button.disabled=true;try{
  const limits={};for(const [u,id] of [['m3','priceLimitM3V710'],['m2','priceLimitM2V710'],['linear','priceLimitLinearV710'],['unidade','priceLimitUnitV969']])limits[u]=document.getElementById(id).value;
  const policy=normalizePricePolicy({enabled:document.getElementById('pricePolicyEnabledV710').checked,limits,revision:pricePolicyV710.revision});
  set(await pricePolicyRequestV710(policy));status.textContent='Limites salvos. Quando ativados, valem para a carga atual em montagem e para os novos documentos.';
 }catch(error){status.textContent=error.message;}finally{button.disabled=false;}};
 document.getElementById('pricePolicyReloadV710').onclick=reload;reload();
}
function priceDocumentNoticeV710(items,host){
 if(!host)return;let box=host.querySelector(':scope > .price-notice-v710');
 const warnings=[...new Set(items.map(i=>i.priceWarningV1).filter(Boolean))];
 const tiers=[...new Set(items.filter(i=>i.autoPriceV1).map(i=>i.priceTierV1||'varejo'))];
 if(!tiers.length){box?.remove();return;}if(!box){box=document.createElement('p');box.className='price-notice-v710 note';host.prepend(box);}
 box.textContent='Preços do documento: '+tiers.join(' / ')+(warnings.length?' — '+warnings.join(' '):'')+'.';
}
setTimeout(mountPricePolicyV710,0);
function pricePolicySameV729(a,b){return (a?.enabled===true)===(b?.enabled===true)&&['m3','m2','linear'].every(u=>(a?.limits?.[u]??null)===(b?.limits?.[u]??null));}
function adoptCurrentLoadPricingV730(){
 if(parent.__smAccessState?.()?.write===false||pricePolicyUnavailableV1031)return;
 if(!pricePolicyV710.enabled||parent.__smEmployeeMember?.()?.papel!=='admin'||typeof sessaoCargaAtual==='undefined'||typeof destinoSelecionado!=='function'||destinoSelecionado()!=='carga')return;
 const items=carregamentos.filter(i=>String(i.grupoCargaId||'')===String(sessaoCargaAtual));
 if(!items.length||items.some(i=>i.cargaStatus!=='montagem'||i.cargaBaixadaEm||i.cargaFechadaEm))return;
 if(items.every(i=>i.autoPriceV1&&pricePolicySameV729(i.autoPriceV1.policy,pricePolicyV710)))return;
 // Wait for the catalog rather than snapshotting a missing wholesale price during startup.
 if(items.some(i=>!i.autoPriceV1?.locked&&!madeiras.some(m=>String(m.id)===String(i.madeiraId))))return;
 const prepared=items.map(i=>i.autoPriceV1?.locked?{...i,autoPriceV1:{...i.autoPriceV1,policy:JSON.parse(JSON.stringify(pricePolicyV710))}}:attachPriceV710(i,[]));
 const changed=updatePricedRowsV710(prepared,COL.cargas,false,items),byId=new Map(changed.map(i=>[i.id,i]));
 carregamentos=carregamentos.map(i=>byId.get(i.id)||i);lancamentos=lancamentos.map(i=>byId.get(i.id)||i);
 window.__v456Local.setItem('carregamentos_lancamentos_v1',JSON.stringify(carregamentos));window.__v456Local.setItem(STORAGE.lancamentos,JSON.stringify(lancamentos));
 if(typeof sincronizarOfflineOps==='function')sincronizarOfflineOps().catch(()=>{});
}
function previewDocumentValueV710(){
 // The base input remains the catalog price; only the visible rate is overlaid.
 if((modoMedida==='m3'||modoMedida==='m3fechado')&&$('precoBitolaAoLado')){const base=Number($('precoM3')?.value||0),span=$('precoBitolaAoLado');span.textContent=base>0?moeda(base)+'/m³':'sem preço';span.title='';span.classList.toggle('sem-preco',!(base>0));}
 document.getElementById('pricePreviewV710')?.remove();
 const destination=destinoSelecionado();if(!['orcamento','carga'].includes(destination))return;
 // Preview only. Launch, policy changes and load rendering update saved prices.
 const wood=madeiras.find(m=>String(m.id)===String($('calcMadeira')?.value||''));if(!wood)return;
 const kind=modoMedida==='m3fechado'?'m3':modoMedida;
 const width=Number($('largura')?.value||0),thickness=Number($('espessura')?.value||0),length=Number($('comprimento')?.value||0),quantity=kind==='linear'&&String($('quantidade')?.value??'').trim()===''?1:Number($('quantidade')?.value||0);
 const v=kind==='m2'?width/100*length*quantity*(quantidadePacotesPrevia()||1):kind==='linear'?length*quantity:kind==='granel'?Number($('volumeGranelV384')?.value||0):modoMedida==='m3fechado'?Number($('volumeFechadoV387')?.value||0):width/100*thickness/100*length*quantity;
 const others=destination==='orcamento'?orcamento:carregamentos.filter(i=>i.grupoCargaId===sessaoCargaAtual&&i.cargaStatus==='montagem');
 const candidate={id:'price-preview-only',madeiraId:wood.id,tipoMedida:kind,largura:width,espessura:thickness,comprimento:length,quantidade:quantity,volume:v>0?v:0,volumeReal:v>0?v:0,preco:Number($('precoM3')?.value||0),produto:kind==='linear'?regraLinearSelecionadaV381()?.tipo||'':wood.produto||'',tipoBitolaV829:$('calcTipoM3V829')?.value||'',estadoMadeira:modoMedida==='m3fechado'&&$('chkVerdeFechado')?.checked?'verde':'seca'};
 if(kind==='linear'&&String($('quantidade')?.value??'').trim()===''){candidate.comprimento=0;candidate.quantidade=0;candidate.linearTotalV744=true;}
 if(kind==='linear'&&linearWidthEnabledV921(regraLinearSelecionadaV381())){try{linearReferencePairV919(regraLinearSelecionadaV381(),width);}catch{return;}}
 if(pricePolicyUnavailableV1031&&!others.some(i=>i.autoPriceV1?.policy))return;
 const attached=attachPriceV710(candidate,others);if(!attached.autoPriceV1)return;
 const price=applyDocumentPrices([...others,attached],{lastOnly:true})[0];
 if(kind==='m3'){
  const span=$('precoBitolaAoLado');if(span){span.textContent=price.preco>0?moeda(price.preco)+'/m³':'sem preço';span.title=price.priceWarningV1|| (price.autoPriceV1.locked?'Preço próprio da madeira verde':price.priceTierV1==='atacado'?'Preço de atacado':'Preço de varejo');span.classList.toggle('sem-preco',!(price.preco>0));}
 }else if(kind==='linear'&&$('precoTipoLinear'))$('precoTipoLinear').textContent=moeda(price.preco)+'/m';
 else if(kind==='granel'&&$('precoGranelV384'))$('precoGranelV384').textContent=moeda(price.preco)+'/m³';
 let total=v>0?v*price.preco:0;
 if(v>0&&kind==='linear')total=cobrarServicosLinear({...candidate,preco:price.preco,...selecionarServicosLinear()}).valor;
 if(kind==='m3'&&modoMedida!=='m3fechado')total*=1+(($('chkEndireitamento')?.checked?Number(servicosM3.endireitamento||0):0)+($('chkAplainamento')?.checked?Number(servicosM3.aplainamento||0):0))/100;
 $('previewValor').textContent=moeda(total);
}

