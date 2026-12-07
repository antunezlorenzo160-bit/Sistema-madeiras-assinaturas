function mountCustomerHistoryV938(){
 const panel=document.getElementById('consultaClientesV938');if(!panel)return;
 const el=id=>document.getElementById(id),add=(p,tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;p.append(n);return n;},money=c=>c==null?'A conferir':(c/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}),button=(p,text,fn)=>{const b=add(p,'button',text,'btn btn-secondary');b.type='button';b.onclick=fn;return b;};
 const session=()=>({uid:authV456.currentUser?.uid||'',companyId:empresaV456,read:parent.__smEmployeeCan('clients'),role:JSON.stringify(parent.__smEmployeeMember?.()||{})});
 let bound='',context=null,rows=[],done=[],cursor={},selected='',running=false,paused=false,version=0,finishedAt=0,resultLimit=25,historyLimit=40;
 const stamp=s=>JSON.stringify([s.uid,s.companyId,s.read,s.role]),active=()=>panel.classList.contains('active'),status=t=>el('chStatusV938').textContent=t;
 function reset(){version++;bound=stamp(session());context=null;rows=[];done=[];cursor={};selected='';finishedAt=0;el('chCustomerV938').replaceChildren();el('chResultsV938').replaceChildren();}
 async function request(body){
  const s=session();if(!s.read||!s.uid||!navigator.onLine)throw Error('Sem conexão. A consulta disponível neste aparelho pode estar desatualizada.');
  const response=await fetch('/.netlify/functions/company-customer-history',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+await authV456.currentUser.getIdToken()},body:JSON.stringify({...body,companyId:s.companyId}),signal:AbortSignal.timeout(25000)}),result=await response.json();
  if(stamp(session())!==stamp(s)){reset();throw Error('A sessão mudou. Reabra a consulta.');}
  if(!response.ok){if([401,403].includes(response.status)){reset();}throw Error(result.error||'Não foi possível consultar os registros.');}return result;
 }
 function complete(){return !!context&&context.sources.every(s=>done.includes(s));}
 function profiles(){let local=[];try{local=listaClientesV492();}catch{}return chProfilesV938(rows,local);}
 function identityText(c){return [c.telefone?'WhatsApp: '+c.telefone:'WhatsApp não cadastrado',c.documento?'CPF/CNPJ: '+c.documento:'CPF/CNPJ não cadastrado',c.cidade,c.virtual?'Contato antigo — sem cadastro':'Cadastro: '+c.id.slice(0,12),c.archived?'Cadastro arquivado':''].filter(Boolean).join(' · ');}
 function renderResults(){
  const host=el('chResultsV938');host.replaceChildren();const q=el('chSearchV938').value,all=profiles(),results=chSearchV938(all,q);
  if(!q.trim()){add(host,'p','Digite o nome, telefone ou documento do cliente.');return;}
  add(host,'p',results.length+' cliente(s) encontrado(s). Confira os dados para distinguir nomes iguais.');
  for(const c of results.slice(0,resultLimit)){const b=button(host,c.nome,()=>{selected=c.id;historyLimit=40;render();});b.classList.add('ch-result');b.setAttribute('aria-pressed',String(c.id===selected));add(b,'small',identityText(c));}
  if(results.length>resultLimit)button(host,'Mostrar mais clientes',()=>{resultLimit+=25;renderResults();});
 }
 function detail(record){
  const dialog=document.createElement('dialog');dialog.className='customer-history-dialog';add(dialog,'h3',CH_LABELS_V938[record.source]||'Registro');add(dialog,'p',record.contact?.name||'Cliente vinculado pelo documento');
  for(const [label,value]of [['Referência',record.reference||record.id],['Situação',record.status],['Etapa',record.stage&&CRM_STAGES[record.stage]],['Valor',record.amountCents!=null?money(record.amountCents):''],['Data',record.date],['Criado em',record.createdAt?new Date(record.createdAt).toLocaleString('pt-BR'):''],['Confirmado em',record.confirmedAt?new Date(record.confirmedAt).toLocaleString('pt-BR'):''],['Entregue em',record.deliveredAt?new Date(record.deliveredAt).toLocaleString('pt-BR'):''],['Entrega prevista',record.deliveryDate],['Assinatura',record.signedAt?new Date(record.signedAt).toLocaleString('pt-BR')+' · '+(record.signedName||''):''],['Interesse',record.interest],['Responsável',record.assignee],['Próxima ação',record.nextAction],['Data da próxima ação',record.nextDate],['Observações',record.notes],['Motivo da perda',record.loss?.detail||record.loss?.reason]])if(value)add(dialog,'p',label+': '+value);
  for(const payment of record.settlement?.payments||[])add(dialog,'p',(payment.voidedAt?'Recebimento estornado':'Pagamento registrado')+' · '+payment.date+' · '+money(payment.amountCents));
  if(record.source==='orders')button(dialog,'Abrir pedido / orçamento',()=>{try{window.__smCrmCoreV913.openDocument(record.id);dialog.close();}catch(e){add(dialog,'p',e.message);}});
  if(record.source==='crm')button(dialog,'Histórico do atendimento',()=>{dialog.close();window.__smCRM?.openHistory?.(record.id);});
  if(record.source==='loads')button(dialog,'Abrir carregamento',()=>{abrirInicioDestinoV492('carregamentos');window.abrirCarregamentoV408?.(record.id);dialog.close();});
  button(dialog,'Fechar',()=>dialog.close());dialog.onclose=()=>dialog.remove();document.body.append(dialog);dialog.showModal();
 }
 async function bind(record,client,activeLink=true){
  if(client.virtual)return;
  if(!confirm((activeLink?'Confirmar que este registro pertence a ':'Retirar a associação de consulta com ')+client.nome+'?\n'+identityText(client)+(record.contact?.phone?'\nTelefone no registro antigo: '+record.contact.phone:'')+'\nIsto vincula a consulta; não registra outra venda nem outro pagamento.'))return;
  try{
   const old=rows.find(r=>r.source==='links'&&r.targetKey===record.key),result=await request({action:'link',source:record.source,recordId:record.id,clientId:client.id,revision:old?.revision||0,active:activeLink});
   rows=rows.filter(r=>r.key!==result.row.key);rows.push(result.row);render();status('Vínculo da consulta atualizado. O documento original foi preservado.');
  }catch(error){status(error.message);}
 }
 function recordCard(host,r,client,possible=false){
  const card=add(host,'article',null,'ch-record'+(possible?' ch-review':''));add(card,'strong',CH_LABELS_V938[r.source]||r.source);
  add(card,'p',[r.reference||r.interest||r.description||r.id.slice(0,12),r.status,r.stage&&CRM_STAGES[r.stage],r.date||r.deliveryDate|| (r.at?new Date(r.at).toLocaleDateString('pt-BR'):''),r.amountCents!=null?money(r.amountCents):''].filter(Boolean).join(' · '));
  if(r.source==='loads')add(card,'p',r.rows.length+' linha(s) na carga');
  if(r.source==='deliveries'&&r.signedAt)add(card,'p','Entrega assinada por '+(r.signedName||'recebedor')+' · '+new Date(r.signedAt).toLocaleString('pt-BR'));
  if(r.nextAction)add(card,'p',r.nextAction+(r.nextDate?' · '+r.nextDate:''));
  if(possible)add(card,'p','Cliente no registro: '+(r.contact?.name||'Não informado')+' · WhatsApp: '+(r.contact?.phone||'Não cadastrado')+(r.contact?.document?' · CPF/CNPJ: '+r.contact.document:''));
  add(card,'small',r.match.reason);const actions=add(card,'div',null,'ch-actions');button(actions,'Ver detalhes',()=>detail(r));
  if(!client.virtual&&context?.writable.includes(r.source)&&r.source!=='loads'){
   if(possible){const b=button(actions,'Confirmar cliente deste registro',()=>bind(r,client));b.dataset.historyWrite='1';}
   const link=rows.find(l=>l.source==='links'&&l.active&&l.targetKey===r.key&&l.clientId===client.id);if(link){const b=button(actions,'Retirar vínculo da consulta',()=>bind(r,client,false));b.dataset.historyWrite='1';}
  }
 }
 function render(){
  if(stamp(session())!==bound){reset();return;}renderResults();const host=el('chCustomerV938');host.replaceChildren();const client=profiles().find(c=>c.id===selected);if(!client)return;
  const card=add(host,'div',null,'card');add(card,'h2',client.nome);add(card,'p',identityText(client));const address=[client.logradouro,client.numero,client.complemento,client.bairro,client.cidade,client.uf,client.cep].filter(Boolean).join(' · ');if(address)add(card,'p','Endereço: '+address);if(client.enderecoEntrega)add(card,'p','Endereço de entrega: '+client.enderecoEntrega);if(client.email)add(card,'p','E-mail: '+client.email);if(client.observacoes)add(card,'p',client.observacoes);
  const view=chClientViewV938(rows,client,{complete:complete(),finance:context?.finance===true});
  if(!complete())add(card,'p','Consulta parcial: os totais e o histórico ainda podem mudar. Continue a consulta para conferir todos os registros.','ch-review');
  if(finishedAt)add(card,'p','Consultado em '+new Date(finishedAt).toLocaleString('pt-BR')+'. Use Atualizar para conferir novas alterações.');
  let reviewPanel=null;
  if(view.possible.length){
   const notice=add(card,'div',null,'ch-record ch-review');
   add(notice,'strong','Há registros antigos para conferir');
   add(notice,'p','Encontramos '+view.possible.length+' registro(s) com nome ou telefone semelhante. Confirme os que pertencem a este cliente para incluir a venda e os pagamentos já registrados.');
   if(view.unlinkedFinancialCount)add(notice,'p','Os saldos mostram somente vínculos confirmados. Um valor zerado não significa que este cliente nunca comprou ou pagou.');
   button(notice,'Conferir histórico antigo ('+view.possible.length+')',()=>{if(reviewPanel){reviewPanel.open=true;reviewPanel.scrollIntoView({block:'start',behavior:'smooth'});}});
  }
  if(view.summary){
   const grid=add(card,'div',null,'ch-stats');for(const [label,value]of [['Recebido registrado',view.summary.paidCents],['Saldo a receber',view.summary.receivableCents],['Desse saldo, em atraso',view.summary.overdueCents],['Contas a pagar a este cliente',view.summary.payableCents]]){const stat=add(grid,'div',label,'ch-stat');add(stat,'strong',!view.accounts.length&&view.unlinkedFinancialCount?'A conferir':money(value));}
   if(view.summary.unknownCount)add(card,'p',view.summary.unknownCount+' conta(s) precisam de conferência e não entraram nos saldos.','ch-review');
   const accounts=add(card,'details');add(accounts,'summary','Pagamentos, parcelas e saldos ('+view.accounts.length+')');
   for(const account of view.accounts){const block=add(accounts,'div',null,'ch-record');add(block,'strong',(account.type==='purchase'?'Conta a pagar':'Venda')+' · '+money(account.amountCents));add(block,'p',account.issue||'Recebido: '+money(account.paidCents)+' · Saldo: '+money(account.balanceCents)+' · Em atraso: '+money(account.overdueCents));for(const p of account.installments||[])add(block,'p','Parcela '+p.number+' · '+p.dueDate+' · Saldo '+money(p.remaining));for(const p of account.payments)add(block,'p',(p.voidedAt?'Estornado':'Pago')+' · '+p.date+' · '+money(p.amountCents));}
  }else add(card,'p','O histórico financeiro segue as permissões da conta. Esta conta pode consultar os registros operacionais liberados.');
  const filter=add(card,'select');filter.setAttribute('aria-label','Tipo de registro');filter.add(new Option('Todos os registros',''));for(const [key,label]of Object.entries(CH_LABELS_V938))filter.add(new Option(label,key));const history=add(card,'div');
  function paintHistory(){history.replaceChildren();const list=view.confirmed.filter(r=>!filter.value||r.source===filter.value);add(history,'h3','Histórico confirmado ('+list.length+')');for(const r of list.slice(0,historyLimit))recordCard(history,r,client);if(list.length>historyLimit)button(history,'Mostrar mais registros',()=>{historyLimit+=40;paintHistory();});if(!list.length)add(history,'p','Nenhum registro confirmado nesta consulta.');}
  filter.onchange=()=>{historyLimit=40;paintHistory();};paintHistory();
  if(client.virtual)add(card,'p','Este é um contato antigo sem cadastro. Cadastre ou selecione o cliente correto em Clientes para confirmar os vínculos.');
  if(view.possible.length){const review=add(card,'details');reviewPanel=review;add(review,'summary','Registros para conferir ('+view.possible.length+')');add(review,'p','Estes registros têm nome ou contato semelhante, mas não possuem vínculo seguro com este cadastro. Não entram nos saldos.');for(const r of view.possible.slice(0,historyLimit))recordCard(review,r,client,true);if(view.possible.length>historyLimit)button(review,'Mostrar mais para conferir',()=>{historyLimit+=40;render();});}
 }
 async function refresh(){
  if(running)return;if(stamp(session())!==bound)reset();const run=++version;running=true;paused=false;el('chPauseV938').hidden=false;el('chRefreshV938').disabled=true;
  try{
   const next=await request({action:'context'});if(run!==version)return;
   if(!context||next.fingerprint!==context.fingerprint||complete()){rows=[];cursor={};done=[];finishedAt=0;}context=next;
   for(const source of context.sources){
    if(done.includes(source))continue;
    do{
     if(paused||run!==version)return;status('Consultando '+(CH_LABELS_V938[source]||source)+'… '+rows.length+' registros reunidos.');
     const result=await request({action:'page',source,cursor:cursor[source]||null});if(run!==version)return;
     if(result.fingerprint!==context.fingerprint){reset();throw Error('As permissões mudaram. Consulte novamente.');}
     const map=new Map(rows.map(r=>[r.key,r]));for(const r of result.rows)map.set(r.key,r);rows=[...map.values()];cursor[source]=result.nextCursor;if(!result.nextCursor)done.push(source);render();
    }while(cursor[source]);
   }
   finishedAt=Date.now();render();status('Consulta concluída. '+rows.length+' registros consultados nas áreas permitidas.');
  }catch(error){status(error.message+' A consulta está incompleta.');}
  finally{running=false;el('chPauseV938').hidden=true;el('chRefreshV938').disabled=false;el('chRefreshV938').textContent=complete()?'Atualizar registros':'Continuar consulta';}
 }
 el('chSearchV938').oninput=()=>{resultLimit=25;renderResults();};el('chRefreshV938').onclick=refresh;el('chPauseV938').onclick=()=>{paused=true;status('Consulta pausada. Os resultados são parciais.');};
 reset();new MutationObserver(()=>{if(!active())return;if(stamp(session())!==bound)reset();render();if(!context&&!running&&navigator.onLine&&session().read)refresh();}).observe(panel,{attributes:true,attributeFilter:['class']});
 setInterval(()=>{if(stamp(session())!==bound)reset();},2000);
 window.addEventListener('offline',()=>status('Sem conexão. Os registros desta consulta podem estar desatualizados.'));
 window.__smCustomerHistoryV938={refresh,render,snapshot:()=>({rows,context,done,selected})};
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mountCustomerHistoryV938,{once:true});else mountCustomerHistoryV938();
