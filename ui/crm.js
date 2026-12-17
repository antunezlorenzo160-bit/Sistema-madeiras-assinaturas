// CRM_V913: runs only in the test preview. No source document is mutated by this UI.
function mountCrmV913(){
 const panel=document.getElementById('crmV913');if(!panel)return;
 const core=window.__smCrmCoreV913,el=id=>document.getElementById(id),money=cents=>Number(cents/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
 const add=(parent,tag,text,cls)=>{const node=document.createElement(tag);if(text!==undefined&&text!==null)node.textContent=text;if(cls)node.className=cls;parent.append(node);return node;};
 const button=(parent,label,fn,primary=false)=>{const node=add(parent,'button',label,'btn btn-'+(primary?'primary':'secondary'));node.type='button';node.onclick=fn;if(['Histórico','Abrir orçamento','Ver documento','Abrir documento','Abrir orçamento / pedido','Revisar','Ver proposta preservada','Ver última proposta preservada','Fechar'].includes(label))node.dataset.crmRead='1';return node;};
 let store=null,timer=null,refreshing=false,searchTimer=null,lastMessage='',renderQueued=false;const mobileCrmV959=()=>true;let selectedCardV957='',cardRowsV957=[],cardScrollV957={},cardFilterV957='',cardOwnerV957='';
 const identity=()=>core.identity();
 const active=()=>panel.classList.contains('active');
 const status=text=>{lastMessage=text;el('crmStatusV913').textContent=text;};
 const options=(select,values,first)=>{const signature=JSON.stringify(values);if(select.dataset.options===signature||document.activeElement===select)return;const old=select.value;select.replaceChildren();if(first)select.add(new Option(first,''));for(const [value,label]of values)select.add(new Option(label,value));select.value=[...select.options].some(row=>row.value===old)?old:'';select.dataset.options=signature;};
 async function request(body){
  const session=identity();if(!session.read||!navigator.onLine)throw Error('Sem internet: os atendimentos ficam salvos neste aparelho.');
  const user=authV456.currentUser;if(!user||user.uid!==session.uid)throw Error('Entre novamente para sincronizar.');
  const response=await fetch('/.netlify/functions/company-crm',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+await user.getIdToken()},body:JSON.stringify(body),signal:AbortSignal.timeout(15000)}),result=await response.json();
  if(identity().companyId!==session.companyId||identity().uid!==session.uid)throw Error('A sessão mudou. Reabra o CRM.');
  if(!response.ok){const error=Error(result.error||'Não foi possível sincronizar o CRM.');error.status=response.status;throw error;}return result;
 }
 function ensure(){
  if(store){try{store.snapshot();return store;}catch{store=null;}}
  const session=identity();if(!session.read)throw Error('Sem permissão para abrir o CRM.');
  store=createCrmStore({storage:window.__v456Local,identity,request,canSend:command=>command.type!=='link'||!core.documentPending(command.documentId),onChange:()=>{if(active())render();window.__smCrmAgendaV960?.render();}});
  const cached=store.snapshot();if(!cached.assignees.length)store.setReferences({assignees:[{uid:session.uid,name:session.name}]});
  const clients=core.clients();if(clients.length)store.setReferences({clients});return store;
 }
 function schedule(){if(!navigator.onLine){render();return;}clearTimeout(timer);timer=setTimeout(async()=>{try{await ensure().flush();render();}catch(error){status(error.message);}},400);}
 async function refresh(){
  if(refreshing||document.querySelector('.crm-dialog[open]'))return;
  refreshing=true;el('crmRefreshV913').disabled=true;status('Atualizando CRM…');
  try{await ensure().refresh();status('CRM atualizado.');}catch(error){status(error.message+' Dados locais preservados.');}
  finally{refreshing=false;el('crmRefreshV913').disabled=false;render();}
 }
 function modal(title){
  const dialog=document.createElement('dialog');dialog.className='crm-dialog';dialog.setAttribute('aria-label',title);add(dialog,'h3',title);const message=add(dialog,'p','','crm-modal-status');message.setAttribute('role','status');
  dialog.addEventListener('close',()=>{if(!dialog.open&&!dialog.dataset.crmRetainedV1019)dialog.remove();});document.body.append(dialog);dialog.showModal();return {dialog,message};
 }
 function field(parent,label,type='text',value=''){
  const wrap=add(parent,'label',label),node=document.createElement(type==='textarea'?'textarea':type==='select'?'select':'input');if(!['textarea','select'].includes(type))node.type=type;node.value=value;wrap.append(node);return node;
 }
 function cancel(dialog,parent){button(parent,'Fechar',()=>dialog.close());}
 function errorBox(error){const {dialog}=modal('Confira o atendimento');add(dialog,'p',error.message||String(error));cancel(dialog,dialog);}
 function unchanged(row){if(row&&rowFor(row.id)?.revision!==row.revision)throw Error('Este atendimento mudou enquanto você preenchia. Seus campos foram preservados. Confira a versão atual antes de salvar.');}
 function rowFor(id){return crmDetachedValueV952(ensure().snapshot().rows.find(row=>row.id===id));}
 function command(type,id,data){const row=ensure().enqueue(type,id,data);if(type==='create')selectedCardV957=row.id;schedule();return row;}
 function editor(id){
  const state=ensure().snapshot(),row=id?rowFor(id):null,{dialog,message}=modal(id?'Editar atendimento':'Novo atendimento'),form=add(dialog,'form');
  const clients=core.clients().length?core.clients():state.clients;if(clients.length)store.setReferences({clients});
  const client=field(form,'Cliente existente ou novo contato','select');client.add(new Option('Novo contato — sem criar outro cadastro',''));for(const item of clients)client.add(new Option(item.name+(item.phone?' · '+item.phone:''),item.id));client.value=row?.contact.clientId||'';
  const name=field(form,'Nome do cliente','text',row?.contact.name||''),phone=field(form,'WhatsApp','tel',row?.contact.phone||'');name.required=true;name.maxLength=160;phone.maxLength=30;
  const matchHint=add(form,'small','');
  const chooseClient=()=>{const found=clients.find(item=>item.id===client.value);if(found){name.value=found.name;phone.value=found.phone||'';}name.readOnly=Boolean(found);phone.readOnly=Boolean(found);};client.onchange=chooseClient;chooseClient();
  phone.onblur=()=>{if(client.value)return;const matches=clients.filter(item=>item.phone&&crmPhone(item.phone)===crmPhone(phone.value));if(matches.length===1){client.value=matches[0].id;chooseClient();matchHint.textContent='Cliente existente aproveitado. Nenhum cadastro duplicado foi criado.';}else if(matches.length>1)matchHint.textContent='Há mais de um cadastro com este WhatsApp. Escolha o cliente existente.';};
  const interest=field(form,'Interesse / madeira solicitada','text',row?.interest||'');interest.required=true;interest.maxLength=240;
  const value=field(form,row?.document?'Valor do orçamento vinculado (R$)':'Valor estimado (R$)','number',row?.estimatedCents?((row.estimatedCents)/100).toFixed(2):'');value.min='0';value.step='.01';value.placeholder='Opcional — atualizado ao guardar o orçamento';value.readOnly=Boolean(row?.document);
  const assignee=field(form,'Responsável','select');assignee.add(new Option('Escolha o responsável',''));for(const person of state.assignees)assignee.add(new Option(person.name,person.uid));assignee.value=row?.assigneeUid||identity().uid;assignee.required=true;
  const nextAction=field(form,'Próxima ação','text',row?.nextAction||'Responder ao cliente'),nextDate=field(form,'Data da próxima ação','date',row?.nextDate||crmToday());nextAction.maxLength=240;nextAction.required=!row||row.status==='aberta';nextDate.required=nextAction.required;
  const delivery=field(form,'Previsão de entrega (opcional)','date',row?.document?.deliveryDate||row?.deliveryDate||'');delivery.readOnly=Boolean(row?.document?.deliveryDate);
  const notes=field(form,'Observações (opcional)','textarea',row?.notes||'');notes.maxLength=3000;notes.rows=3;
  const actions=add(form,'div',null,'crm-dialog-actions');cancel(dialog,actions);const save=button(actions,'Salvar atendimento',null,true);save.type='submit';
  form.onsubmit=event=>{event.preventDefault();try{
   const cents=Math.round(Number(value.value)*100);if(!Number.isFinite(Number(value.value))||Math.abs(Number(value.value)*100-cents)>1e-6)throw Error('Use até duas casas decimais no valor.');
   unchanged(row);command(row?'edit':'create',row?.id,{fields:{clientId:client.value||null,name:name.value,phone:phone.value,interest:interest.value,estimatedCents:cents,assigneeUid:assignee.value,nextAction:nextAction.value,nextDate:nextDate.value,deliveryDate:delivery.value,notes:notes.value}});dialog.close();
  }catch(error){message.textContent=error.message;}};
 }
 function movement(id,stage){
  const row=rowFor(id);if(!row)return;
  if(['confirmado','entregue'].includes(stage)){
   const {dialog}=modal('Use o documento original');add(dialog,'p','Esta etapa acompanha a confirmação do pedido ou a entrega registrada no sistema. Mover o cartão não executa essas operações.');if(row.document)button(dialog,'Abrir orçamento / pedido',()=>{dialog.close();core.openDocument(row.document.id);});cancel(dialog,dialog);return;
  }
  const {dialog,message}=modal(stage==='enviado'?'Confirmar envio do orçamento':'Mover atendimento'),form=add(dialog,'form');add(form,'p','Destino: '+CRM_STAGES[stage]);
  const next=field(form,'Próxima ação','text',stage==='enviado'?'Retornar sobre a proposta':row.nextAction),date=field(form,'Data da próxima ação','date',row.nextDate||crmToday());next.required=true;date.required=true;next.maxLength=240;
  let confirmed=null;if(stage==='enviado'){
   add(form,'p','Gerar PDF, copiar ou criar um link não significa enviar a proposta.');const label=add(form,'label',null,'crm-check');confirmed=document.createElement('input');confirmed.type='checkbox';confirmed.required=true;label.append(confirmed,document.createTextNode('Confirmo que esta proposta foi enviada ao cliente.'));
  }
  const actions=add(form,'div',null,'crm-dialog-actions');cancel(dialog,actions);const submit=button(actions,'Confirmar',null,true);submit.type='submit';form.onsubmit=event=>{event.preventDefault();try{unchanged(row);command(stage==='enviado'?'sent':'move',id,{stage,nextAction:next.value,nextDate:date.value,...(confirmed?{sentConfirmed:confirmed.checked}:{})});dialog.close();}catch(error){message.textContent=error.message;}};
 }
 function loss(id){
  const row=rowFor(id);const {dialog,message}=modal('Marcar negociação como perdida'),form=add(dialog,'form'),reason=field(form,'Motivo da perda','select');reason.add(new Option('Escolha o motivo',''));for(const [key,label]of Object.entries(CRM_LOSSES))reason.add(new Option(label,key));reason.required=true;
  const detail=field(form,'Descrição / complemento','textarea');detail.maxLength=600;reason.onchange=()=>{detail.required=reason.value==='outro';};add(form,'p','O histórico será preservado. Isto não cancela pedidos, estoque, pagamentos ou entregas.');
  const actions=add(form,'div',null,'crm-dialog-actions');cancel(dialog,actions);const submit=button(actions,'Confirmar perda',null,true);submit.type='submit';form.onsubmit=event=>{event.preventDefault();try{unchanged(row);command('lost',id,{reason:reason.value,reasonText:detail.value});dialog.close();}catch(error){message.textContent=error.message;}};
 }
 function reopen(id){
  const row=rowFor(id),{dialog,message}=modal('Reabrir negociação'),form=add(dialog,'form');add(form,'p',row.document?.status==='entregue'?'O documento já entregue continuará no histórico. Será aberto um novo atendimento comercial, sem alterar a entrega.':'O mesmo atendimento será reaberto. Os preços das peças serão atualizados pelo cadastro deste aparelho. A proposta anterior e o histórico serão preservados.');
  const next=field(form,'Próxima ação','text','Retomar contato com o cliente'),date=field(form,'Data','date',crmToday());next.required=true;date.required=true;const actions=add(form,'div',null,'crm-dialog-actions');cancel(dialog,actions);const submit=button(actions,'Reabrir',null,true);submit.type='submit';form.onsubmit=event=>{event.preventDefault();try{unchanged(row);const revision=(row.document?.status==='pendente'||row.quoteSource)?core.requote(row):null;command('reopen',id,{nextAction:next.value,nextDate:date.value,...(revision?{requote:{sourceId:revision.sourceId,sourceUpdatedAt:revision.sourceUpdatedAt,estimatedCents:revision.estimatedCents}}:{})});dialog.close();}catch(error){message.textContent=error.message;}};
 }
 function linkDocument(id){
  const row=rowFor(id),{dialog,message}=modal('Vincular orçamento ou pedido'),form=add(dialog,'form'),select=field(form,'Documento existente nesta empresa','select');select.add(new Option('Escolha o documento',''));
  const documents=core.documents();for(const entry of documents)select.add(new Option((entry.customer||'Cliente não informado')+' · '+({pendente:'Orçamento',confirmado:'Pedido confirmado',entregue:'Entregue'})[entry.status]+' · '+money(entry.totalCents)+' · '+entry.id.slice(0,8),entry.id));select.required=true;
  add(form,'p','O vínculo não confirma pedido, não baixa estoque e não registra entrega. Nenhum documento antigo é importado automaticamente.');const actions=add(form,'div',null,'crm-dialog-actions');cancel(dialog,actions);const submit=button(actions,'Vincular',null,true);submit.type='submit';form.onsubmit=event=>{event.preventDefault();try{unchanged(row);const document=documents.find(item=>item.id===select.value);if(!document)throw Error('Documento indisponível. Atualize os documentos.');command('link',id,{documentId:document.id,localDocument:document});dialog.close();}catch(error){message.textContent=error.message;}};
 }
 function startBudget(id){
  try{const row=rowFor(id),draft=ensure().snapshot().draft;core.checkStart(id,draft?.opportunityId);command('start',id,{nextAction:'Preparar e enviar o orçamento',nextDate:row.nextDate||crmToday()});store.setDraft(id);core.startBudget(row,draft?.opportunityId);window.__smCRM.renderBudgetDelivery();}catch(error){errorBox(error);}
 }
 async function preservedProposalV953(id,pointer,{onReturn}={}){
  const {dialog,message}=modal('Proposta preservada');message.textContent='Carregando a cópia…';if(onReturn){button(dialog,'Voltar ao histórico',()=>dialog.close()).dataset.crmRead='1';dialog.addEventListener('close',onReturn);}else cancel(dialog,dialog);
  try{
   const archive=await ensure().proposal(id,pointer.id);if(!dialog.open)return;const proposal=archive.snapshot;
   message.textContent='Cópia preservada em '+new Date(archive.capturedAt).toLocaleString('pt-BR');
   add(dialog,'h4',proposal.customer);add(dialog,'p','Valor total da proposta: '+money(proposal.totalCents));
   if(proposal.discountPercent)add(dialog,'p','Desconto: '+Number(proposal.discountPercent).toLocaleString('pt-BR')+'%');
   if(proposal.surcharge){const extra=proposal.surcharge;add(dialog,'p','Acréscimo: '+(extra.tipo==='percentual'?Number(extra.percentual).toLocaleString('pt-BR')+'%':money(extra.centavos))+(extra.descricao?' · '+extra.descricao:''));}
   const number=v=>Number(v).toLocaleString('pt-BR',{maximumFractionDigits:4});
   for(const item of proposal.items){
    const block=add(dialog,'div',null,'crm-history');add(block,'strong',[item.madeira||item.especie||'Produto',item.produto,item.bitolaUnidadeV910,item.qualidade].filter(Boolean).join(' · '));
    const kind=item.tipoMedida||item.tipoCadastro||'m3',closed=closedVolumeDisplayV986(item);
    if(closed)add(block,'p','Quantidade: '+closed.quantidade);
    else if(Number(item.quantidade)>0)add(block,'p','Quantidade: '+number(item.quantidade)+(kind==='unidade'?' un.':' pç'));
    if(Number(item.pacotes)>0)add(block,'p','Pacotes: '+number(item.pacotes));
    const measures=[Number(item.espessura)>0?'Espessura: '+number(item.espessura)+' cm':'',Number(item.largura)>0?'Largura: '+number(item.largura)+' cm':'',Number(item.comprimento)>0?'Comprimento: '+number(item.comprimento)+' m':''].filter(Boolean);if(measures.length)add(block,'p',measures.join(' · '));
    if(!closed&&Number(item.volume)>0)add(block,'p','Medida total registrada: '+number(item.volume)+' '+(kind==='unidade'?'un.':kind==='linear'?'m':kind==='m2'?'m²':'m³'));
    if(item.vendaFechadaM3)add(block,'p','Volume fechado');
    if(item.valor!==undefined)add(block,'p','Valor registrado da linha: '+money(Math.round(Number(item.valor)*100)));
    for(const [flag,key,label]of [['endireitamento','precoEndireitamento','Endireitamento'],['aplainamento','precoAplainamento','Aplainamento'],['encaixe','encaixePercentual','Encaixe'],['friso','frisoPercentual','Friso']])if(item[flag])add(block,'p',label+(item[key]!==undefined?': +'+number(item[key])+'%':''));
   }
   add(dialog,'p','Cópia da proposta preservada para consulta.');
  }catch(error){message.textContent=error.message;}
 }
 async function history(id){
  const {dialog,message}=modal('Histórico do atendimento');message.textContent='Carregando histórico…';cancel(dialog,dialog);
  function openFromHistoryV1019(openChild,trigger){
   const session=core.identity(),stamp=s=>JSON.stringify([s.companyId,s.uid]),scroll={top:dialog.scrollTop,left:dialog.scrollLeft},background=[document.scrollingElement,document.querySelector('main'),document.getElementById('crmBoardV913')].filter(Boolean).map(node=>({node,top:node.scrollTop,left:node.scrollLeft}));let returned=false;
   const restore=()=>{
    if(returned)return;returned=true;delete dialog.dataset.crmRetainedV1019;
    const current=core.identity();if(stamp(current)!==stamp(session)||!current.read||!core.canReadOrders()){dialog.remove();return;}
    document.body.append(dialog);dialog.showModal();
    requestAnimationFrame(()=>{if(!dialog.open)return;trigger?.focus?.({preventScroll:true});for(const item of background){item.node.scrollTop=item.top;item.node.scrollLeft=item.left;}dialog.scrollTop=scroll.top;dialog.scrollLeft=scroll.left;});
   };
   dialog.dataset.crmRetainedV1019='1';dialog.close();
   try{openChild(restore);}catch(error){restore();message.textContent=error.message||String(error);}
  }
  try{const result=await ensure().history(id);if(!dialog.open)return;message.textContent=result.offline?'Sem conexão. Mostrando o histórico salvo neste aparelho e alterações pendentes.':'';
   const labels=CRM_ACTIVITY_LABELS,events=crmProcessHistoryV940(result.rows);
   const value=(change,item)=>{if(item===''||item==null)return 'Não informado';if(['nextDate','deliveryDate','document.deliveryDate'].includes(change.field)&&/^\d{4}-\d{2}-\d{2}$/.test(String(item)))return String(item).split('-').reverse().join('/');if(change.field==='estimatedCents')return money(item);if(change.field==='stage')return CRM_STAGES[item]||item;if(change.field==='document.status')return ({pendente:'Orçamento em preparação',confirmado:'Pedido confirmado',entregue:'Entregue',cancelado:'Cancelado'})[item]||item;if(change.field==='status')return ({aberta:'Aberta',perdida:'Perdida',concluida:'Concluída'})[item]||item;if(change.field==='loss.reason')return CRM_LOSSES[item]||item;if(change.field.endsWith('At'))return item?new Date(item).toLocaleString('pt-BR'):'Não informado';return String(item);};
   const latest=typeof rowFor==='function'?rowFor(id)?.proposalArchiveV953:null;if(latest&&core.canReadOrders())button(dialog,'Ver última proposta preservada',event=>openFromHistoryV1019(onReturn=>preservedProposalV953(id,latest,{onReturn}),event?.currentTarget));
   for(const event of events){
    const block=add(dialog,'div',null,'crm-history');add(block,'strong',labels[event.type]||event.type);add(block,'p',new Date(event.at).toLocaleString('pt-BR')+' · '+event.actorName);
    if(Array.isArray(event.changes)&&event.changes.length){
     const concluded=event.changes.some(c=>c.field==='status'&&c.after==='concluida'||c.field==='stage'&&c.after==='entregue');
     const empty=(change,item)=>item===''||item==null||change.field.endsWith('At')&&Number(item)===0;
     for(const change of event.changes){
      if(empty(change,change.before)&&empty(change,change.after))continue;
      let text;
      if(empty(change,change.after)){
       if(concluded&&change.field==='nextAction')text='Acompanhamento encerrado. Ação anterior: '+value(change,change.before)+'.';
       else if(concluded&&change.field==='nextDate')text='Agendamento encerrado com a conclusão do atendimento. Data anterior: '+value(change,change.before)+'.';
       else text=change.label+': informação removida (antes: '+value(change,change.before)+').';
      }else text=change.label+': '+(empty(change,change.before)?'':value(change,change.before)+' → ')+value(change,change.after);
      add(block,'p',text);
     }
    }
    else{
     if(event.from!==event.to)add(block,'p',(event.from?CRM_STAGES[event.from]+' → ':'')+CRM_STAGES[event.to]);
     if(event.previousAssigneeUid!==event.assigneeUid)add(block,'p','Responsável: '+(event.assigneeName||event.assigneeUid));
     if(event.type==='reopen'&&event.quoteSourceId)add(block,'p','Proposta anterior: '+money(event.previousEstimatedCents)+' · Valor atualizado: '+money(event.estimatedCents));
     if(event.loss)add(block,'p','Motivo: '+CRM_LOSSES[event.loss.reason]+(event.loss.detail?' — '+event.loss.detail:''));
    }
    if(event.proposalArchiveV953&&core.canReadOrders())button(block,'Ver proposta preservada',click=>openFromHistoryV1019(onReturn=>preservedProposalV953(id,event.proposalArchiveV953,{onReturn}),click?.currentTarget));
    if(event.pending)add(block,'p','Pendente de sincronização','crm-pending');
    const documentId=event.documentId||event.previousDocumentId;if(documentId&&core.canReadOrders())button(block,'Abrir documento',click=>openFromHistoryV1019(onReturn=>core.openDocument(documentId,{onReturn}),click?.currentTarget));
   }
   if(!events.length)add(dialog,'p','Nenhuma alteração de processo registrada.');

  }catch(error){message.textContent=error.message;}
 }
 async function conflict(id){
  const {dialog,message}=modal('Revisar alteração pendente');message.textContent='Consultando a versão do servidor…';try{await ensure().refresh();}catch(error){message.textContent=error.message;}
  const state=store.snapshot(),server=state.serverRows.find(row=>row.id===id),local=state.rows.find(row=>row.id===id);message.textContent='A alteração local foi preservada. Nada será sobrescrito automaticamente.';
  for(const [title,row]of [['Sua alteração local',local],['Última versão do servidor',server]]){add(dialog,'h4',title);add(dialog,'pre',row?[row.contact.name,CRM_STAGES[row.stage],row.interest,money(row.estimatedCents),'Responsável: '+row.assigneeName,'Próxima ação: '+row.nextAction+' · '+(crmDate(row.nextDate)?row.nextDate.split('-').reverse().join('/'):'Data não informada'),row.notes].join('\n'):'Ainda não confirmado no servidor.');}
  button(dialog,'Descartar alteração local e usar o servidor',()=>{if(confirm('Descartar as alterações locais deste atendimento? Os documentos e o histórico do servidor serão preservados.')){store.discardPending(id);dialog.close();schedule();}});cancel(dialog,dialog);
 }
 function render(){
  if(!active())return;
  if(el('crmBoardV913').contains(document.activeElement)&&document.activeElement.tagName==='SELECT'){renderQueued=true;return;}renderQueued=false;
  let state;try{state=ensure().snapshot();}catch(error){el('crmBoardV913').replaceChildren();status(error.message);return;}
  const writable=identity().write;el('crmNewV913').disabled=!writable;
  const assignees=new Map([...state.assignees.map(item=>[item.uid,item.name]),...state.rows.map(row=>[row.assigneeUid,row.assigneeName||row.assigneeUid])]);options(el('crmOwnerV913'),[...assignees],'Todos');options(el('crmStageV913'),Object.entries(CRM_STAGES),'Todas');
  const pending=state.pending.length,blocked=state.pending.filter(entry=>entry.blocked).length;
  el('crmStatusV913').textContent=(pending?pending+' alteração(ões) salva(s) neste aparelho, aguardando confirmação. ':'')+(blocked?blocked+' conflito(s) precisam de revisão. ':'')+(state.lastError||lastMessage||(!navigator.onLine?'Sem internet.':'Nenhum atendimento antigo foi importado automaticamente.'));
  const situation=el('crmSituationV913').value,lost=situation==='lost',filtered=crmFilter(state.rows.map(crmDetachedValueV952),{search:el('crmSearchV913').value,stage:el('crmStageV913').value,assignee:el('crmOwnerV913').value,overdue:el('crmOverdueV913').checked,lost:situation==='all'?'all':lost}),totals=crmStageTotals(filtered);
  const hint=el('crmSearchHintV913');hint.replaceChildren();
  if(el('crmSearchV913').value.trim()){
   const matches=crmFilter(state.rows,{search:el('crmSearchV913').value,lost:'all'}),hidden=matches.length-filtered.length;
   if(hidden>0){add(hint,'p',hidden+' atendimento(s) corresponde(m) à busca, mas está(ão) fora dos filtros selecionados.');const show=button(hint,'Mostrar todos os resultados da busca',()=>{el('crmOwnerV913').value='';el('crmStageV913').value='';el('crmSituationV913').value='all';el('crmOverdueV913').checked=false;render();});show.dataset.crmRead='1';}
   else if(!matches.length)add(hint,'p','Nenhum atendimento encontrado. Esta busca consulta atendimentos do CRM; para escolher um cliente cadastrado, use Novo atendimento.');
  }
  const board=el('crmBoardV913'),ownerKeyV957=JSON.stringify([identity().companyId,identity().uid]),filterKeyV957=JSON.stringify([el('crmSearchV913').value,el('crmOwnerV913').value,el('crmStageV913').value,situation,el('crmOverdueV913').checked]);
  if(ownerKeyV957!==cardOwnerV957){selectedCardV957='';cardScrollV957={};cardOwnerV957=ownerKeyV957;}
  if(filterKeyV957===cardFilterV957){const previous=board.querySelector?.('.crm-column-cards');if(previous)cardScrollV957.list=board.scrollTop;}else cardScrollV957={};
  cardFilterV957=filterKeyV957;
  const stageOrderV957=Object.keys(CRM_STAGES);
  cardRowsV957=[...filtered].sort((a,b)=>stageOrderV957.indexOf(a.stage)-stageOrderV957.indexOf(b.stage)||(a.status==='aberta'&&b.status==='aberta'?a.nextDate.localeCompare(b.nextDate)||b.updatedAt-a.updatedAt:b.updatedAt-a.updatedAt)||a.id.localeCompare(b.id));
  if(!cardRowsV957.some(row=>row.id===selectedCardV957))selectedCardV957=cardRowsV957[0]?.id||'';
  const selectedV957=cardRowsV957.find(row=>row.id===selectedCardV957),indexV957=cardRowsV957.findIndex(row=>row.id===selectedCardV957),pickerV957=el('crmCardPickerV957');
  options(pickerV957,cardRowsV957.map(row=>[row.id,[row.contact.name,row.interest,CRM_STAGES[row.stage],money(row.estimatedCents)].filter(Boolean).join(' · ')]),'Selecione um atendimento');pickerV957.value=selectedCardV957;pickerV957.disabled=!cardRowsV957.length;
  el('crmCardPickerLabelV957').textContent='Atendimento ('+cardRowsV957.length+')';el('crmCardPositionV957').textContent=cardRowsV957.length?(indexV957+1)+' de '+cardRowsV957.length:'0 de 0';
  el('crmCardPreviousV957').disabled=indexV957<=0;el('crmCardNextV957').disabled=indexV957<0||indexV957>=cardRowsV957.length-1;
  board.replaceChildren();
  const mobileV959=mobileCrmV959();
  if(mobileV959){const details=panel.querySelector('.crm-more-filters-v957');if(details)details.open=true;}
  const column=add(board,'section',null,'crm-column');el('crmListTitleV994').textContent='· '+(CRM_STAGES[el('crmStageV913').value]||'Atendimentos');el('crmSummaryV989').textContent=cardRowsV957.length+' atendimento(s) encontrado(s) · Total '+money(cardRowsV957.reduce((sum,row)=>sum+row.estimatedCents,0));
  const cardsV955=add(column,'div',null,'crm-column-cards');cardsV955.dataset.crmCardId=selectedCardV957;cardsV955.tabIndex=0;cardsV955.setAttribute('aria-label','Lista de atendimentos');
  if(!selectedV957){add(cardsV955,'p','Nenhum atendimento neste filtro.');return;}
  for(const row of (mobileV959?cardRowsV957:[selectedV957])){
    const entries=state.pending.filter(entry=>entry.command.opportunityId===row.id),hasConflict=entries.some(entry=>entry.blocked),card=add(cardsV955,'article',null,'crm-card'+(crmOverdue(row)?' crm-late':'')+(hasConflict?' crm-conflict':''));card.dataset.agendaId=row.id;add(card,'h4',row.contact.name);add(card,'p',row.interest);add(card,'strong',!row.document&&!row.quoteSource&&row.lastActivity?.type==='unlink'?'Última proposta: '+money(row.estimatedCents):money(row.estimatedCents));add(card,'p','Responsável: '+(row.assigneeName||row.assigneeUid));
    if(row.source==='site'){add(card,'p','Origem: orçamento pelo site');const publicActions=add(card,'div',null,'crm-actions');const view=button(publicActions,'Ver peças solicitadas',()=>{const {dialog}=modal('Peças solicitadas pelo site');for(const item of row.publicQuote?.items||[]){add(dialog,'h4',item.madeira);add(dialog,'p',(item.vendaFechadaM3||item.tipoMedida==='granel'?(item.vendaFechadaM3?'Volume fechado: ':'A granel: ')+Number(item.volume).toLocaleString('pt-BR',{maximumFractionDigits:4})+' m³':item.quantidade+(item.tipoMedida==='unidade'?' un.':' pç'))+(item.espessura?' · '+item.espessura+' cm esp.':'')+(item.largura?' · '+item.largura+' cm larg.':'')+(item.comprimento?' · '+item.comprimento+' m':'')+' · '+money(item.centavos));if(item.compensarPerda)add(dialog,'p','CMDP: '+item.comprimento+' m informado → '+item.comprimentoCobrado+' m calculado');for(const [flag,label]of [['endireitamento','Endireitamento'],['aplainamento','Aplainamento'],['encaixe','Encaixe'],['friso','Friso']])if(item[flag])add(dialog,'p',label+' solicitado');}add(dialog,'p','Estimativa recebida: '+money(row.publicQuote?.totalCents||0));
     const loadItems=core.closedLoadItems?.(row)||[];
     if(loadItems.length){add(dialog,'p','Prepare a carga lançando as medidas e quantidades reais das peças na calculadora.');for(const item of loadItems){const label=loadItems.length===1?'Preparar carga':'Preparar carga — '+item.name+' · '+item.volume+' m³';button(dialog,label,()=>{try{core.prepareLoad(row,item.index);dialog.close();}catch(error){errorBox(error);}},true);}}
     cancel(dialog,dialog);});view.dataset.crmRead='1';}
    if(row.contact.phone){const chat=add(card,'a','WhatsApp: '+row.contact.phone);chat.href='https://wa.me/'+encodeURIComponent(row.contact.phone);chat.target='_blank';chat.rel='noopener noreferrer';chat.dataset.crmRead='1';}
    if(row.status==='aberta'){add(card,'p',row.nextAction+' · '+(crmDate(row.nextDate)?row.nextDate.split('-').reverse().join('/'):'Data não informada'));if(crmOverdue(row))add(card,'p','Próximo contato atrasado','crm-late-text');}
    if(row.status==='perdida')add(card,'p','Perdida: '+CRM_LOSSES[row.loss?.reason]+(row.loss?.detail?' — '+row.loss.detail:''));
    if(row.document)add(card,'p','Documento vinculado: '+({pendente:'Orçamento',confirmado:'Pedido confirmado',entregue:'Entregue'}[row.document.status]||'Documento')+' · '+row.document.id.slice(0,8));
    else if(row.quoteSource)add(card,'p','Proposta anterior vinculada. Valor atualizado pelo cadastro; confira e guarde a nova revisão do orçamento.');
    else add(card,'p','Nenhum documento vinculado a este atendimento.');
    const deliveryDate=row.document?.deliveryDate||row.deliveryDate;
    if(crmDate(deliveryDate))add(card,'p','Previsão de entrega: '+deliveryDate.split('-').reverse().join('/'));
    const activity=row.lastActivity||state.histories?.[row.id]?.[0];
    if(activity){
     const block=add(card,'div',null,'crm-history crm-card-activity');
     add(block,'strong',CRM_ACTIVITY_LABELS[activity.type]||'Atendimento atualizado');
     if(activity.from&&activity.from!==activity.to)add(block,'p',CRM_STAGES[activity.from]+' → '+CRM_STAGES[activity.to]);
     add(block,'small',new Date(activity.at).toLocaleString('pt-BR')+' · '+activity.actorName);
    }
    if(entries.length)add(card,'p',hasConflict?'Alteração preservada — revisar conflito':'Pendente de sincronização','crm-pending');
    const actions=add(card,'div',null,'crm-actions');button(actions,'Histórico',()=>history(row.id));
    if(row.document){const open=button(actions,row.document.status==='pendente'?'Abrir orçamento':'Ver documento',()=>{try{core.openDocument(row.document.id);}catch(error){errorBox(error);}});open.disabled=!core.canReadOrders();}
    if(crmCompletedV963(row)){add(card,'p','Atendimento finalizado · Somente consulta','muted');continue;}
    if(hasConflict){button(actions,'Revisar',()=>conflict(row.id));continue;}
    const edit=button(actions,'Editar',()=>editor(row.id));edit.disabled=!writable;
    if(!row.document&&row.status==='aberta'&&row.stage==='enviado'){
     const link=button(actions,'Vincular documento',()=>linkDocument(row.id));link.disabled=!writable||!core.canReadOrders();
    }
    else if(!row.document&&row.status==='aberta'){if(row.quoteSource){const previous=button(actions,'Proposta anterior',()=>{try{core.openDocument(row.quoteSource.id);}catch(error){errorBox(error);}});previous.disabled=!core.canReadOrders();}const start=button(actions,row.quoteSource?'Revisar orçamento atualizado':'Preparar orçamento',()=>startBudget(row.id));start.disabled=!writable;const link=button(actions,'Vincular documento',()=>linkDocument(row.id));link.disabled=!writable||!core.canReadOrders();}
    if(row.document||row.quoteSource){const unlink=button(actions,'Desvincular documento',()=>{if(confirm('Desvincular apenas deste atendimento? O documento, as peças, os pagamentos, o estoque e o histórico serão preservados.')){try{command('unlink',row.id,{});if(store.snapshot().draft?.opportunityId===row.id)store.setDraft(null);}catch(error){errorBox(error);}}});unlink.disabled=!writable;}
    if(row.status==='perdida'){const reopenButton=button(actions,'Reabrir',()=>reopen(row.id));reopenButton.disabled=!writable;}
    else{const lose=button(actions,'Marcar perdida',()=>loss(row.id));lose.disabled=!writable;if(row.status==='aberta'){
     const select=field(card,'Mover etapa','select');for(const [key,title]of Object.entries(CRM_STAGES))select.add(new Option(title,key));select.value=row.stage;select.disabled=!writable;select.onchange=()=>{const next=select.value;select.value=row.stage;movement(row.id,next);};
    }}
   }
  board.scrollTop=cardScrollV957.list||0;
 }
 window.__smCRM={
  openOpportunity(id){
   const session=identity(),row=ensure().snapshot().rows.find(item=>item.id===id&&item.companyId===session.companyId);
   if(!session.read||!row)throw Error('Atendimento indisponível nesta sessão.');
   selectedCardV957=id;
   el('crmSearchV913').value=row.contact.name;el('crmOwnerV913').value='';el('crmStageV913').value='';el('crmSituationV913').value='all';el('crmOverdueV913').checked=false;
   abrirInicioDestinoV492('crmV913');render();
   setTimeout(()=>{if(identity().companyId===session.companyId&&identity().uid===session.uid)el('crmBoardV913').querySelector('[data-agenda-id="'+id+'"]')?.scrollIntoView({block:'nearest'});},0);
  },
  budgetDeliveryDate(){const draft=(store||(identity().read?ensure():null))?.snapshot().draft;if(!draft)return '';const date=rowFor(draft.opportunityId)?.deliveryDate||'';if(date&&!crmDate(date))throw Error('Confira a previsão de entrega ou deixe a data vazia para combinar depois.');return date;},
  renderBudgetDelivery(){const node=el('crmBudgetDelivery');if(!node)return;const date=this.budgetDeliveryDate();node.hidden=false;node.textContent=date?'Previsão de entrega: '+date.split('-').reverse().join('/'):'Entrega: a combinar';},
  onBudgetSaved(id,company){if(!store||company!==store.companyId)return;try{const draft=store.snapshot().draft;if(!draft)return;const document=core.documents().find(row=>row.id===id);if(!document)return;store.enqueue('link',draft.opportunityId,{documentId:id,localDocument:document});store.setDraft(null);this.renderBudgetDelivery();schedule();}catch(error){status('Orçamento salvo. O vínculo com o CRM precisa de revisão: '+error.message);}},
  onDocumentChanged(id,company){if(!store||company!==store.companyId)return;setTimeout(async()=>{try{await store.flush();await store.syncDocument(id);render();}catch(error){status('Documento preservado; atualização do CRM pendente. '+error.message);}},500);},
  onBusinessQueueChanged(){if(!store||!navigator.onLine)return;const pending=store.snapshot().pending;if(pending.some(entry=>!entry.blocked&&(entry.command.type!=='link'||!core.documentPending(entry.command.documentId))))schedule();},render,refresh,async refreshAgenda(){await ensure().refresh();},getStore:()=>ensure()
 };
 const previousQueue=salvarOfflineOps;salvarOfflineOps=function(rows){previousQueue(rows);try{window.__smCRM.onBusinessQueueChanged();}catch{}};
 el('crmBoardV913').addEventListener('focusout',()=>{if(renderQueued)setTimeout(render,0);});
 el('crmPublicSiteV915').onclick=()=>window.__smPublicQuoteSettings();
 el('crmNewV913').onclick=()=>{try{editor();}catch(error){errorBox(error);}};el('crmRefreshV913').onclick=refresh;el('crmRefreshV913').dataset.crmRead='1';
 el('crmCardPickerV957').onchange=()=>{selectedCardV957=el('crmCardPickerV957').value;render();};
 function changeCardV957(offset){const index=cardRowsV957.findIndex(row=>row.id===selectedCardV957),next=cardRowsV957[index+offset];if(next){selectedCardV957=next.id;render();}}
 el('crmCardPreviousV957').onclick=()=>changeCardV957(-1);el('crmCardNextV957').onclick=()=>changeCardV957(1);
 el('crmSearchV913').oninput=()=>{clearTimeout(searchTimer);searchTimer=setTimeout(render,120);};for(const id of ['crmOwnerV913','crmStageV913','crmSituationV913','crmOverdueV913'])el(id).onchange=render;
 new MutationObserver(()=>{if(active()){render();refresh();}}).observe(panel,{attributes:true,attributeFilter:['class']});
 window.addEventListener('online',()=>{if(store){schedule();if(active())refresh();}});window.addEventListener('focus',()=>{if(active())refresh();});setInterval(()=>{if(active()&&!document.querySelector('.crm-dialog[open]'))refresh();},60000);
 if(typeof window.matchMedia==='function')window.matchMedia('(max-width:900px)').addEventListener?.('change',()=>{if(active())render();});
 if(active()){render();refresh();}
}
setTimeout(mountCrmV913,0);
