// HTML_TEXT_SAFETY_V1020: stored labels are text, never markup.
function customerHistoryFallbackV1020(host,order){
 const name=document.createElement('strong');
 name.textContent=String(order.cliente||order.clienteBusca||'Cliente');
 host.replaceChildren(name);
}
function localUserOptionsV1020(select,users){
 const fragment=document.createDocumentFragment(),placeholder=document.createElement('option');
 placeholder.value='';placeholder.textContent='Administrador do sistema';fragment.append(placeholder);
 for(const user of users){
  const option=document.createElement('option');
  option.value=String(user.id??'');
  option.textContent=String(user.nome??'')+' — '+String(user.funcao??'');
  fragment.append(option);
 }
 select.replaceChildren(fragment);
}
