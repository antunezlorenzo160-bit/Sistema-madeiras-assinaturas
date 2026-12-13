function instalarHistorico(){
 function etapas(o){
  if(Array.isArray(o.etapasVenda))return o.etapasVenda;
  const anteriores=[];
  if(o.criadoEm) anteriores.push({nome:'Orçamento criado',em:o.criadoEm});
  if(o.confirmadoEm) anteriores.push({nome:'Pedido confirmado',em:o.confirmadoEm});
  return anteriores;
 }
 function registrar(o,nome,em=Date.now(),anterior=o){
  const itens=(o.itens||[]).map(x=>({
   tipo:String(x.tipoMedida||'m3'),volume:Number(x.volume)||0,
   comprimento:Number(x.comprimento)||0
  }));
  o.etapasVenda=[...etapas(anterior),{nome,em,itens}];
 }
 function resumo(itens){
  if(!itens)return '';
  const fmt=n=>n.toLocaleString('pt-BR',{maximumFractionDigits:4});
  const partes=[];
  for(const unidade of ['m³','m²']){
   const grupo=itens.filter(x=>(x.tipo==='m2'?'m²':'m³')===unidade);
   if(!grupo.length)continue;
   const total=grupo.reduce((s,x)=>s+Number(x.volume),0);
   const comps=[...new Set(grupo.map(x=>Number(x.comprimento)).filter(n=>n>0))].sort((a,b)=>a-b);
   let texto=fmt(total)+' '+unidade;
   if(comps.length)texto+=' em '+comps.length+(comps.length===1?' comprimento':' comprimentos')+' ('+comps.map(n=>fmt(n)+' m').join(', ')+')';
   partes.push(texto);
  }
  return partes.join(' + ');
 }
 function historico(o){
  const linhas=etapas(o).map(e=>'<li><strong>'+esc(e.nome)+'</strong> · '+esc(new Date(e.em).toLocaleString('pt-BR'))+'<br>'+esc(resumo(e.itens))+'</li>').join('');
  const botao=o.status==='pendente'?'<button type="button" class="btn btn-secondary" data-id="'+esc(String(o.id))+'" onclick="marcarEnvioVenda(this.dataset.id)">Marcar como enviado</button>':'';
  return '<div class="no-print"><details><summary>Histórico das etapas</summary><ol>'+linhas+'</ol></details>'+botao+'</div>';
 }
 window.marcarEnvioVenda=id=>{
  const o=orcamentosGuardados.find(x=>String(x.id)===id);
  if(!o||o.status!=='pendente'||!confirm('Você já enviou esta versão do orçamento ao cliente?'))return;
  const agora=Date.now();
  registrar(o,'Orçamento enviado',agora);
  o.atualizadoEm=agora;
  enfileirarOffline(COL.orcamentosGuardados,o.id,{etapasVenda:o.etapasVenda,atualizadoEm:agora},'merge');
  save();
  renderOrcamentosGuardados();
 };
 return {registrar,historico};
}

export function aplicarHistorico(app){
 if(app.includes('const etapasPedido=instalarHistorico();'))return app;
 function inserir(alvo,novo){
  if(!app.includes(alvo)||app.indexOf(alvo)!==app.lastIndexOf(alvo))throw Error('Trecho de pedidos ausente ou ambíguo '+alvo);
  app=app.replace(alvo,()=>novo);
 }
 const inicio='function htmlPlanilhaOrcamentoGuardado(';
 inserir(inicio,instalarHistorico.toString()+'\nconst etapasPedido=instalarHistorico();\n'+inicio);
 inserir('${assinaturaRodape}${acoes}','${assinaturaRodape}${etapasPedido.historico(o)}${acoes}');
 inserir('orcamentosGuardados.push(obj);',"obj.etapasVenda=[]; etapasPedido.registrar(obj,'Orçamento criado',obj.criadoEm); orcamentosGuardados.push(obj);");
 inserir('orcamentosGuardados[indice]=atualizado;', "etapasPedido.registrar(atualizado,'Orçamento atualizado',agora,original); orcamentosGuardados[indice]=atualizado;");
 const fim='reservaEncerradaEm:Date.now(),ordemFila:posicaoPadrao};';
 inserir(fim,fim+" etapasPedido.registrar(atualizado,'Pedido confirmado',Date.now(),o);");
 return app;
}
