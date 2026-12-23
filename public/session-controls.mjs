export async function runSessionControl({storage,actorUid,getActorUid=()=>actorUid,targetUid,action,request,scope='company'}){
 if(!actorUid||!targetUid||!['sessions.revoke','sessions.sync'].includes(action))throw Error('Confira a conta e a ação.');
 const key='session_control_v1030:'+JSON.stringify([scope,actorUid,targetUid,action]);
 let operationId;try{operationId=storage.getItem(key)||crypto.randomUUID();storage.setItem(key,operationId);if(storage.getItem(key)!==operationId)throw Error();}catch{throw Error('Permita o armazenamento para preservar a referência antes de continuar.');}
 const result=await request({action,uid:targetUid,operationId});
 if(getActorUid()!==actorUid||result.uid!==targetUid||result.operationId!==operationId)throw Error('A sessão mudou. Preserve a referência e confira a operação antes de repetir.');
 if(result.status==='complete')storage.removeItem(key);
 else if(result.status!=='auth-pending')throw Error('A operação não foi confirmada. Use a mesma conta para conferir novamente.');
 return result;
}

export function mountPlatformSessionControls({host,actor,request,status}){
 if(!host)return;
 const panel=document.createElement('article');panel.id='session-controls-v1030';panel.hidden=true;
 const add=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;panel.append(e);return e;};
 add('h2','Sessões de acesso');add('p','Use o UID exato da conta. Encerrar sessões exige novo login e preserva os dados pendentes. Conferir Auth também atualiza bloqueios feitos fora do sistema.');
 const label=add('label','UID da conta'),input=document.createElement('input');input.maxLength=128;input.autocomplete='off';label.append(input);
 let busy=false;
 for(const [text,action]of [['Encerrar sessões','sessions.revoke'],['Atualizar pelo Firebase Auth','sessions.sync']]){
  const b=add('button',text);b.type='button';b.onclick=async()=>{
   if(busy||!input.value.trim()||!confirm(text+' da conta '+input.value.trim()+'? As sessões anteriores poderão exigir novo login.'))return;
   busy=true;for(const n of panel.querySelectorAll('button'))n.disabled=true;
   try{const result=await runSessionControl({storage:localStorage,actorUid:actor(),getActorUid:actor,targetUid:input.value.trim(),action,request,scope:'platform'});status(result.status==='complete'?'Estado de sessões confirmado.':result.warning);}
   catch(error){status(error.message);}finally{busy=false;for(const n of panel.querySelectorAll('button'))n.disabled=false;}
  };
 }
 host.append(panel);return enabled=>{panel.hidden=enabled!==true;};
}
