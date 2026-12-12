// Recover an unavailable edit target without dropping the draft or guessing a new order.
let recuperandoEdicaoCrmV914=false;
async function recuperarEdicaoOrcamentoCrmV914(id){
 if(recuperandoEdicaoCrmV914)return;
 recuperandoEdicaoCrmV914=true;
 const company=empresaV456,uid=authV456.currentUser?.uid;
 const unchanged=()=>company===empresaV456&&uid===authV456.currentUser?.uid&&String(orcamentoGuardadoEmEdicao||'')===String(id);
 try{
  if(typeof offlineOps==='function'&&offlineOps().some(op=>op.nome===COL.orcamentosGuardados&&String(op.id)===String(id)&&op.obj?.excluido===true))throw Error('Há uma exclusão pendente deste documento. Sincronize antes de conferir novamente.');
  const snapshot=await serverReadWithDeadlineV792(()=>getDocFromServer(doc(db,COL.orcamentosGuardados,String(id))));
  if(!unchanged())return;
  const original=snapshot.exists()?snapshot.data():null;
  if(original?.empresaId&&original.empresaId!==company)throw Error('O documento não pertence à empresa ativa.');
  if(original&&!original.excluido){
   const recovered={...original,id:String(id)},index=orcamentosGuardados.findIndex(row=>String(row.id)===String(id));
   if(index<0)orcamentosGuardados.push(recovered);else orcamentosGuardados[index]=recovered;
   window.__v456Local.setItem(STORAGE.orcamentosGuardados,JSON.stringify(orcamentosGuardados));
   await guardarOrcamentoAtual();return;
  }
  if(!confirm('O pedido original não existe mais ou foi excluído. As peças do rascunho estão preservadas. Deseja guardá-las como um NOVO orçamento? Nenhum pedido anterior será recriado ou alterado.'))return;
  if(!unchanged())return;
  definirOrcamentoGuardadoEmEdicao(null);
  await guardarOrcamentoAtual();
 }catch(error){
  if(company===empresaV456&&uid===authV456.currentUser?.uid)alert('Não foi possível conferir o pedido original. Seu rascunho e todas as peças foram preservados. Confira a conexão e tente guardar novamente. '+(error.message||''));
 }finally{recuperandoEdicaoCrmV914=false;}
}
