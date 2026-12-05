function resumoBlocoDestinoV906(rows,destino){
  if(destino==='orcamento')return rows;
  const selected=rows.filter(row=>row.destino===destino||(destino==='carga'&&row.grupoCargaId&&!row.destino));
  if(destino==='carga'){const current=selected.filter(row=>row.grupoCargaId===sessaoCargaAtual);if(current.length)return current;}
  return selected;
}
function resumoBlocoTipoV906(rows){return rows.length>0&&rows.every(row=>['m3','m2'].includes(row.tipoMedida||'m3')&&!row.vendaFechadaM3&&!isLastroM3V825(row)&&Number(row.largura)>0&&Number(row.quantidade)>0);}
function resumoBlocoEditavel(rows,destino){
  rows=resumoBlocoDestinoV906(rows,destino);
  return ['orcamento','carga','estoque1','estoque2'].includes(destino)&&resumoBlocoTipoV906(rows)&&(destino!=='carga'||rows.every(row=>row.grupoCargaId===sessaoCargaAtual&&row.cargaStatus==='montagem'&&!row.cargaBaixadaEm&&!row.cargaFechadaEm));
}
function resumoBlocoBotao(chave,rowsByBlock,destino){
  const rows=rowsByBlock.get(chave)||[];if(!rows.length)return '';
  const key=esc(chave),selected=resumoBlocoDestinoV906(rows,destino);
  const edit=['orcamento','carga','estoque1','estoque2'].includes(destino)&&resumoBlocoTipoV906(selected)?'<button type="button" class="btn btn-secondary no-print" data-editar-bloco-resumo="'+key+'">Editar bloco</button>':'';
  return '<span class="resumo-bloco-acoes no-print">'+edit+'<button type="button" class="btn btn-secondary no-print" data-conferir-bloco-resumo="'+key+'">Ver lançamentos</button></span>';
}

function resumoBlocoNumero(value){
  const text=String(value).trim().replace(',','.');
  const number=Number(text);
  if(!/^\d+(?:\.\d{1,4})?$/.test(text)||!Number.isFinite(number)||number<=0)
    throw Error('Informe medidas maiores que zero, com até quatro casas decimais.');
  return number;
}

function resumoBlocoMedidas(row,espessura,comprimento,budget,atualizadoEm){
  const wood=madeiras.find(item=>String(item.id)===String(row.madeiraId));
  const m3=(row.tipoMedida||'m3')==='m3';
  const bitolas=m3&&wood?normalizarBitolasCadastroV347(wood.bitolas||[]):[];
  const tipos=m3?m3TypeChoicesV829(bitolas,espessura,wood?.tiposGeraisM3):[];
  const tipo=row.tipoBitolaV829||(tipos.length===1?tipos[0]:'');
  if(tipos.length&&!tipos.some(value=>value.toLocaleLowerCase('pt-BR')===String(tipo||'').toLocaleLowerCase('pt-BR')))
    throw Error('A nova espessura tem tipos cadastrados diferentes. Confira o tipo da madeira antes de corrigir o bloco.');
  const medida={...row,...(m3?{espessura}:{}),comprimento,atualizadoEm,...(tipo?{tipoBitolaV829:tipo,produto:tipo}:{})};
  const volumeReal=m3?volume(row.largura,espessura,comprimento,row.quantidade):areaM2(row.largura,comprimento,row.quantidade);
  if(!Number.isFinite(volumeReal)||volumeReal<=0)throw Error('O volume da nova medida é inválido.');
  const rates=catalogPricePair(medida,wood?{...wood,bitolas}:null);
  if(!rates.locked){
    const rate=row.priceTierV1==='atacado'&&rates.wholesale>0?rates.wholesale:rates.retail;
    medida.preco=rate;
    if(row.autoPriceV1)medida.autoPriceV1={...row.autoPriceV1,...rates};
  }
  if(budget)return aplicarCobrancaOrcamento(medida);
  const next={...medida,volume:volumeReal,valor:volumeReal*Number(medida.preco||0)};
  return row.servicePricingV727===true?priceLoadServices(next):next;
}

function resumoBlocoConferirSaldoV906(original,row){
  if(original.purchaseReceiptV728||original.initialStockReceiptV811)throw Error('Esta entrada tem compra ou estoque inicial vinculado. Confira a entrada de origem para corrigir as medidas junto com o custo.');
  if(['madeiraId','tipoMedida','estadoMadeira','tipoBitolaV829','produto'].some(key=>String(original[key]||'')!==String(row[key]||''))||['quantidade','volume','largura','espessura','comprimento'].some(key=>!Number.isFinite(Number(original[key]||0))||Math.abs(Number(original[key]||0)-Number(row[key]||0))>1e-9))throw Error('O saldo deste lançamento mudou após uma saída ou ajuste. Confira o estoque antes de editar o bloco.');
}
function resumoBlocoMovimentosV906(rows,changed,destino,now){
  const result=[],balance=new Map();
  for(const row of [...estoque1Lancamentos,...estoque2Lancamentos])balance.set(JSON.stringify([String(row.madeiraId),row.tipoMedida||row.tipoCadastro||'m3']),(balance.get(JSON.stringify([String(row.madeiraId),row.tipoMedida||row.tipoCadastro||'m3']))||0)+Number(row.volume||0));
  for(const old of rows)for(const [index,row]of [old,changed.get(String(old.id))].entries()){
    const wood=JSON.stringify([String(row.madeiraId),row.tipoMedida||row.tipoCadastro||'m3']),delta=Number(row.volume)*(index?1:-1);balance.set(wood,(balance.get(wood)||0)+delta);
    result.push({id:crypto.randomUUID(),data:nowBR(),tipo:index?'entrada':'saida',origem:destino==='estoque1'?'Estoque 1':'Estoque 2',tipoCadastro:row.tipoMedida||'m3',contadoComoPacote:row.contadoComoPacote===true,...(row.sessaoPacote?{sessaoPacote:row.sessaoPacote}:{}),madeira:row.madeira||'',madeiraId:row.madeiraId,especie:row.especie||'',produto:row.produto||'',qualidade:row.qualidade||'',estadoMadeira:row.estadoMadeira||'seca',largura:Number(row.largura||0),espessura:Number(row.espessura||0),comprimento:Number(row.comprimento||0),quantidade:Number(row.quantidade),volume:Number(row.volume),saldo:Math.max(0,balance.get(wood)),atualizadoEm:now+result.length,costRecordedAtV728:now+result.length,correcaoBlocoResumoV906:true,lancamentoOrigemId:String(row.id),origemMovimentacao:'Correção de medidas do bloco'});
  }
  return result;
}

function abrirEditorBlocoResumo(chave){
  if(document.querySelector('.resumo-bloco-editor'))return;
  const destino=destinoSelecionado(),budget=destino==='orcamento',stock=['estoque1','estoque2'].includes(destino),company=empresaV456;
  const rows=()=>resumoBlocoDestinoV906(fonteResumoAtual().filter(row=>chaveBlocoResumoV598(row)===chave),destino);
  const initial=rows();
  if(!resumoBlocoEditavel(initial,destino)){alert('Continue a carga em montagem antes de editar este bloco.');return;}
  const m3=(initial[0].tipoMedida||'m3')==='m3';
  const signature=JSON.stringify(initial);
  const dialog=document.createElement('dialog');
  dialog.className='resumo-bloco-editor';
  dialog.style.cssText='width:min(420px,90vw);padding:16px;background:#162c23;color:#fff;border:1px solid #658477;border-radius:10px';
  dialog.setAttribute('aria-label','Editar medidas do bloco');
  dialog.innerHTML=`<form>
    <h3>Editar medidas do bloco</h3><p>${esc(initial[0].madeira)} · ${initial.length} lançamento(s) · ${stock?(destino==='estoque1'?'Estoque 1':'Estoque 2'):budget?'Orçamento':'Carga'}</p>
    ${m3?'<label>Espessura (cm)<input name="espessura" type="text" inputmode="decimal" required></label>':''}
    <label>Comprimento (m)<input name="comprimento" type="text" inputmode="decimal" required></label>
    <p role="status"></p>
    <button type="button" class="btn btn-secondary">Cancelar</button>
    <button type="submit" class="btn btn-primary">Aplicar ao bloco</button>
  </form>`;
  document.body.append(dialog);
  const form=dialog.querySelector('form'),status=form.querySelector('[role="status"]');
  const cancel=form.querySelector('[type="button"]'),submit=form.querySelector('[type="submit"]');
  if(m3)form.elements.espessura.value=String(initial[0].espessura).replace('.',',');
  form.elements.comprimento.value=String(initial[0].comprimento).replace('.',',');
  cancel.onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  dialog.addEventListener('cancel',event=>{if(submit.disabled)event.preventDefault();});
  dialog.showModal();
  form.onsubmit=async event=>{
    event.preventDefault();
    if(submit.disabled)return;
    submit.disabled=cancel.disabled=true;
    let mutating=false;
    try{
      const espessura=m3?resumoBlocoNumero(form.elements.espessura.value):Number(initial[0].espessura||0);
      const comprimento=resumoBlocoNumero(form.elements.comprimento.value);
      if((!m3||espessura===Number(initial[0].espessura))&&comprimento===Number(initial[0].comprimento)){dialog.close();return;}
      exigirEscritaPlano();
      if(!budget&&!stock)employeeRequireLoadDraftWrite();
      const journal=window.__smLoadDeductionJournal;
      if(lotePacotesEmCurso||window.__smLoadRecoveryNeedsReload||journal.busy)throw Error('Aguarde a gravação em andamento.');
      iniciarMutacaoCargaV396();
      mutating=true;
      if(await journal.recover()){
        window.__smLoadRecoveryNeedsReload=true;
        throw Error('Reabra o sistema para carregar a gravação recuperada.');
      }
      const current=rows();
      if(empresaV456!==company||destinoSelecionado()!==destino||JSON.stringify(current)!==signature||!resumoBlocoEditavel(current,destino))
        throw Error('Os lançamentos mudaram. Feche e abra o bloco novamente.');
      exigirEscritaPlano();
      if(new Set(current.map(row=>String(row.id))).size!==current.length)throw Error('Há lançamentos repetidos neste bloco. Reabra o resumo antes de corrigir.');
      const source=stock?(destino==='estoque1'?estoque1Lancamentos:estoque2Lancamentos):budget?orcamento:carregamentos,byId=new Map(source.map(row=>[String(row.id),row]));
      const changed=new Map();
      const now=Date.now(),collection=stock?(destino==='estoque1'?COL.estoque1:COL.estoque2):budget?COL.orcamento:COL.cargas;
      for(const row of current){
        const original=byId.get(String(row.id));
        if(!original||chaveBlocoResumoV598(original)!==chave||!resumoBlocoEditavel([original],destino))
          throw Error('O lançamento original mudou. Feche e abra o bloco novamente.');
        if(stock)resumoBlocoConferirSaldoV906(original,row);
        const next=resumoBlocoMedidas(original,espessura,comprimento,budget,now);
        changed.set(String(next.id),next);
        const ref=doc(db,collection,next.id);
        if(!budget&&!stock)employeeCheckLoadWrite(ref,next,'set');
        employeeAssertWrite(ref);
      }
      const replace=row=>changed.get(String(row.id))||row;
      const next=source.map(replace),summary=budget?null:lancamentos.map(row=>(row.destino===destino||(destino==='carga'&&row.grupoCargaId&&!row.destino))?replace(row):row);
      const corrections=stock?resumoBlocoMovimentosV906(current,changed,destino,now):[];
      const operations=[...changed.values()].map(row=>({nome:collection,id:row.id,obj:row,modo:'set'}));
      for(const mov of corrections){employeeAssertWrite(doc(db,COL.movimentos,mov.id));operations.push({nome:COL.movimentos,id:mov.id,obj:mov,modo:'set'});}
      const queue=window.__smMergeLoadDeductionQueue(offlineOps(),operations,now,()=>crypto.randomUUID());
      const entries=[[stock?(destino==='estoque1'?'estoque1_lancamentos_v1':'estoque2_lancamentos_v1'):budget?STORAGE.orcamento:'carregamentos_lancamentos_v1',JSON.stringify(next)],[OFFLINE_OPS_KEY,JSON.stringify(queue)]];
      if(summary)entries.push([STORAGE.lancamentos,JSON.stringify(summary)]);
      const nextMovements=stock?[...corrections,...movimentos]:null;
      if(stock)entries.push([STORAGE.movimentos,JSON.stringify(nextMovements)]);
      status.textContent='Salvando alterações…';
      try{
        await journal.commit(entries);
        if(budget)orcamento=next;
        else if(stock){if(destino==='estoque1')estoque1Lancamentos=next;else estoque2Lancamentos=next;lancamentos=summary;movimentos=nextMovements;}
        else{carregamentos=next;lancamentos=summary;}
        await window.__v456Local.flush?.();
      }catch(error){window.__smLoadRecoveryNeedsReload=true;throw error;}
      dialog.close();
      atualizarTelasAposLancamento(destino);
      sincronizarOfflineOps().catch(error=>marcarSyncErro(error,'Correção salva no aparelho; envio pendente'));
    }catch(error){status.textContent=error.message;}
    finally{
      if(mutating)finalizarMutacaoCargaV396();
      submit.disabled=cancel.disabled=false;
    }
  };
}

// Older rows have only the last saved timestamp, which can change after editing.
function conferirLancamentosDoBloco(chave){
  const rows=fonteResumoAtual().filter(row=>chaveBlocoResumoV598(row)===chave);
  if(!rows.length||document.querySelector('.resumo-bloco-editor'))return;
  const dialog=document.createElement('dialog');
  dialog.className='resumo-bloco-editor';
  dialog.style.cssText='width:min(520px,90vw);padding:16px;background:#162c23;color:#fff;border:1px solid #658477;border-radius:10px';
  dialog.setAttribute('aria-label','Lançamentos do bloco');
  dialog.innerHTML=`<h3>Lançamentos do bloco</h3>
    <p>Horário da última gravação. Edições podem alterar esse horário.</p>
    <label>De <input type="datetime-local" name="inicio"></label>
    <label>Até <input type="datetime-local" name="fim"></label>
    <p role="status"></p><ul></ul>
    <button type="button" class="btn btn-secondary">Fechar</button>`;
  const inicio=dialog.querySelector('[name=inicio]'),fim=dialog.querySelector('[name=fim]');
  const status=dialog.querySelector('[role=status]'),list=dialog.querySelector('ul');
  const ordered=rows.slice().sort((a,b)=>(Number(a.atualizadoEm)||0)-(Number(b.atualizadoEm)||0));
  const render=()=>{
    const from=inicio.value?new Date(inicio.value).getTime():-Infinity;
    const to=fim.value?new Date(fim.value).getTime()+59999:Infinity;
    const items=ordered.filter(row=>{
      const time=Number(row.atualizadoEm)||0;
      return time?time>=from&&time<=to:!inicio.value&&!fim.value;
    });
    status.textContent=items.length+' lançamento(s) · '+items.reduce((n,row)=>n+Number(row.quantidade||0),0)+' peça(s)';
    list.replaceChildren(...items.map(row=>{
      const entry=document.createElement('li'),time=new Date(Number(row.atualizadoEm)||0);
      entry.textContent=(time.getTime()?time.toLocaleString('pt-BR'):'Horário indisponível')+' · '+row.quantidade+' pç · '+numCm(row.largura)+' cm de largura';
      return entry;
    }));
  };
  dialog.addEventListener('input',render);
  dialog.querySelector('button').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  render();
  document.body.append(dialog);
  dialog.showModal();
}

document.getElementById('tbLancamentos')?.addEventListener('click',event=>{
  const button=event.target.closest('[data-editar-bloco-resumo]');
  if(button)abrirEditorBlocoResumo(button.dataset.editarBlocoResumo);
  const inspect=event.target.closest('[data-conferir-bloco-resumo]');
  if(inspect)conferirLancamentosDoBloco(inspect.dataset.conferirBlocoResumo);
});

