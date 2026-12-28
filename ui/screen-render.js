let screenRenderFrame=null;
function agendarRenderDaTela(nome){
 if(screenRenderFrame!==null)cancelAnimationFrame(screenRenderFrame);
 screenRenderFrame=requestAnimationFrame(()=>{
  screenRenderFrame=null;
  if(!document.getElementById(nome)?.classList.contains('active'))return;
  if(nome==='calculadora')renderLancamentos();
  else if(nome==='cadastro')renderCadastro();
 else if(nome==='orcamento'&&orcSubaba==='atual')renderOrcamento();
 else if(nome==='orcamento'&&orcSubaba==='guardados')renderOrcamentosGuardados();
  else if(nome==='estoque'&&document.getElementById('estoquePrincipalPainel')?.classList.contains('ativo')){
   renderEstoque();
   renderEstoqueLancamentos();
   renderPlanilhasM3Especies();
  }
 });
}
