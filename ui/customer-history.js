function mountCustomerHistoryV938(){
 const panel=document.getElementById('consultaClientesV938');if(!panel)return;
 const el=id=>document.getElementById(id),add=(p,tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;p.append(n);return n;},money=c=>c==null?'A conferir':(c/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}),button=(p,text,fn)=>{const b=add(p,'button',text,'btn btn-secondary');b.type='button';b.onclick=fn;return b;};
 const session=()=>({uid:authV456.currentUser?.uid||'',companyId:empresaV456,read:parent.__smEmployeeCan('clients'),role:JSON.stringify(parent.__smEmployeeMember?.()||{})});
 let bound='',context=null,rows=[],states={},work={},selected='',resultsExpanded=true,running=false,paused=false,version=0,finishedAt=0,resultLimit=25,historyLimit=40,freshness='empty',cacheKey='',hydratedKey='',booting=null,cacheWarning='';
 let searchTimer=null,searchSerial=0,linking=false;
 function cancelSearch(){if(searchTimer!==null)clearTimeout(searchTimer);searchTimer=null;searchSerial++;}
 const cache=createChCacheStorageV941();let viewMemo=null;
 const stamp=s=>JSON.stringify([s.uid,s.companyId,s.read,s.role]),active=()=>panel.classList.contains('active'),status=t=>el('chStatusV938').textContent=t;
 function reset(purge=false){
  cancelSearch();linking=false;
  const oldKey=cacheKey;if(purge&&oldKey)cache.delete(oldKey).catch(()=>{});
  version++;viewMemo=null;bound=stamp(session());context=null;rows=[];states={};work={};selected='';resultsExpanded=true;finishedAt=0;freshness='empty';cacheKey='';hydratedKey='';booting=null;running=false;paused=false;cacheWarning='';
  el('chRefreshV938').disabled=false;el('chRefreshV938').textContent='Consultar histórico';el('chPauseV938').hidden=true;
  el('chCustomerV938').replaceChildren();el('chResultsV938').replaceChildren();
 }
 async function request(body){
  const s=session();if(!s.read||!s.uid)throw Error('Entre com uma conta autorizada para consultar clientes.');if(!navigator.onLine)throw Error(context?'Sem conexão. A consulta guardada pode estar desatualizada.':'Conecte à internet para liberar a consulta guardada desta conta.');
  let response,result;try{
  response=await fetch('/.netlify/functions/company-customer-history',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+await authV456.currentUser.getIdToken()},body:JSON.stringify({...body,companyId:s.companyId}),signal:AbortSignal.timeout(25000)});result=await response.json();
  }catch(error){throw Error(['TimeoutError','AbortError'].includes(error.name)?'A consulta demorou para responder. Tente novamente.':'Não foi possível conectar ao servidor da consulta. Confira a conexão e tente novamente.');}
  if(stamp(session())!==stamp(s)){reset();throw Error('A sessão mudou. Reabra a consulta.');}
  if(!response.ok){if([401,403].includes(response.status)){reset(true);status(result.error||'Entre novamente para consultar.');}const error=Error(result.error||'Não foi possível consultar os registros.');error.status=response.status;throw error;}return result;
 }
 function complete(){return !!context&&context.sources.every(source=>states[source]?.complete);}
 function profiles(){let local=[];try{local=listaClientesV492();}catch{}return chProfilesV938(rows,local);}
 function identityText(c){return [c.telefone?'WhatsApp: '+c.telefone:'WhatsApp não cadastrado',c.documento?'CPF/CNPJ: '+c.documento:'CPF/CNPJ não cadastrado',c.cidade,c.virtual?'Contato antigo — sem cadastro':'Cadastro: '+c.id.slice(0,12),c.archived?'Cadastro arquivado':''].filter(Boolean).join(' · ');}
 function renderResults(){
  const host=el('chResultsV938');host.replaceChildren();const q=el('chSearchV938').value,all=profiles(),results=chSearchV938(all,q);
  if(!q.trim()){add(host,'p','Digite o nome, telefone ou documento do cliente.');return;}
  const chosen=all.find(c=>c.id===selected),compact=!resultsExpanded&&chosen;
  if(compact){button(host,'← Voltar aos clientes encontrados',()=>{resultsExpanded=true;renderResults();host.scrollIntoView({block:'start',behavior:'smooth'});});return;}
  else if(results.length)add(host,'p',results.length+' cliente(s) encontrado(s). Confira os dados para distinguir nomes iguais.');
  else if(running)add(host,'p','Buscando o cliente nos documentos. Aguarde a conclusão da consulta.');
  else if(!navigator.onLine)add(host,'p','Sem conexão. Nenhum cliente nesta cópia guardada; os documentos ainda precisam ser conferidos.');
  else if(!complete())add(host,'p',paused?'Consulta pausada. Toque em Continuar consulta para buscar nos documentos.':q.trim().length<3?'Digite pelo menos 3 caracteres ou toque em Consultar histórico.':'Os registros ainda não foram conferidos neste aparelho. A busca consultará os documentos do cliente.');
  else add(host,'p',freshness==='current'?'Nenhum cliente encontrado nos registros consultados. Confira o nome, telefone ou documento.':'Nenhum cliente nesta cópia guardada. A busca conferirá as novidades ao conectar.');
  for(const c of results.slice(0,resultLimit)){const b=button(host,c.nome,()=>{selected=c.id;resultsExpanded=false;historyLimit=40;render();host.scrollIntoView({block:'start',behavior:'smooth'});if(!running&&(freshness!=='current'||Date.now()-finishedAt>15000))refresh();});b.classList.add('ch-result');b.setAttribute('aria-pressed',String(c.id===selected));b.setAttribute('aria-controls','chCustomerV938');add(b,'small',identityText(c));}
  if(!compact&&results.length>resultLimit)button(host,'Mostrar mais clientes',()=>{resultLimit+=25;renderResults();});
 }
 function detail(record){
  const dialog=document.createElement('dialog');dialog.className='customer-history-dialog';add(dialog,'h3',CH_LABELS_V938[record.source]||'Registro');add(dialog,'p',record.contact?.name||'Cliente vinculado pelo documento');
  for(const [label,value]of [['Referência',record.reference||record.id],['Situação',chStatusLabelV943(record.source,record.status)],['Etapa',record.stage&&CRM_STAGES[record.stage]],[record.source==='returns'?'Valor do material devolvido':'Valor',record.source==='returns'?money(record.materialCents??record.amountCents):record.amountCents!=null?money(record.amountCents):''],['Data',chDateLabelV943(record.date)],['Criado em',record.createdAt?chTimestampLabelV943(record.createdAt):''],['Confirmado em',record.confirmedAt?chTimestampLabelV943(record.confirmedAt):''],['Entregue em',record.deliveredAt?chTimestampLabelV943(record.deliveredAt):''],['Entrega prevista',chDateLabelV943(record.deliveryDate)],['Assinatura',record.signedAt?chTimestampLabelV943(record.signedAt)+' · '+(record.signedName||''):''],['Interesse',record.interest],['Responsável',record.assignee],['Próxima ação',record.nextAction],['Data da próxima ação',chDateLabelV943(record.nextDate)],['Observações',record.notes],['Motivo da perda',record.loss?.detail||record.loss?.reason]])if(value)add(dialog,'p',label+': '+value);
  for(const payment of record.settlement?.payments||[])add(dialog,'p',(payment.voidedAt?'Recebimento estornado':'Pagamento registrado')+' · '+chDateLabelV943(payment.date)+' · '+money(payment.amountCents));
  if(record.source==='returns'){
   add(dialog,'p','Motivo: '+record.reason);if(record.servicesCents)add(dialog,'p','Serviços devolvidos: '+money(record.servicesCents));
   if(record.financialPolicy===976||record.materialCents!=null){
    add(dialog,'p','Abatimento da dívida registrado: '+money(record.debtReductionCents||0));
    add(dialog,'p','Crédito registrado para acerto: '+money(record.amountCents||0));
    add(dialog,'p','A devolução abate o saldo em aberto e gera crédito apenas sobre o valor já pago. Este comprovante registra o material devolvido. Consulte os acertos para conferir crédito usado ou dinheiro devolvido.');
   }else{
    add(dialog,'p','Reserva de crédito no registro anterior: '+money(record.amountCents));
    add(dialog,'p','O crédito atual depende dos recebimentos registrados no documento original. Este comprovante registra o material devolvido. Consulte os acertos para conferir crédito usado ou dinheiro devolvido.');
   }
   if(window.__smCreditV978&&record.parents?.[0])button(dialog,'Crédito / devolver dinheiro',()=>{const parentKey=record.parents[0],at=parentKey.indexOf(':');dialog.close();window.__smCreditV978.open({kind:parentKey.startsWith('orders:')?'order':'load',sourceId:parentKey.slice(at+1)});});
   if(record.pickupCents)add(dialog,'p','Coleta informada: '+money(record.pickupCents)+' · sem baixa automática no caixa');
   for(const line of record.lines){add(dialog,'p',line.description+' · '+Number(line.quantity).toLocaleString('pt-BR',{maximumFractionDigits:6})+' '+line.unit+' · '+({available:'Estoque disponível',inspection:'Em avaliação',damaged:'Danificado'})[line.condition]+(line.debtReductionCents!=null?' · Abatimento '+money(line.debtReductionCents):'')+' · Crédito '+money(line.creditCents));}
  }
  if(['logPurchases','logLabour'].includes(record.source)){
   const decimal=v=>typeof v==='number'&&Number.isFinite(v)?v.toLocaleString('pt-BR',{maximumFractionDigits:4}):'A conferir';
   add(dialog,'p','Total: '+decimal(record.totalQuantity)+' tora(s) · '+decimal(record.totalVolume)+' m³');
   if(record.source==='logPurchases')for(const [label,value,included]of [['Frete',record.freightCents,record.freightIncluded],['Outras despesas',record.otherCents,record.otherIncluded]])if(value!=null)add(dialog,'p',label+': '+money(value)+(included?' · Já incluído no preço':' · Acrescentado ao custo'));
   for(const line of record.lines){
    const block=add(dialog,'div',null,'ch-record');add(block,'strong',line.especie||'Espécie não informada');
    add(block,'p',decimal(line.quantidade)+' tora(s) · Diâmetro '+decimal(line.diametro)+' cm · Comprimento '+decimal(line.comprimento)+' m');
    if(record.source==='logPurchases')add(block,'p',decimal(line.volume)+' m³ · '+money(line.unitCents)+'/m³ · Valor '+money(line.amountCents));
    else add(block,'p','Mão de obra: '+money(Number.isFinite(line.precoMaoObra)?Math.round(line.precoMaoObra*100):null)+'/m³');
    if(line.formula)add(block,'p','Cálculo: '+(line.formula==='cilindrica'?'Cilíndrico':line.formula==='diametro_quadrado'?'Diâmetro ao quadrado':'A conferir'));
   }
  }
  if(record.source==='orders')button(dialog,'Abrir pedido / orçamento',()=>{try{window.__smCrmCoreV913.openDocument(record.id);dialog.close();}catch(e){add(dialog,'p',e.message);}});
  if(record.source==='loads')button(dialog,'Abrir carregamento',()=>{abrirInicioDestinoV492('carregamentos');window.abrirCarregamentoV408?.(record.id);dialog.close();});
  button(dialog,'Fechar',()=>dialog.close());dialog.onclose=()=>dialog.remove();document.body.append(dialog);dialog.showModal();
 }
 async function bind(record,client,activeLink=true,selectClient=false){
  if(client.virtual)return;if(linking||running){status('Aguarde a consulta ou confirmação em andamento.');return;}
  if(!confirm((activeLink?'Confirmar que este registro pertence a ':'Retirar a associação de consulta com ')+client.nome+'?\n'+identityText(client)+(record.contact?.phone?'\nTelefone no registro antigo: '+record.contact.phone:'')+'\nCliente no documento: '+(record.contact?.name||'Não informado')+'\nRegistro: '+(record.reference||record.id)+' · '+(record.date?chDateLabelV943(record.date):'')+(record.amountCents!=null?' · '+money(record.amountCents):'')+'\nIsto vincula a consulta; não registra outra venda nem outro pagamento.'))return;
  const binding=stamp(session());linking=true;el('chRefreshV938').disabled=true;
  try{
   const old=rows.find(r=>r.source==='links'&&r.targetKey===record.key),result=await request({action:'link',source:record.source,recordId:record.id,clientId:client.id,revision:old?.revision||0,active:activeLink});
   rows=rows.filter(r=>r.key!==result.row.key);rows.push(result.row);if(selectClient){selected=client.id;resultsExpanded=false;}status('Vínculo da consulta atualizado. O documento original foi preservado.');
  }catch(error){if(stamp(session())===binding)status(error.message);}finally{if(stamp(session())===binding){linking=false;el('chRefreshV938').disabled=running;render();}}
 }
 function recordCard(host,r,client,possible=false,profileChoices=null){
  const card=add(host,'article',null,'ch-record'+(possible?' ch-review':''));add(card,'strong',CH_LABELS_V938[r.source]||r.source);
  add(card,'p',[r.reference||r.interest||r.description||r.id.slice(0,12),chStatusLabelV943(r.source,r.status),r.stage&&CRM_STAGES[r.stage],(r.date||r.deliveryDate?chDateLabelV943(r.date||r.deliveryDate):'')|| (r.at?chTimestampLabelV943(r.at,true):''),r.amountCents!=null?money(r.amountCents):''].filter(Boolean).join(' · '));
  if(r.source==='loads')add(card,'p',r.rows.length+' linha(s) na carga');
  if(r.source==='deliveries'&&r.signedAt)add(card,'p','Entrega assinada por '+(r.signedName||'recebedor')+' · '+chTimestampLabelV943(r.signedAt));
  if(r.nextAction)add(card,'p',r.nextAction+(r.nextDate?' · '+chDateLabelV943(r.nextDate):''));
  if(possible)add(card,'p','Cliente no registro: '+(r.contact?.name||'Não informado')+' · WhatsApp: '+(r.contact?.phone||'Não cadastrado')+(r.contact?.document?' · CPF/CNPJ: '+r.contact.document:''));
  add(card,'small',r.match.reason);const actions=add(card,'div',null,'ch-actions');button(actions,'Ver detalhes',()=>detail(r));
  if(client.virtual&&possible&&context?.writable.includes(r.source)&&r.source!=='loads'){
   const targets=(profileChoices||profiles()).filter(c=>!c.virtual&&!c.archived),chooser=add(actions,'details');chooser.style.cssText='width:100%;flex-basis:100%;min-width:0';add(chooser,'summary','Vincular ao cadastro existente');
   add(chooser,'p','Escolha o cadastro correto para este documento. O nome antigo e os pagamentos serão preservados.');
   const select=add(chooser,'select');select.setAttribute('aria-label','Cadastro correto para este registro');select.dataset.historyWrite='1';select.style.cssText='display:block;width:100%;box-sizing:border-box;margin:12px 0';
   select.add(new Option('Selecione o cadastro existente',''));for(const target of targets)select.add(new Option(target.nome+' · '+(target.telefone||target.documento||'Sem telefone/documento'),target.id));
   const choose=button(chooser,'Confirmar vínculo deste registro',async()=>{const target=profiles().find(c=>c.id===select.value&&!c.virtual&&!c.archived);if(!target){status('Selecione um cadastro existente.');return;}if(running||!complete()){status('Aguarde a conclusão da consulta antes de confirmar vínculos.');return;}choose.disabled=true;try{await bind(r,target,true,true);}finally{choose.disabled=false;}});choose.dataset.historyWrite='1';choose.style.cssText='width:100%;white-space:normal';choose.disabled=running||!complete();
   if(!targets.length)add(chooser,'p','Cadastre o cliente correto em Clientes para confirmar o vínculo.');
  }
  if(!client.virtual&&context?.writable.includes(r.source)&&r.source!=='loads'){
   if(possible){const b=button(actions,'Confirmar cliente deste registro',()=>bind(r,client));b.dataset.historyWrite='1';b.disabled=running;}
   const link=rows.find(l=>l.source==='links'&&l.active&&l.targetKey===r.key&&l.clientId===client.id);if(link){const b=button(actions,'Retirar vínculo da consulta',()=>bind(r,client,false));b.dataset.historyWrite='1';b.disabled=running;}
  }
 }
 function render(){
  if(stamp(session())!==bound){reset();return;}renderResults();const host=el('chCustomerV938');host.replaceChildren();const allProfiles=profiles(),client=allProfiles.find(c=>c.id===selected);if(!client)return;
  const card=add(host,'div',null,'card');add(card,'h2',client.nome);add(card,'p',identityText(client));const address=[client.logradouro,client.numero,client.complemento,client.bairro,client.cidade,client.uf,client.cep].filter(Boolean).join(' · ');if(address)add(card,'p','Endereço: '+address);if(client.enderecoEntrega)add(card,'p','Endereço de entrega: '+client.enderecoEntrega);if(client.email)add(card,'p','E-mail: '+client.email);if(client.observacoes)add(card,'p',client.observacoes);
  const viewKey=JSON.stringify([client.id,client.nome,client.telefone,client.documento,crmToday(),complete(),context?.finance===true]);
  if(!viewMemo||viewMemo.rows!==rows||viewMemo.key!==viewKey)viewMemo={rows,key:viewKey,value:chClientViewV938(rows,client,{complete:complete(),finance:context?.finance===true})};
  const view=viewMemo.value;
  if(!complete())add(card,'p','Consulta parcial: os totais e o histórico ainda podem mudar. Continue a consulta para conferir todos os registros.','ch-review');
  if(!running&&!complete())add(card,'p','A consulta ainda não terminou. Use Continuar consulta para tentar novamente.','ch-review');
  if(complete()&&freshness!=='current')add(card,'p',freshness==='checking'?'Mostrando a consulta guardada enquanto conferimos as novidades.':'Dados da última consulta, ainda não conferidos com o servidor.','ch-review');
  if(finishedAt)add(card,'p','Consultado em '+chTimestampLabelV943(finishedAt)+'. Use Atualizar para conferir novas alterações.');
  let reviewPanel=null;
  if(view.possible.length){
   const notice=add(card,'div',null,'ch-record ch-review');
   add(notice,'strong','Há registros antigos para conferir');
   add(notice,'p','Encontramos '+view.possible.length+' registro(s) com nome ou telefone semelhante. Confirme os que pertencem a este cliente para incluir as compras, vendas e pagamentos já registrados.');
   if(view.unlinkedFinancialCount)add(notice,'p','Os saldos mostram somente vínculos confirmados. Um valor zerado não significa que este cliente nunca comprou ou pagou.');
   button(notice,'Conferir histórico antigo ('+view.possible.length+')',()=>{if(reviewPanel){reviewPanel.open=true;reviewPanel.scrollIntoView({block:'start',behavior:'smooth'});}});
  }
  if(view.summary){
   const grid=add(card,'div',null,'ch-stats');for(const [label,value]of [['Recebido registrado',view.summary.paidCents],['Saldo a receber',view.summary.receivableCents],['Desse saldo, em atraso',view.summary.overdueCents],['Saldo a pagar',view.summary.payableCents],...(view.summary.creditCents!=null?[['Crédito de devoluções (para acerto)',view.summary.creditCents]]:[]),...(view.accounts.some(a=>a.type==='purchase')?[['Pago registrado',view.summary.outgoingPaidCents],['Do saldo a pagar, em atraso',view.summary.payableOverdueCents]]:[])]){const stat=add(grid,'div',label,'ch-stat');add(stat,'strong',!complete()?'Carregando':!view.accounts.length&&view.unlinkedFinancialCount?'A conferir':money(value));}
   if(view.summary.unknownCount)add(card,'p',view.summary.unknownCount+' conta(s) precisam de conferência e não entraram nos saldos.','ch-review');
   const accounts=add(card,'details');add(accounts,'summary',complete()?'Pagamentos, parcelas e saldos ('+view.accounts.length+')':'Carregando pagamentos, parcelas e saldos…');
   for(const account of view.accounts){const block=add(accounts,'div',null,'ch-record');add(block,'strong',(account.type==='purchase'?'Conta a pagar':'Venda')+' · '+money(account.amountCents));if(account.returnedCents)add(block,'p','Devoluções: '+money(account.returnedCents)+' · Crédito: '+money(account.creditCents||0));add(block,'p',account.issue||(account.type==='purchase'?'Pago: ':'Recebido: ')+money(account.paidCents)+' · Saldo: '+money(account.balanceCents)+' · Em atraso: '+money(account.overdueCents));if(account.creditAppliedCents)add(block,'p','Crédito usado como pagamento: '+money(account.creditAppliedCents));for(const p of account.installments||[])add(block,'p','Parcela '+p.number+' · '+chDateLabelV943(p.dueDate)+' · Saldo '+money(p.remaining));for(const p of account.payments)add(block,'p',(p.voidedAt?'Estornado':'Pago')+' · '+chDateLabelV943(p.date)+' · '+money(p.amountCents));}
  }else add(card,'p','O histórico financeiro segue as permissões da conta. Esta conta pode consultar os registros operacionais liberados.');
  const filter=add(card,'select');filter.setAttribute('aria-label','Tipo de registro');filter.add(new Option('Todos os registros',''));for(const [key,label]of Object.entries(CH_LABELS_V938))filter.add(new Option(label,key));const history=add(card,'div');
  function paintHistory(){history.replaceChildren();const list=view.confirmed.filter(r=>!filter.value||r.source===filter.value);add(history,'h3',complete()?'Histórico confirmado ('+list.length+')':list.length?'Histórico parcial ('+list.length+')':'Carregando histórico…');for(const r of list.slice(0,historyLimit))recordCard(history,r,client,false,allProfiles);if(list.length>historyLimit)button(history,'Mostrar mais registros',()=>{historyLimit+=40;paintHistory();});if(!list.length)add(history,'p',complete()?'Nenhum registro confirmado nesta consulta.':'Os registros aparecerão quando a consulta for conferida.');}
  filter.onchange=()=>{historyLimit=40;paintHistory();};paintHistory();
  if(client.virtual)add(card,'p','Este é um contato antigo dos documentos. Em Registros para conferir, use Vincular ao cadastro existente; não crie outro cadastro se o cliente já existe.');
  if(view.possible.length){const review=add(card,'details');reviewPanel=review;add(review,'summary','Registros para conferir ('+view.possible.length+')');add(review,'p','Estes registros têm nome ou contato semelhante, mas não possuem vínculo seguro com este cadastro. Não entram nos saldos.');for(const r of view.possible.slice(0,historyLimit))recordCard(review,r,client,true,allProfiles);if(view.possible.length>historyLimit)button(review,'Mostrar mais para conferir',()=>{historyLimit+=40;render();});}
 }
 async function authorize(){
  if(booting)return booting;
  const ticket=version,s=session();
  const job=(async()=>{
   const next=await request({action:'context'});if(ticket!==version)return;
   if(context&&next.fingerprint!==context.fingerprint){rows=[];states={};work={};finishedAt=0;selected='';}
   context=next;cacheKey=chCacheKeyV941(s,context);
   if(hydratedKey!==cacheKey){
    const key=cacheKey;hydratedKey=key;
    try{
     let snapshot=await cache.get(key),migrated=false;if(ticket!==version||key!==cacheKey)return;
     if(!snapshot)for(const alias of context.cacheAliases||[]){
      const legacyContext={...context,...alias},old=await cache.get(chCacheKeyV941(s,legacyContext));if(ticket!==version||key!==cacheKey)return;
      if(chCacheValidV941(old,s,legacyContext)){snapshot={...old,fingerprint:context.fingerprint};migrated=true;break;}
     }
     if(chCacheValidV941(snapshot,s,context)||migrated){
      rows=snapshot.rows;states={...snapshot.states};finishedAt=snapshot.syncedAt;freshness='cached';
      if(context.creditsProjection===978&&snapshot.creditsProjection!==978){rows=rows.filter(row=>row.source!=='receipts');delete states.receipts;}
      if(context.returnsProjection===977&&snapshot.returnsProjection!==977&&context.sources.includes('returns')){
       rows=rows.filter(row=>row.source!=='returns');delete states.returns;
      }
     }
     else if(snapshot)await cache.delete(key);
    }catch(error){cacheWarning='Não foi possível guardar a consulta neste aparelho.';}
   }
   try{render();}catch(error){if(freshness!=='cached')throw error;await cache.delete(cacheKey).catch(()=>{});rows=[];states={};finishedAt=0;freshness='empty';render();}
   if(!running){status(complete()?'Consulta guardada disponível. Escolha o cliente para conferir somente as novidades.':'Digite o nome do cliente. A primeira consulta busca os documentos e prepara os registros neste aparelho.');el('chRefreshV938').textContent=complete()?'Atualizar novidades':'Consultar histórico';queueSearch();}
  })();
  booting=job;try{return await job;}finally{if(booting===job)booting=null;}
 }
 function checkRun(run){
  if(run!==version){const error=Error('A sessão mudou.');error.cancelled=true;throw error;}
  if(paused){const error=Error('Consulta pausada. Os dados guardados foram preservados.');error.paused=true;throw error;}
 }
 async function deltaRequest(body){try{return await request(body);}catch(error){if(error.status===400)return {resetRequired:true,reason:'invalid-checkpoint'};throw error;}}
 async function readSource(source,run){
  let previous=states[source]?.complete?{rows:rows.filter(row=>row.source===source),...states[source]}:null;
  if(previous?.checkpoint){
   status('Verificando novidades de '+(CH_LABELS_V938[source]||'vínculos')+'…');
   const delta=await deltaRequest({action:'delta',source,checkpoint:previous.checkpoint,knownCount:previous.seenIds.length});checkRun(run);
   if(!delta.resetRequired&&delta.fingerprint!==context.fingerprint)throw Error('As permissões mudaram. Consulte novamente.');
   if(!delta.resetRequired){try{return {...chMergeDeltaV941(source,previous,delta),unchanged:delta.rows.length===0&&delta.removedIds.length===0};}catch(error){if(!error.resetRequired)throw error;}}
  }
  for(let attempt=0;attempt<2;attempt++){
   const stage=work[source]||(work[source]={rows:[],seenIds:[],cursor:null,checkpoint:null,pagesDone:false});
   status((finishedAt?'Conferindo a cópia de ':'Preparando a primeira consulta de ')+(CH_LABELS_V938[source]||'vínculos')+'…');
   while(!stage.pagesDone){
    checkRun(run);
    const page=await request({action:'page',source,cursor:stage.cursor});checkRun(run);
    if(page.fingerprint!==context.fingerprint)throw Error('As permissões mudaram. Consulte novamente.');
    if(!stage.cursor)stage.checkpoint=page.baselineCheckpoint||null;
    stage.rows.push(...page.rows);stage.seenIds.push(...(page.seenIds||page.rows.map(row=>row.id)));stage.cursor=page.nextCursor;stage.pagesDone=!page.nextCursor;
   }
   const baseline={rows:[...new Map(stage.rows.map(row=>[row.id,row])).values()],seenIds:[...new Set(stage.seenIds)]};
   if(!stage.checkpoint){delete work[source];return {rows:baseline.rows,state:{complete:true,checkpoint:null,seenIds:baseline.seenIds}};}
   const delta=await deltaRequest({action:'delta',source,checkpoint:stage.checkpoint,knownCount:baseline.seenIds.length});checkRun(run);
   if(!delta.resetRequired&&delta.fingerprint!==context.fingerprint)throw Error('As permissões mudaram. Consulte novamente.');
   if(!delta.resetRequired){
    try{const result=chMergeDeltaV941(source,baseline,delta);delete work[source];return result;}catch(error){if(!error.resetRequired)throw error;}
   }
   delete work[source];
  }
  throw Error('Não foi possível concluir a conferência desta área. A cópia anterior foi preservada.');
 }
 async function refresh(){
  cancelSearch();
  if(linking){status('Aguarde a confirmação do vínculo antes de atualizar.');return;}if(running)return;if(booting){await booting.catch(()=>{});if(running)return;}if(stamp(session())!==bound)reset();const run=++version;running=true;paused=false;el('chPauseV938').hidden=false;el('chRefreshV938').disabled=true;
  try{
   await authorize();checkRun(run);freshness='checking';render();
   for(const source of context.sources){
    checkRun(run);const next=await readSource(source,run);checkRun(run);
    if(!next.unchanged)rows=[...rows.filter(row=>row.source!==source),...next.rows];states[source]=next.state;if(!next.unchanged)render();
   }
   finishedAt=Date.now();freshness='current';render();
   const saved={version:CH_CACHE_VERSION_V941,creditsProjection:context.creditsProjection||null,returnsProjection:context.returnsProjection||null,companyId:session().companyId,uid:session().uid,fingerprint:context.fingerprint,rows,states,syncedAt:finishedAt};
   try{const key=cacheKey;checkRun(run);await cache.set(key,saved);checkRun(run);}catch(error){if(error.cancelled||error.paused)throw error;cacheWarning='Não foi possível guardar a consulta neste aparelho.';}
   status('Consulta atualizada.'+(context.sources.every(source=>states[source].checkpoint)?' Nas próximas pesquisas, serão conferidas somente as novidades.':' Algumas áreas precisam de conferência completa ao atualizar.')+(cacheWarning?' '+cacheWarning:''));
  }catch(error){
   if(run===version){freshness=complete()?'cached':'empty';status(error.message+(complete()?' A consulta guardada pode estar desatualizada.':' A consulta ainda está incompleta.'));}
  }finally{
   if(run===version){running=false;el('chPauseV938').hidden=true;el('chRefreshV938').disabled=false;el('chRefreshV938').textContent=complete()?'Atualizar novidades':'Continuar consulta';render();}
  }
 }
 function searchWhenNeeded(){
  if(!el('chSearchV938').value.trim()||!active()||running||paused||linking)return;
  if(!navigator.onLine){status('Sem conexão. A busca mostra apenas os registros já guardados neste aparelho.');return;}
  if(!complete()||freshness!=='current'||Date.now()-finishedAt>15000)return refresh();
 }
 function queueSearch(){
  cancelSearch();
  const query=el('chSearchV938').value.trim(),ticket=searchSerial,binding=stamp(session());
  if(query.length<3||running||paused||complete()&&freshness==='current'&&Date.now()-finishedAt<=15000)return;
  searchTimer=setTimeout(()=>{searchTimer=null;if(ticket!==searchSerial||stamp(session())!==binding||el('chSearchV938').value.trim()!==query)return;return searchWhenNeeded();},400);
 }
 el('chSearchV938').oninput=()=>{resultLimit=25;resultsExpanded=true;renderResults();queueSearch();};
 el('chSearchV938').onkeydown=event=>{if(event.key==='Enter'){event.preventDefault();cancelSearch();if(el('chSearchV938').value.trim())refresh();}};
 el('chRefreshV938').onclick=refresh;
 el('chPauseV938').onclick=()=>{paused=true;status('Consulta pausada. Os dados guardados foram preservados.');};
 reset();
 new MutationObserver(()=>{if(!active())return;if(stamp(session())!==bound)reset();render();if(!running)authorize().catch(error=>status(error.message));}).observe(panel,{attributes:true,attributeFilter:['class']});
 setInterval(()=>{if(stamp(session())!==bound)reset();},2000);
 window.addEventListener('offline',()=>{freshness=complete()?'cached':'empty';render();status('Sem conexão. Os registros desta consulta podem estar desatualizados.');});
 window.__smCustomerHistoryV938={refresh,render,open:authorize,snapshot:()=>({rows,context,done:Object.keys(states).filter(source=>states[source].complete),states,selected,finishedAt,freshness,running})};
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mountCustomerHistoryV938,{once:true});else mountCustomerHistoryV938();
