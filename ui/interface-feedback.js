// INTERFACE_POLISH_V1041
// A wheel gesture scrolls the page instead of stepping a focused wood price.
document.addEventListener('wheel',()=>{
 const field=document.activeElement;
 if(field?.matches('#cadastro input[type="number"]')&&!field.readOnly&&!field.disabled&&field.matches('#cadPrecoM3,#cadPrecoVerde,#cadBaseVarejoM3,#cadBaseAtacadoM3,#cadGranelAtacadoV383,#cadGranelVarejoV383,.cad-bitola-atacado,.cad-bitola-varejo,.cad-largura-atacado-v347,.cad-largura-varejo-v347,.cad-m2-varejo-v326,.cad-m2-atacado-v326,.cad-linear-atacado-v381,.cad-linear-varejo-v381,[data-width-wholesale],[data-width-retail]'))field.blur();
},{capture:true,passive:true});
function destinoMenuV1041(tela,subaba,historico){
 if(tela==='estoque')return historico?'movimentacoes':'estoque';
 if(tela==='orcamento')return subaba==='carregamentos'?'carregamentos':(['guardados','historico'].includes(subaba)?'pedidos':'orcamento');
 return tela==='cadastro'?'madeiras':tela;
}
function avisarCadastroV1041(texto,estado='info'){
 const botao=document.getElementById('btnSalvarMadeira');
 if(!botao)return;
 let status=document.getElementById('cadastroStatusV1041');
 if(!status){
  status=document.createElement('p');status.id='cadastroStatusV1041';
  status.className='interface-status-v1041 no-print';
  status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  botao.closest('.row-actions').after(status);
 }
 status.dataset.state=estado;status.textContent=texto;
}
async function salvarMadeiraComRetornoV1041(obj,id){
 const botao=document.getElementById('btnSalvarMadeira');
 if(!botao||botao.disabled)return;
 const rotulo=botao.textContent;let gravado=false;
 botao.disabled=true;botao.setAttribute('aria-busy','true');botao.textContent='Salvando madeira…';
 avisarCadastroV1041('Salvando o cadastro. Aguarde a confirmação.');
 try{
  if(!conexaoOnline()||offlineOps().some(op=>op.nome===COL.madeiras)){
   if(!guardarCadastroOfflineV457(obj.id,{...obj,atualizadoEm:Date.now()},'set')){
    avisarCadastroV1041('Não foi possível salvar neste aparelho. Os campos foram mantidos.','error');return;
   }
  }else await gravarDoc(COL.madeiras,obj.id,obj);
  gravado=true;
  const pendente=offlineOps().some(op=>op.nome===COL.madeiras&&String(op.id)===String(obj.id));
  if(id){const i=madeiras.findIndex(m=>m.id===id);if(i>=0)madeiras[i]=obj;}else madeiras.push(obj);
  save();limparCadastro();renderAll();
  avisarCadastroV1041(pendente?'Madeira salva neste aparelho • aguardando sincronização.':'Madeira salva. O cadastro foi atualizado.','success');
 }catch(error){
  // A failed repaint must never invite a second creation after a successful write.
  if(gravado){
   const campo=document.getElementById('editId');if(campo)campo.value=obj.id;
   avisarCadastroV1041('A madeira foi gravada, mas a tela não terminou de atualizar. Reabra Madeiras antes de repetir.','error');
  }else avisarCadastroV1041('Não foi possível confirmar o cadastro. Os campos foram mantidos; confira a conexão e tente novamente.','error');
 }finally{
  botao.disabled=false;botao.removeAttribute('aria-busy');botao.textContent=rotulo;
 }
}
