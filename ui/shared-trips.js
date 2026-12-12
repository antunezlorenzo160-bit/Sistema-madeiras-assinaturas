const tripStateV741={view:'create',editorVisible:false,id:null,revision:0,company:null,trip:null,candidates:[],trips:[],report:null,busy:false,canWrite:false,loaded:false,dirty:false};
const tripElV741=id=>document.getElementById(id);
function tripDateV741(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function tripScopeV741(){if(!finOwnerV722())throw Error('As viagens financeiras são exclusivas do responsável pela empresa.');if(tripStateV741.company&&tripStateV741.company!==empresaV456)throw Error('A empresa mudou. Reabra o sistema antes de continuar.');}
function tripMessageV741(text){tripElV741('tripStatusV741').textContent=text;}
// Navigation only: switching views never resets a draft or writes a trip.
function tripViewV937(){
 const s=tripStateV741;tripElV741('tripConsultV937').hidden=s.view!=='saved';tripElV741('tripFormV741').hidden=!s.editorVisible;tripElV741('tripReportV741').hidden=!s.editorVisible;
 tripElV741('tripPrintV741').hidden=!s.editorVisible||!s.report||s.trip?.status==='cancelled'||s.report.trip.status!=='active'||s.report.needsReview===true;
 for(const button of document.querySelectorAll?.('[data-trip-view]')||[]){const selected=button.dataset.tripView===s.view;button.classList.toggle('btn-primary',selected);button.classList.toggle('btn-secondary',!selected);button.setAttribute('aria-pressed',String(selected));button.disabled=s.busy;}
}
function tripFieldsV741(){const s=tripStateV741;for(const field of tripElV741('tripFormV741').querySelectorAll('input,button'))field.disabled=s.busy||(!s.canWrite&&field.id!=='tripNewV741');tripElV741('tripListV741').disabled=s.busy;tripElV741('tripCancelV741').hidden=!s.trip||s.trip.status==='cancelled';if(s.trip?.status==='cancelled')for(const field of tripElV741('tripFormV741').querySelectorAll('input,button'))if(field.id!=='tripNewV741')field.disabled=true;for(const checkbox of tripElV741('tripCandidatesV741').querySelectorAll('input[data-trip-load]'))if(checkbox.dataset.tripOwner&&checkbox.dataset.tripOwner!==s.id)checkbox.disabled=true;tripViewV937();}
function tripSelectedV741(){return [...tripElV741('tripCandidatesV741').querySelectorAll('input[data-trip-load]:checked')].map(el=>el.dataset.tripLoad);}
function tripCandidatesV741(selected=[]){
 const s=tripStateV741;tripElV741('tripCandidatesV741').innerHTML=s.candidates.map(c=>'<label class="trip-check-v741"><input type="checkbox" data-trip-load="'+esc(c.loadId)+'" data-trip-owner="'+esc(c.tripId||'')+'"'+(selected.includes(c.loadId)?' checked':'')+'><span><strong>'+esc(c.customer)+'</strong> · '+Number(c.physicalM3).toLocaleString('pt-BR',{maximumFractionDigits:4})+' m³<br><small>'+(c.tripId&&c.tripId!==s.id?'Já pertence a outra viagem.':c.exclusiveCents>0?'Gastos exclusivos já registrados: '+finMoneyV722(c.exclusiveCents):'Sem gastos exclusivos registrados.')+'</small></span></label>').join('')||'<p class="note">Nenhuma carga fechada em m³ encontrada. Ajuste as datas da consulta.</p>';tripFieldsV741();tripPreviewV741();
}
function tripPayloadV741(status='active'){
 tripScopeV741();const costs={};for(const key of Object.keys(TRIP_COSTS))costs[key]=financeCents(tripElV741('tripCost_'+key+'V741').value.trim()||'0');
 return normalizeSharedTrip({companyId:empresaV456,id:tripStateV741.id,revision:tripStateV741.revision,date:tripElV741('tripDateV741').value,destination:tripElV741('tripDestinationV741').value,truck:tripElV741('tripTruckV741').value,driver:tripElV741('tripDriverV741').value,loadIds:tripSelectedV741(),costs,status,acknowledgeExistingExpenses:tripElV741('tripAckV741').checked});
}
function tripPreviewV741(){try{const input=tripPayloadV741(),loads=input.loadIds.map(id=>tripStateV741.candidates.find(c=>c.loadId===id)),parts=allocateTripCosts(input.totalCents,loads);tripElV741('tripPreviewV741').textContent='Prévia do rateio: '+parts.map(p=>p.customer+': '+finMoneyV722(p.amountCents)).join(' · ')+'. Total: '+finMoneyV722(input.totalCents)+'. O servidor confere os volumes ao salvar.';}catch(e){tripElV741('tripPreviewV741').textContent=e.message;}}
function tripFillV741(trip=null){
 const s=tripStateV741;s.id=trip?.id||crypto.randomUUID();s.revision=trip?.revision||0;s.trip=trip;s.report=null;s.dirty=false;
 tripElV741('tripTitleV741').textContent=trip?'Viagem — '+trip.destination:'Nova viagem compartilhada';tripElV741('tripDateV741').value=trip?.date||tripDateV741();for(const key of ['destination','truck','driver'])tripElV741('trip'+key[0].toUpperCase()+key.slice(1)+'V741').value=trip?.[key]||'';
 for(const key of Object.keys(TRIP_COSTS))tripElV741('tripCost_'+key+'V741').value=((trip?.costs[key]||0)/100).toFixed(2).replace('.',',');tripElV741('tripAckV741').checked=trip?.acknowledgeExistingExpenses===true;
 tripElV741('tripReportV741').innerHTML='';tripElV741('tripPrintV741').hidden=true;tripCandidatesV741(trip?.loadIds||[]);
}
async function tripListV741(){
 const s=tripStateV741;if(s.busy)return;if(s.view==='saved'){s.editorVisible=false;tripViewV937();}let selected=tripSelectedV741();
 try{tripScopeV741();s.busy=true;tripFieldsV741();tripMessageV741('Consultando cargas e viagens…');
  const result=await financeRequestV722(null,{from:tripElV741('tripFromV741').value,to:tripElV741('tripToV741').value},'company-shared-trips');s.company=result.empresaId;s.canWrite=result.canWrite===true;s.loaded=true;s.trips=result.trips;
  const oldMembers=s.candidates.filter(c=>s.trip?.loadIds.includes(c.loadId));s.candidates=[...new Map([...oldMembers,...result.candidates].map(c=>[c.loadId,c])).values()];
  tripElV741('tripSavedV741').innerHTML='<h4>Viagens salvas</h4>'+result.trips.map(t=>'<button type="button" class="btn btn-secondary" data-trip-open="'+esc(t.id)+'">'+esc(t.date+' · '+t.destination)+(t.status==='cancelled'?' · Cancelada':'')+'</button>').join('');tripCandidatesV741(selected);tripMessageV741('Consulta concluída. Gastos por cliente são mantidos separados dos gastos comuns.');
 }catch(e){tripMessageV741(e.message+' Os campos preenchidos foram preservados.');}finally{s.busy=false;tripFieldsV741();}
}
let tripPrintJobV936=null;
async function tripPrintDocumentV936(){
 if(tripPrintJobV936?.preparing)return;
 const report=tripStateV741.report;if(!report||report.needsReview||report.trip.status!=='active')return;
 try{tripScopeV741();}catch(error){tripMessageV741(error.message);return;}
 tripPrintJobV936?.cleanup();
 const company=empresaV456,frame=document.createElement('iframe'),job={frame,preparing:true,cleanup:null};
 frame.id='tripPrintFrameV936';frame.title='Impressão do romaneio da viagem';frame.setAttribute('aria-hidden','true');frame.tabIndex=-1;frame.style.cssText='position:fixed;left:-10000px;top:0;width:210mm;height:297mm;border:0;pointer-events:none';
 job.cleanup=()=>{frame.remove();if(tripPrintJobV936===job)tripPrintJobV936=null;};tripPrintJobV936=job;
 try{
  tripMessageV741('Preparando o romaneio para impressão…');
  document.body.appendChild(frame);const target=frame.contentWindow,doc=target.document;
  doc.open();doc.write(sharedTripDocument(report,{companyHtml:documentoEmpresaHtmlV421('romaneio')}));doc.close();
  await Promise.all([...doc.images].map(img=>img.complete?Promise.resolve():new Promise(resolve=>{img.addEventListener('load',resolve,{once:true});img.addEventListener('error',resolve,{once:true});})));
  await doc.fonts?.ready;
  tripScopeV741();if(company!==empresaV456||tripStateV741.report!==report)throw Error('A viagem mudou. Confira o relatório antes de gerar o PDF novamente.');
  target.addEventListener('afterprint',job.cleanup,{once:true});
  tripMessageV741('Romaneio pronto para imprimir ou salvar como PDF.');target.focus();target.print();job.preparing=false;
 }catch(error){job.cleanup();tripMessageV741('Não foi possível abrir a impressão: '+error.message);}
}
function tripReportV741(report){
 const s=tripStateV741;s.report=report;const money=n=>n===null?'Pendente':finMoneyV722(n),line=(label,value)=>'<div class="fin-sale-line-v735"><span>'+label+'</span><strong>'+money(value)+'</strong></div>';
 const volume=report.loads.reduce((total,load)=>total+Number(load.physicalM3||0),0);
 const summary='<section class="fin-sale-closing-v735" aria-label="Total da viagem compartilhada"><h4>Total da viagem compartilhada</h4><p class="note">'+report.loads.length+' carregamentos · Volume total: '+volume.toLocaleString('pt-BR',{minimumFractionDigits:4,maximumFractionDigits:4})+' m³</p>'+line('Vendas da viagem',report.total.revenueCents)+line('− Madeira',report.total.costCents)+line('− Gastos exclusivos',report.total.exclusiveCents)+line('− Gastos compartilhados (uma vez)',report.total.sharedCents)+line('= Resultado total',report.total.resultCents)+'</section>';
 tripElV741('tripReportV741').innerHTML='<h4>Resultado da viagem</h4><p class="note">Visão completa dos pedidos vinculados e seus gastos, independentemente da data das despesas. No Financeiro, os valores continuam respeitando o período consultado. Despesas gerais da empresa ficam no resultado do período. O rateio usa o volume físico atual; se uma carga for alterada, a próxima consulta recalcula sua parte.</p>'+summary+report.loads.map(l=>'<article class="fin-sale-check-v735"><h4>'+esc(l.customer)+'</h4><p class="note">'+Number(l.physicalM3).toLocaleString('pt-BR',{maximumFractionDigits:4})+' m³</p>'+line('Venda',l.amountCents)+line('− Custo da madeira',l.costCents)+line('− Gastos exclusivos',l.exclusiveCents)+line('− Parte nos gastos comuns',l.sharedCents)+line('= Resultado do cliente',l.resultCents)+(l.pendingReason?'<p class="note">'+esc(l.pendingReason)+'</p>':'')+'</article>').join('');tripViewV937();
}
async function tripOpenV741(id){
 const s=tripStateV741;if(s.busy)return;try{tripScopeV741();s.busy=true;tripFieldsV741();tripMessageV741('Conferindo a viagem…');const report=await financeRequestV722(null,{id},'company-shared-trips');s.company=report.empresaId;s.canWrite=report.canWrite===true;
  for(const l of report.loads){const c={loadId:l.loadId,customer:l.customer,physicalM3:l.physicalM3,exclusiveCents:l.exclusiveCents,tripId:report.trip.status==='active'?id:null};s.candidates=[...s.candidates.filter(x=>x.loadId!==l.loadId),c];}
  tripStateV741.view='saved';tripStateV741.editorVisible=true;tripFillV741(report.trip);tripReportV741(report);tripMessageV741('Viagem carregada. Confira clientes e gastos antes de alterar.');
 }catch(e){tripMessageV741(e.message);}finally{s.busy=false;tripFieldsV741();}
}
async function tripSaveV741(cancel=false){
 const s=tripStateV741;if(s.busy||!s.canWrite)return;let input;try{input=tripPayloadV741(cancel?'cancelled':'active');}catch(e){tripMessageV741(e.message);return;}
 if(cancel&&!confirm('Cancelar somente esta viagem e seus gastos compartilhados? Os pedidos, as vendas e os gastos exclusivos continuam preservados.'))return;
 try{s.busy=true;tripFieldsV741();tripMessageV741('Salvando viagem e despesa única…');const {totalCents,...request}=input;const result=await financeRequestV722(request,null,'company-shared-trips');s.trip=result.trip;s.view='saved';s.editorVisible=true;s.dirty=false;s.revision=result.trip.revision;s.company=result.empresaId;tripElV741('tripTitleV741').textContent='Viagem — '+result.trip.destination;financeLoadedRangeV722=null;
  for(const c of s.candidates)if(c.tripId===s.id||input.loadIds.includes(c.loadId))c.tripId=cancel?null:input.loadIds.includes(c.loadId)?s.id:null;
  tripMessageV741(cancel?'Viagem cancelada. Pedidos e estoque preservados.':'Viagem salva. Os gastos compartilhados entram uma vez no Financeiro.');
  if(!cancel){try{tripReportV741(await financeRequestV722(null,{id:s.id},'company-shared-trips'));}catch(e){tripMessageV741('A viagem foi salva, mas a conferência não carregou: '+e.message+' Use Consultar cargas e viagens.');}}else{s.report=null;tripElV741('tripReportV741').innerHTML='';tripElV741('tripPrintV741').hidden=true;}
 }catch(e){tripMessageV741(e.message+' Os campos e a identificação da viagem foram preservados para tentar novamente.');}finally{s.busy=false;tripFieldsV741();}
}
function openSharedTripsV741(view='saved'){if(!finOwnerV722())return;tripStateV741.view=view;tripStateV741.editorVisible=view==='create';if(view==='saved'){tripSelectingV742=false;tripMessageV741('Selecione uma viagem salva para consultar ou continuar a edição.');}tripSelectionViewV742();if(typeof pcAtivarAba==='function')pcAtivarAba('carregamentos');const host=tripElV741('sharedTripHostV742'),root=tripElV741('sharedTripsV741');if(host)host.hidden=false;root.hidden=false;root.open=true;root.scrollIntoView({block:'start',behavior:'smooth'});}
setTimeout(()=>{
 const root=tripElV741('sharedTripsV741');if(!root)return;root.hidden=!finOwnerV722();const today=tripDateV741();tripElV741('tripFromV741').value=today.slice(0,8)+'01';tripElV741('tripToV741').value=today;tripFillV741();
 root.addEventListener('toggle',()=>{if(root.open&&!tripStateV741.loaded)tripListV741();});tripElV741('tripListV741').onclick=tripListV741;tripElV741('tripNewV741').onclick=()=>{if(!tripStateV741.busy){tripStateV741.view='create';tripStateV741.editorVisible=true;tripFillV741();tripMessageV741('Nova viagem. As viagens salvas continuam preservadas.');}};
 tripElV741('tripFormV741').onsubmit=e=>{e.preventDefault();tripSaveV741();};tripElV741('tripCancelV741').onclick=()=>tripSaveV741(true);
 for(const event of ['input','change'])tripElV741('tripFormV741').addEventListener(event,()=>{tripStateV741.dirty=true;tripStateV741.report=null;tripElV741('tripPrintV741').hidden=true;tripElV741('tripReportV741').innerHTML='';tripPreviewV741();});root.addEventListener('click',e=>{const b=e.target.closest('[data-trip-open]');if(b)tripOpenV741(b.dataset.tripOpen);});
 tripElV741('tripPrintV741').onclick=tripPrintDocumentV936;
 document.addEventListener('click',e=>{if(e.target.closest('[data-open-shared-trips]'))openSharedTripsV741();if(e.target.closest('[data-trip-back-list]'))tripBackToListV742();const link=e.target.closest('[data-open-trip-id]');if(link&&finOwnerV722()){openSharedTripsV741();tripOpenV741(link.dataset.openTripId);}});
},0);

const tripSelectionV742=new Set();let tripSelectingV742=false;
function tripLoadEligibleV742(items){return Array.isArray(items)&&items.length>0&&loadPhysicalM3(items)!==null&&items.every(i=>i.cargaStatus!=='montagem'&&!['cancelado','cancelled','excluido'].includes(i.cargaStatus)&&!i.cargaArquivadaInconsistenteEm&&(i.cargaFechadaEm||i.cargaBaixadaEm||['concluido','aguardando_conferencia'].includes(i.cargaStatus)));}
function tripLoadToolbarV742(){
 if(!finOwnerV722())return '';
 return '<div class="trip-toolbar-v742 no-print"><div class="fin-actions"><button type="button" class="btn '+(tripStateV741.view==='create'?'btn-primary':'btn-secondary')+'" data-trip-view="create" aria-pressed="'+(tripStateV741.view==='create')+'" id="tripSelectStartV742" onclick="window.tripSetSelectionV742(true)">Criar viagem com vários clientes</button><button type="button" class="btn '+(tripStateV741.view==='saved'?'btn-primary':'btn-secondary')+'" data-trip-view="saved" aria-pressed="'+(tripStateV741.view==='saved')+'" data-open-shared-trips>Viagens salvas / continuar edição</button></div><div id="tripSelectionActionsV742"'+(tripSelectingV742?'':' hidden')+'><p id="tripSelectionCountV742">'+tripSelectionV742.size+' carregamento(s) selecionado(s). Marque os pedidos que vão no mesmo caminhão.</p><div class="fin-actions"><button type="button" class="btn btn-primary" id="tripSelectionGoV742" onclick="window.tripStartFromListV742()"'+(tripSelectionV742.size<2?' disabled':'')+'>Montar viagem</button><button type="button" class="btn btn-secondary" onclick="window.tripSetSelectionV742(false)">Cancelar seleção</button></div></div><p class="note" id="tripListStatusV742" role="status"></p></div>';
}
function tripLoadSelectorV742(gid,items,name){
 if(!finOwnerV722()||!tripLoadEligibleV742(items))return '';
 return '<label class="trip-list-selector-v742 no-print"><input type="checkbox" data-trip-list-load="'+esc(String(gid))+'"'+(tripSelectionV742.has(String(gid))?' checked':'')+' aria-label="Selecionar carregamento de '+esc(name)+' para a viagem" onchange="window.tripListCheckboxV742(this)"></label>';
}
function tripSelectionViewV742(){
 const section=tripElV741('carregamentos');section?.classList.toggle('trip-selecting-v742',tripSelectingV742);
 const count=tripElV741('tripSelectionCountV742');if(count)count.textContent=tripSelectionV742.size+' carregamento(s) selecionado(s). Marque os pedidos que vão no mesmo caminhão.';
 const start=tripElV741('tripSelectStartV742'),actions=tripElV741('tripSelectionActionsV742'),go=tripElV741('tripSelectionGoV742');if(start){start.hidden=false;start.disabled=tripStateV741.busy;}if(actions){actions.hidden=!tripSelectingV742;for(const button of actions.querySelectorAll?.('button')||[])button.disabled=tripStateV741.busy;}if(go)go.disabled=tripSelectionV742.size<2||tripStateV741.busy;
 tripViewV937();
 for(const field of document.querySelectorAll?.('[data-trip-list-load]')||[]){field.checked=tripSelectionV742.has(field.dataset.tripListLoad);field.disabled=tripStateV741.busy;}
}
function tripSetSelectionV742(active){if(!finOwnerV722())return;tripSelectingV742=active===true;if(active){tripStateV741.view='create';tripStateV741.editorVisible=false;const host=tripElV741('sharedTripHostV742');if(host)host.hidden=true;}if(!active)tripSelectionV742.clear();tripSelectionViewV742();}
function tripListCheckboxV742(field){if(!finOwnerV722()||!tripSelectingV742||tripStateV741.busy)return;const id=String(field.dataset.tripListLoad);if(field.checked&&tripSelectionV742.size>=20&&!tripSelectionV742.has(id)){field.checked=false;const note=tripElV741('tripListStatusV742');if(note)note.textContent='Selecione no máximo 20 carregamentos.';return;}if(field.checked)tripSelectionV742.add(id);else tripSelectionV742.delete(id);tripSelectionViewV742();}
function tripHandleLoadClickV742(gid){
 if(!tripSelectingV742||!finOwnerV722())return false;if(tripStateV741.busy)return true;
 const items=typeof carregamentos==='undefined'?[]:carregamentos.filter(i=>String(i.grupoCargaId)===String(gid));
 if(!tripLoadEligibleV742(items)){const note=tripElV741('tripListStatusV742');if(note)note.textContent='Selecione cargas fechadas com volume físico em m³.';return true;}
 tripListCheckboxV742({dataset:{tripListLoad:String(gid)},checked:!tripSelectionV742.has(String(gid))});return true;
}
function tripBackToListV742(){tripStateV741.view='create';tripStateV741.editorVisible=false;tripViewV937();const host=tripElV741('sharedTripHostV742');if(host)host.hidden=true;tripElV741('orcCarregamentosPainelV392')?.scrollIntoView({block:'start',behavior:'smooth'});}
async function tripStartFromListV742(){
 const s=tripStateV741,ids=[...tripSelectionV742],note=tripElV741('tripListStatusV742');if(!finOwnerV722()||s.busy||ids.length<2)return;
 if(s.dirty&&!confirm('Há dados não salvos na organização da viagem. Criar uma nova viagem com os carregamentos selecionados?'))return;
 try{tripScopeV741();s.busy=true;tripFieldsV741();tripSelectionViewV742();if(note)note.textContent='Conferindo os carregamentos selecionados…';
  const result=await financeRequestV722(null,{loadIds:JSON.stringify(ids)},'company-shared-trips');s.company=result.empresaId;s.canWrite=result.canWrite===true;
  const linked=[...new Set(result.candidates.map(c=>c.tripId).filter(Boolean))];
  if(linked.length){
   if(linked.length===1&&result.candidates.every(c=>c.tripId===linked[0])){s.candidates=result.candidates;s.loaded=true;s.busy=false;tripSetSelectionV742(false);openSharedTripsV741();await tripOpenV741(linked[0]);return;}
   throw Error('Há carregamentos já vinculados a outra viagem. Use Viagens salvas ou selecione somente cargas livres.');
  }
  s.candidates=result.candidates;s.loaded=true;
  tripFillV741();tripCandidatesV741(ids);tripSetSelectionV742(false);openSharedTripsV741('create');tripMessageV741('Carregamentos selecionados. Informe o destino, caminhão, motorista e os gastos comuns desta viagem.');
 }catch(e){if(note)note.textContent=e.message+' A seleção foi preservada.';}finally{s.busy=false;tripFieldsV741();tripSelectionViewV742();}
}
Object.assign(window,{tripSetSelectionV742,tripListCheckboxV742,tripHandleLoadClickV742,tripStartFromListV742,tripLoadToolbarV742,tripLoadSelectorV742});

// V817: move the existing trip buttons, preserving their handlers and selection state.
function mountTripToolbarDockV817(){
 const section=document.getElementById('carregamentos');
 if(!section||typeof window.matchMedia!=='function'||document.getElementById('tripToolbarDockV817'))return;
 const header=document.querySelector('header .tabs')?.closest('header')||document.querySelector('body>header,#homeShellV492>header');if(!header)return;
 const dock=document.createElement('div');dock.id='tripToolbarDockV817';dock.className='no-print';dock.hidden=true;header.appendChild(dock);
 const media=window.matchMedia('(max-width:760px)');let source=null,buttons=null;
 const update=()=>{
  const toolbar=section.querySelector('.trip-toolbar-v742'),active=media.matches&&section.classList.contains('active')&&!section.hidden&&finOwnerV722();
  if(active&&toolbar){
   if(source!==toolbar){dock.replaceChildren();source=toolbar;buttons=null;}
   const fresh=toolbar.querySelector(':scope>.fin-actions');if(fresh){dock.replaceChildren(fresh);buttons=fresh;tripSelectionViewV742();}
   dock.hidden=!buttons;
  }else{
   if(buttons&&source&&section.contains(source))source.insertBefore(buttons,source.firstChild);else dock.replaceChildren();
   source=null;buttons=null;dock.hidden=true;
  }
  const show=!dock.hidden;if(document.body.classList.contains('trip-toolbar-fixed-v817')!==show)document.body.classList.toggle('trip-toolbar-fixed-v817',show);
 };
 const observer=new MutationObserver(update);observer.observe(section,{childList:true,subtree:true,attributes:true,attributeFilter:['class','hidden']});media.addEventListener?.('change',update);update();
}
setTimeout(mountTripToolbarDockV817,0);
