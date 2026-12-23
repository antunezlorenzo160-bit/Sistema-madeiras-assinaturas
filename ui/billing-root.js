(() => {
 let policy=null,timer=null,stopWatch=null,session=null;
 const state=()=>billingAccessState(policy);
 window.__smGetAccessPolicy=()=>policy;
 window.__smAccessState=state;
 window.__smExigirEscrita=()=>{if(!state().write)throw Object.assign(new Error('Plano vencido: somente consultas e exportações estão disponíveis. Acesse Configurações → Planos para renovar.'),{code:'billing/read-only'});};
 function restricted(){
  if(!session)return;
  const workspace=document.getElementById('workspace'),login=document.getElementById('login');
  if(workspace)workspace.hidden=true;if(login)login.hidden=true;
  let page=document.getElementById('billing-settings-only');
  if(!page){page=document.createElement('main');page.id='billing-settings-only';page.style.cssText='max-width:700px;margin:20px auto;padding:24px;background:#172b20;color:#fff;border-radius:12px';
   const title=document.createElement('h1');title.textContent='Configurações';
   const owner=window.__smGetCompanyRoleContext?.()?.isCompanyOwner===true;
   const text=document.createElement('p');text.textContent='Seu período de acesso terminou. Seus dados estão preservados. Escolha um plano para continuar usando o sistema.';
   const plans=document.createElement('a');plans.href='/pagamento/';plans.textContent='Acessar Planos e renovar';plans.style.cssText='display:inline-block;padding:14px;background:#e5b347;color:#152319;border-radius:8px;margin:12px 0';
   plans.hidden=!owner;if(!owner)text.textContent='Seu período de acesso terminou. Seus dados estão preservados. Entre em contato com o responsável pela empresa para renovar.';
   const security=document.createElement('a');security.href='/equipe/';security.textContent='Segurança dos funcionários';security.hidden=!owner;security.style.cssText='display:block;margin:12px 0;color:#fff';
   const exit=document.createElement('button');exit.textContent='Sair da conta';exit.onclick=()=>{const button=document.getElementById('sair');if(button){button.disabled=false;button.click();}};page.append(title,text,plans,security,document.createElement('br'),exit);document.body.append(page);
  }
  document.querySelector('#holder iframe')?.contentWindow?.__smPausarPorPlano?.();
 }
 function apply(){
  clearTimeout(timer);const current=state();
  if(session){
   try{const key='sm_vinculo_confirmado_offline_v1:'+session.uid,record=JSON.parse(localStorage.getItem(key)||'null');if(record?.uid===session.uid&&record.empresaId===session.empresaId)localStorage.setItem(key,JSON.stringify({...record,planoAcesso:policy}));}catch{}
   if(current.phase==='settings')restricted();
   else if(document.getElementById('billing-settings-only')){window.location.reload();return;}
  }
  window.dispatchEvent(new CustomEvent('sm-access-policy',{detail:current}));
  const future=[policy?.endsAt,policy?.graceEndsAt,policy?.consultEndsAt].filter(value=>Number.isFinite(value)&&value>Date.now());
  if(future.length)timer=setTimeout(apply,Math.min(86400000,Math.max(50,Math.min(...future)-Date.now()+10)));
 }
 window.__smSetAccessPolicy=value=>{policy=value&&typeof value==='object'?value:null;apply();};
 window.__smRenderRestricted=restricted;
 window.__smBeginAccessSession=({uid,empresaId,sdk,db})=>{
  stopWatch?.();session={uid,empresaId};
  stopWatch=sdk.onSnapshot(sdk.doc(db,'empresas',empresaId,'acesso','plano'),snapshot=>{
   if(snapshot.metadata?.hasPendingWrites)return;
   if(snapshot.metadata?.fromCache&&!snapshot.exists())return;
   window.__smSetAccessPolicy(snapshot.exists()?snapshot.data():null);
  },()=>{});apply();
 };
 window.__smStopAccessSession=()=>{stopWatch?.();stopWatch=null;session=null;clearTimeout(timer);document.getElementById('billing-settings-only')?.remove();};
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)apply();});
})();

