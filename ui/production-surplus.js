function productionSurplusHtml(order,itemIndex,calc){
  if(!calc.sobras.length)return '';
  const fingerprint=productionSurplusFingerprint(calc);
  const saved=order.sobrasProducaoDecisoes?.[itemIndex];
  const changed=saved&&saved.fingerprint!==fingerprint;
  const canDecide=parent.__smEmployeeCan?.('production',true);
  const canStock=canDecide&&parent.__smEmployeeCan?.('stock',true);
  const detail=calc.sobras.map((row,index)=>{
    const decision=!changed&&saved?.rows?.[index];
    const sources=row.tipo==='excedente'?calc.specs.map((_,source)=>source):[row.origem];
    const ready=!calc.erros.length&&sources.every(source=>estadoLinhaProducaoV774(order.id,itemIndex,source)==='baixado');
    const label=row.tipo==='excedente'?'peça produzida a mais':row.tipo==='largura'?'sobra de largura':'sobra de comprimento';
    const attributes=' data-order="'+esc(order.id)+'" data-item="'+itemIndex+'" data-surplus="'+index+'"';
    return '<div><span>'+esc(row.quantidade)+' pç · '+esc(row.espessura)+' × '+esc(row.largura)+' cm · '+esc(row.comprimento)+' m <small>('+label+')</small></span>'+
      (decision?'<div style="font-weight:700">'+(decision.action==='stock'?'Lançado no '+(decision.stock==='estoque2'?'Estoque 2':'Estoque 1'):'Ignorada')+'</div>':
        canDecide&&!changed&&!calc.erros.length?'<div class="row-actions">'+
        (canStock?'<button type="button" class="btn btn-secondary" data-surplus-action="stock"'+attributes+(ready?'':' disabled')+'>Lançar no estoque</button>':'')+
        '<button type="button" class="btn btn-secondary" data-surplus-action="ignore"'+attributes+'>Ignorar</button></div>'+
        (canStock&&!ready?'<small>Disponível após a baixa do material usado.</small>':''):'')+'</div>';
  }).join('');
  return '<div class="prod-dir-sobras"><b>Sobras da produção</b>'+detail+
    (changed?'<p>Já há decisões para as sobras desta linha. Confira o material usado.</p>':'')+'</div>';
}

function openProductionSurplusDecision(button){
  if(document.querySelector('.production-surplus-dialog'))return;
  const {order:orderId,item,surplus,surplusAction:action}=button.dataset;
  const itemIndex=Number(item),surplusIndex=Number(surplus),company=empresaV456;
  const order=orcamentosGuardados.find(row=>String(row.id)===orderId),line=order&&pedidoProducaoDados(order).itens[itemIndex];
  if(!line)return;
  const key=String(line.id||line.uid||line.key||`${line.especie||line.madeira||''}|${line.espessura||''}|${line.largura||''}|${line.comprimento||line.comp||''}|${line.quantidade||line.qtd||line.pecas||''}|${itemIndex}`);
  const calc=baixaCalculadaMaterial(line,order.materiaisUsadosProducao?.[key]);
  const rest=calc.sobras[surplusIndex];
  if(!rest)return;
  const stocking=action==='stock';
  const dialog=document.createElement('dialog');
  dialog.className='production-surplus-dialog';
  dialog.style.cssText='width:min(420px,90vw);padding:16px;background:#162c23;color:#fff;border:1px solid #658477;border-radius:10px';
  dialog.innerHTML=`<form>
    <h3>${stocking?'Lançar sobra no estoque':'Ignorar sobra'}</h3>
    <p>${esc(rest.quantidade)} pç · ${esc(rest.espessura)} × ${esc(rest.largura)} cm · ${esc(rest.comprimento)} m</p>
    ${stocking?'<label>Estoque de destino <select name="stock" required><option value="">Escolha o estoque</option><option value="estoque1">Estoque 1</option><option value="estoque2">Estoque 2</option></select></label>':''}
    <p role="status"></p>
    <div class="row-actions"><button class="btn btn-primary" type="submit">${stocking?'Lançar no estoque':'Ignorar sobra'}</button><button class="btn btn-secondary" type="button">Cancelar</button></div>
  </form>`;
  document.body.append(dialog);
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  const form=dialog.querySelector('form'), submit=form.querySelector('[type="submit"]'), status=form.querySelector('[role="status"]');
  form.querySelector('[type="button"]').onclick=()=>dialog.close();
  form.onsubmit=async event=>{
    event.preventDefault();
    if(submit.disabled||empresaV456!==company)return;
    try{
      if(!navigator.onLine)throw Error('Conecte-se para registrar a decisão.');
      if(offlineOps().some(op=>op.nome===COL.orcamentosGuardados||op.nome===COL.cargas))throw Error('Aguarde a sincronização do pedido e da baixa.');
      const user=authV456.currentUser;
      if(!user)throw Error('Entre novamente no sistema.');
      submit.disabled=true;
      status.textContent='Registrando…';
      const response=await fetch('/.netlify/functions/company-production-surplus',{
        method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+await user.getIdToken()},
        body:JSON.stringify({companyId:company,orderId,itemIndex,surplusIndex,action,stock:form.elements.stock?.value,fingerprint:productionSurplusFingerprint(calc)}),
        signal:AbortSignal.timeout(20000)
      });
      const result=await response.json();
      if(!response.ok)throw Error(result.error||'Não foi possível registrar a sobra.');
      if(empresaV456!==company||result.empresaId!==company||authV456.currentUser?.uid!==user.uid)return;
      orcamentosGuardados=orcamentosGuardados.map(row=>String(row.id)===orderId?
        {...row,sobrasProducaoDecisoes:{...row.sobrasProducaoDecisoes,[result.itemIndex]:result.entry}}:row);
      window.__v456Local.setItem(STORAGE.orcamentosGuardados,JSON.stringify(orcamentosGuardados));
      pcAtualizarPlanilhaDirecionada();
      if(dialog.open)dialog.close();
    }catch(error){status.textContent=error.message;}
    finally{submit.disabled=false;}
  };
  dialog.showModal();
}

document.addEventListener('click',event=>{
  const button=event.target.closest('[data-surplus-action]');
  if(button)openProductionSurplusDecision(button);
});
