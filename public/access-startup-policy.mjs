// A saved record selects a waiting budget only; it never grants access.
export function accessStartupWaitV11(record,uid){
 const known=typeof uid==='string'&&record?.uid===uid&&record.ativo===true&&record.bloqueado!==true
  &&typeof record.empresaId==='string'&&/^[-A-Za-z0-9_]{1,120}$/.test(record.empresaId)
  &&Number.isFinite(record.verificadoEm);
 return known?3000:15000;
}
export function accessStartupFailureV11(onlineError,cacheError,online=true){
 const codes=['unavailable','deadline-exceeded','auth/network-request-failed','permission-denied','unauthenticated','failed-precondition','session-changed','rate-limited'];
 const code=codes.includes(onlineError?.code)?onlineError.code:'unavailable';
 const cacheCode=codes.includes(cacheError?.code)?cacheError.code:'offline-unavailable';
 const operations=['validar a empresa','consultar os dados da empresa','confirmar o perfil de acesso'];
 const operation=operations.includes(onlineError?.accessOperation)?onlineError.accessOperation:'validar a empresa';
 const deadline=Number.isFinite(onlineError?.accessDeadlineMs)?onlineError.accessDeadlineMs:null;
 const detail=code+(deadline?'; prazo '+deadline/1000+' s':'')+'; navegador '+(online?'online':'offline');
 return Object.assign(Error('Falha ao '+operation+' ['+detail+']. Acesso offline indisponível neste aparelho. Confira a conexão e tente novamente.'),{
  code,accessStartup:{revision:11,onlineCode:code,cacheCode,deadlineMs:deadline}
 });
}
