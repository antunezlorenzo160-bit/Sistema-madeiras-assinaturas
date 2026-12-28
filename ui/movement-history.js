// MOVEMENT_HISTORY_V1035 — presentation only; existing records stay untouched.
function medidaHistoricoV1035(value){
 const n=Number(value);
 return Number.isFinite(n)&&n>0?n:0;
}
function renderHistoricoPlanilhasLinearV1035(){
 const host=$('historicoPlanilhasEstoque');if(!host)return;
 const nomeEstoque=historicoEstoqueAtivo==='estoque1'?'Estoque 1':'Estoque 2';
 const rows=movimentos.filter(x=>String(x.origem||'').trim()===nomeEstoque&&(x.tipoCadastro||x.tipoMedida||'m3')==='linear').slice().sort(ordenarHistoricoMaisRecente);
 if(!rows.length){host.innerHTML='<div class="empty">Nenhuma movimentação em metros lineares registrada no '+nomeEstoque+'.</div>';return;}
 const groups=new Map();
 for(const row of rows){
  const wood=String(row.madeira||row.especie||'Espécie não informada').trim()||'Espécie não informada';
  const product=String(row.produto||'Produto não informado').trim()||'Produto não informado';
  const key=JSON.stringify([wood,product]);
  if(!groups.has(key))groups.set(key,{wood,product,rows:[]});
  groups.get(key).rows.push(row);
 }
 host.innerHTML=[...groups.values()].sort((a,b)=>a.wood.localeCompare(b.wood,'pt-BR')||a.product.localeCompare(b.product,'pt-BR')).map(group=>{
  const lines=group.rows.map(row=>{
   const date=separarDataHoraBR(row.data,row.atualizadoEm),where=historicoOrigemDestino(row,nomeEstoque);
   const pieces=medidaHistoricoV1035(row.quantidade)>0?String(Number(row.quantidade))+' pç':'—';
   const length=medidaHistoricoV1035(row.comprimento)>0?numM1(row.comprimento)+' m':'—';
   return '<tr><td>'+esc(date.data)+' '+esc(date.hora)+'</td><td>'+esc(where.mov)+'</td><td>'+esc(where.origem)+'</td><td>'+esc(where.destino)+'</td><td>'+esc(pieces)+'</td><td>'+esc(length)+'</td><td>'+(row.tipo==='saida'?'-':'+')+num2(row.volume)+' m</td></tr>';
  }).join('');
  const total=type=>group.rows.filter(row=>(row.tipo==='saida')===(type==='saida')).reduce((sum,row)=>sum+Number(row.volume||0),0);
  return '<div class="planilha-especie"><h3>'+esc(group.wood)+'</h3><h4>'+esc(group.product)+' — metros lineares</h4><div class="planilha-estoque-chip">'+nomeEstoque+'</div><div class="export-actions no-print"><button type="button" class="btn btn-secondary" data-movement-copy-v1035>Copiar</button><button type="button" class="btn btn-primary" data-movement-pdf-v1035>Gerar PDF</button></div><div class="table-wrap historico-table-wrap"><table class="historico-table"><thead><tr><th>Data / hora</th><th>Mov.</th><th>Origem</th><th>Destino</th><th>Peças</th><th>Comprimento</th><th>Metros</th></tr></thead><tbody>'+lines+'</tbody></table></div><div class="stats"><div class="stat"><small>Entradas</small><strong>'+num2(total('entrada'))+' m</strong></div><div class="stat"><small>Saídas</small><strong>'+num2(total('saida'))+' m</strong></div></div></div>';
 }).join('');
 for(const button of host.querySelectorAll('[data-movement-copy-v1035]'))button.addEventListener('click',()=>copiarBloco(button.closest('.planilha-especie')));
 for(const button of host.querySelectorAll('[data-movement-pdf-v1035]'))button.addEventListener('click',()=>gerarPdfBloco(button.closest('.planilha-especie'),'Histórico em metros lineares'));
}
