// CRM_AGENDA_V960: uses the current CRM cache, without background company-wide scans.
function mountCrmAgendaV960(){
 const core=window.__smCrmCoreV913,crm=window.__smCRM,header=document.querySelector('body>header')||document.querySelector('header');
 if(!core||!crm||!header)return;
 const make=(host,tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;host.append(n);return n;};
 const entry=make(header,'button','Agenda','btn btn-secondary crm-agenda-entry-v960');entry.type='button';entry.dataset.crmRead='1';entry.dataset.crmAgendaRead='1';
 let dialog=null,content=null,message=null,scope=null,busy=false,sessionKey='',snapshot=null,refreshed=0;
 const identity=()=>core.identity(),key=s=>s.companyId+'|'+s.uid;
 const date=value=>value.split('-').reverse().join('/');
 function read(){
  const session=identity();
  if(!session.read){snapshot=null;return null;}
  if(key(session)!==sessionKey){sessionKey=key(session);snapshot=null;refreshed=0;if(scope)scope.value='mine';}
  try{snapshot=crm.getStore().snapshot();return {session,state:snapshot};}catch{snapshot=null;return null;}
 }
 function render(){
  const data=read();entry.hidden=!data;
  if(!data){dialog?.close();return;}
  const mine=crmAgenda(data.state.rows,{...data.session}),due=mine.overdue.length+mine.today.length;
  entry.textContent='Agenda'+(due?' ('+due+')':'');entry.setAttribute('aria-label','Agenda: '+due+' lembrete(s) para hoje ou em atraso');
  if(!dialog?.open)return;
  const groups=crmAgenda(data.state.rows,{...data.session,all:scope.value==='all'});content.replaceChildren();
  message.textContent=(busy?'Atualizando agenda…':refreshed?'Atualizada às '+new Date(refreshed).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):'Agenda dos atendimentos salvos neste aparelho. Use Atualizar agenda para conferir novos registros.')+(data.state.pending.length?' Há alterações aguardando sincronização.':'')+(!navigator.onLine?' Sem internet; os dados podem estar desatualizados.':'');
  for(const [id,title]of [['overdue','Atrasados'],['today','Hoje'],['upcoming','Próximos dias']]){
   const section=make(content,'section',null,'crm-agenda-group-v960');make(section,'h4',title+' ('+groups[id].length+')');
   if(!groups[id].length){make(section,'p','Nenhum lembrete.','muted');continue;}
   for(const row of groups[id]){
    const article=make(section,'article',null,'crm-agenda-item-v960'+(id==='overdue'?' crm-agenda-late-v960':''));
    make(article,'strong',row.contact?.name||'Cliente');make(article,'p',row.nextAction);
    make(article,'p',date(row.nextDate)+' · '+(CRM_STAGES[row.stage]||'Atendimento'));
    if(scope.value==='all')make(article,'p','Responsável: '+(row.assigneeName||'Não informado'));
    const open=make(article,'button','Abrir atendimento','btn btn-secondary');open.type='button';open.dataset.crmRead='1';
    open.onclick=()=>{try{crm.openOpportunity(row.id);dialog.close();}catch(e){message.textContent=e.message;}};
   }
  }
 }
 async function refresh(){
  if(busy)return;if(!navigator.onLine){render();return;}
  busy=true;render();const initial=sessionKey;
  try{await crm.refreshAgenda();if(initial===sessionKey)refreshed=Date.now();}
  catch(e){if(dialog?.open)message.textContent='Não foi possível atualizar. '+e.message;return;}
  finally{busy=false;}
  render();
 }
 function open(){
  if(!read())return;
  if(dialog?.open){dialog.focus();return;}
  dialog=make(document.body,'dialog',null,'crm-dialog crm-agenda-dialog-v960');dialog.setAttribute('aria-label','Agenda de próximos contatos');
  make(dialog,'h3','Agenda de próximos contatos');
  const controls=make(dialog,'div',null,'crm-dialog-actions');
  const close=make(controls,'button','Fechar','btn btn-secondary');close.type='button';close.onclick=()=>dialog.close();
  const update=make(controls,'button','Atualizar agenda','btn btn-primary');update.type='button';update.dataset.crmRead='1';update.onclick=refresh;
  const label=make(dialog,'label','Mostrar');scope=make(label,'select');scope.add(new Option('Meus atendimentos','mine'));scope.add(new Option('Todos os responsáveis','all'));scope.onchange=render;
  make(dialog,'p','Lembretes automáticos da próxima ação e data marcadas no atendimento. Datas no horário de Brasília.','muted');
  message=make(dialog,'p',null,'muted');message.setAttribute('role','status');
  content=make(dialog,'div');
  const note=make(dialog,'details');make(note,'summary','Sobre notificações no celular');
  make(note,'p','Esta agenda e o aviso no topo funcionam dentro do sistema. Notificações com o sistema fechado ainda dependem de configurar o serviço de envio no servidor e permitir notificações neste aparelho.');
  dialog.addEventListener('close',()=>{dialog.remove();dialog=null;content=null;message=null;scope=null;},{once:true});
  dialog.showModal();render();if(navigator.onLine&&(!refreshed||Date.now()-refreshed>60000))refresh();
 }
 entry.onclick=open;window.__smCrmAgendaV960={render,open};
 window.addEventListener('focus',render);document.addEventListener('visibilitychange',()=>{if(!document.hidden)render();});
 setInterval(()=>{if(!document.hidden)render();},60000);
 render();
}
setTimeout(mountCrmAgendaV960,1500);
