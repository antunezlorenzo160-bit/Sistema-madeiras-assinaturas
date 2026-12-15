function productionPlanedHtmlV1012(order,item,key){
 if((item.tipoMedida||item.tipoCadastro||'m3')!=='m3'||item.vendaFechadaM3||item.lastroM3V825)return '';
 const stored=item.aplainadosProntosV1012||{};
 return `<details class="prod-planed-v1012" data-planed-order="${escProd(order.id)}" data-planed-key="${escProd(key)}"><summary>Aplainados prontos${stored.text?' · '+escProd(stored.text):''}</summary><p>Informe só as peças já aplainadas. Elas substituem parte do material normal do pedido.</p><label>Peças e medidas reais usadas<input data-planed-text value="${escProd(stored.text||'')}" placeholder="1 ou [ 1 × 5 × 15 × 5 ]"></label><small>Quantidade × espessura (cm) × largura (cm) × comprimento real (m). Digite x entre as medidas. Espaço ou toque fora da caixinha para começar outra. Só a quantidade usa a medida do pedido. Ex.: 1x5x15x5</small><label>Estoque dos aplainados<select data-planed-stock><option value="estoque1" ${stored.stock!=='estoque2'?'selected':''}>Estoque 1</option><option value="estoque2" ${stored.stock==='estoque2'?'selected':''}>Estoque 2</option></select></label><button type="button" class="btn btn-secondary" data-planed-save>Salvar aplainados prontos</button><p data-planed-status role="status"></p></details>`;
}
async function saveProductionPlanedV1012(box,button){
 const status=box.querySelector('[data-planed-status]'),text=box.querySelector('[data-planed-text]').value.trim(),stock=box.querySelector('[data-planed-stock]').value,id=box.dataset.planedOrder,key=box.dataset.planedKey;
 button.disabled=true;
 try{
  if(!navigator.onLine)throw Error('Conecte-se para salvar os aplainados usados.');
  const owner=parent.__smEmployeeMember?.()?.papel==='admin';if(!parent.__smEmployeeCan('production',true))throw Error('Acesso somente à consulta.');
  if(!owner)await employeeProductionQueue.get(id);
  const order=(owner?orcamentosGuardados:employeeProductionOrders).find(row=>String(row.id)===id),items=order&&pedidoProducaoDados(order).itens,index=items?.findIndex((item,i)=>productionMaterialKey(item,i)===key);if(!order||index<0)throw Error('Atualize a fila de produção.');
  if(owner&&offlineOps().some(op=>op.nome===COL.orcamentosGuardados&&String(op.id)===id))throw Error('Aguarde a sincronização do pedido antes de salvar.');
  status.textContent='Salvando medidas reais dos aplainados…';
  if(owner){
   const company=empresaV456,user=authV456.currentUser,response=await fetch('/.netlify/functions/company-production',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+await user.getIdToken()},body:JSON.stringify({id,revision:Number(order.atualizadoEm||order.criadoEm),action:'planed-material',index,text,stock}),signal:AbortSignal.timeout(30000)}),result=await response.json();
   if(!response.ok)throw Error(result.error||'Não foi possível salvar.');if(empresaV456!==company||authV456.currentUser?.uid!==user.uid)throw Error('A sessão mudou. Reabra a produção.');
   const stored=result.order.itens[index].aplainadosProntosV1012;orcamentosGuardados=orcamentosGuardados.map(row=>String(row.id)===id?{...row,atualizadoEm:result.order.revision,[(['itens','linhas','pecas','resumo'].find(field=>Array.isArray(row[field])))]:pedidoProducaoDados(row).itens.map((item,i)=>i===index?{...item,aplainadosProntosV1012:stored}:item)}:row);window.__v456Local.setItem(STORAGE.orcamentosGuardados,JSON.stringify(orcamentosGuardados));
  }else await employeeProductionChange(id,'planed-material',{index,text,stock});
  renderTelaProducao();
 }catch(error){status.textContent=error.message;}finally{button.disabled=false;}
}
document.addEventListener('click',event=>{const button=event.target.closest('[data-planed-save]');if(button)saveProductionPlanedV1012(button.closest('.prod-planed-v1012'),button);});
