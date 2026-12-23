// V909: catalog labels may already contain the product; keep each adjacent segment once.
function nomeProdutoSemRepeticaoV909(value){
 const parts=String(value||'').split(/\s+[—–·]\s+/),clean=[];
 const key=s=>s.trim().normalize('NFC').toLocaleLowerCase('pt-BR').replace(/\s+/g,' ');
 for(const part of parts){if(part.trim()&&key(part)!==key(clean[clean.length-1]||''))clean.push(part.trim());}
 return clean.join(' — ');
}

// V905: packet counts come from saved rows, never inferred from wood volume.
function documentoCompartilhadoPacotesV905(row){
 if((row.tipoMedida||row.tipoCadastro)!=='m2')return 0;
 let count;
 if(row.purchasePacketsV755!==undefined)count=purchasePacketCountV755(row);
 else if(Number(row.pacotes)>0)count=Number(row.pacotes);
 else count=row.contadoComoPacote===true?1:0;
 return Number.isSafeInteger(count)&&count>0?count:0;
}
function documentoCompartilhadoChavePacotesV905(row,summary=false){
 const base=chaveAgrupamentoItem(row);
 return base+(summary&&(row.tipoMedida||'m3')==='m2'?'|Q'+Number(row.purchasePiecesPerPacketV755||row.pecasPacote||row.quantidade||0).toFixed(6):'');
}
function documentoCompartilhadoMapaPacotesV905(rows,summary=false){
 const counts=new Map();
 for(const row of rows){const count=documentoCompartilhadoPacotesV905(row);if(!count)continue;const key=documentoCompartilhadoChavePacotesV905(row,summary);counts.set(key,(counts.get(key)||0)+count);}
 return counts;
}
function documentoCompartilhadoTotalPacotesV905(rows){
 const count=rows.reduce((sum,row)=>sum+documentoCompartilhadoPacotesV905(row),0);
 return count>0?[{rotulo:'Pacotes registrados',valor:count.toLocaleString('pt-BR')+' pk'}]:[];
}

// V908: totals by species/product (or m³ thickness), calculated only when sharing.
function documentoCompartilhadoTotaisProdutosV907(rows){
 const groups=new Map();
 for(const row of rows){
  const kind=row.tipoMedida||'m3',unit=kind==='unidade'?'un.':kind==='linear'?'m':kind==='m2'?'m²':'m³';
  if(!['unidade','m3','m2','linear','granel'].includes(kind))throw Error('Unidade inválida no total por produto.');
  const especie=String(row.madeira||row.nomeMadeira||row.especie||'').trim();
  const tipo=String(row.produto||row.tipoLinear||row.tipoBitolaV829||'').trim();
  const espessura=Number(row.espessura);
  const produto=kind==='unidade'?String(row.madeira||[row.especie,row.produto,row.bitolaUnidadeV910,row.qualidade].filter(Boolean).join(' — ')):kind==='m3'?([especie||tipo||'Produto',espessura>0?espessura.toLocaleString('pt-BR',{maximumFractionDigits:6})+' cm':''].filter(Boolean).join(' ')):nomeProdutoSemRepeticaoV909([especie,tipo].filter(Boolean).join(' — '))||'Produto';
  const key=JSON.stringify([produto.toLocaleLowerCase('pt-BR'),unit]);
  if(!groups.has(key))groups.set(key,{produto,unit,volume:0n,pecas:0,pacotes:0,unknown:false});
  const group=groups.get(key),volume=Number(row.volume||0),units=Math.round(volume*1e9);
  if(!Number.isFinite(volume)||volume<0||!Number.isSafeInteger(units))throw Error('Confira o volume antes de compartilhar o total por produto.');
  group.volume+=BigInt(units);group.pacotes+=documentoCompartilhadoPacotesV905(row);
  const quantity=Number(row.quantidade);
  if(kind==='granel'||isLinearTotalV744(row)||isLastroM3V825(row)||row.vendaFechadaM3||!Number.isFinite(quantity)||quantity<0)group.unknown=true;
  else group.pecas+=quantity;
 }
 return [...groups.values()].map(group=>{
  if(group.volume>BigInt(Number.MAX_SAFE_INTEGER))throw Error('Total por produto acima do limite de cálculo.');
  const value=Number(group.volume)/1e9;
  return {produto:group.produto,pacotes:group.pacotes?group.pacotes.toLocaleString('pt-BR')+' pk':'',quantidade:group.unknown?'—':group.pecas.toLocaleString('pt-BR',{maximumFractionDigits:6})+(group.unit==='un.'?' un.':' pç'),volume:(group.unit==='un.'?value.toLocaleString('pt-BR'):group.unit==='m³'?num4(value):num2(value))+' '+group.unit};
 });
}

function documentoCompartilhadoItem(item,priced){
  const tipo=item.tipoMedida||'m3';
  const produto=tipo==='granel'?nomeGranelV385(item):pcItemNome(item);
  const dimensions=[];
  if(tipo==='m3'&&Number(item.espessura)>0)dimensions.push(numCm(item.espessura));
  if(['m3','m2','linear'].includes(tipo)&&Number(item.largura)>0)dimensions.push(numCm(item.largura));
  const comprimento=Number(item.comprimento)>0?numCompOrc(item.comprimento)+' m':'';
  const medidas=tipo==='unidade'?String(item.bitolaUnidadeV910||'Unidade'):tipo==='granel'?'A granel':[
    dimensions.length?dimensions.join(' × ')+' cm':'',
    tipo==='linear'?String(item.produto||item.tipoLinear||''):'',
    isLinearTotalV744(item)?'Metragem total':comprimento
  ].filter(Boolean).join(' · ');
  const quantidade=tipo==='unidade'?Number(item.quantidade||0).toLocaleString('pt-BR')+' un.':tipo==='granel'||isLinearTotalV744(item)?'—':item.vendaFechadaM3?'Volume fechado':isLastroM3V825(item)?lastroLabelV826(item):Number(item.quantidade||0)+' pç';
  const volume=tipo==='unidade'?Number(item.quantidade||0).toLocaleString('pt-BR')+' un.':tipo==='linear'?num2(item.volume)+' m':tipo==='m2'?num2(item.volume)+' m²':num4(item.volume)+' m³';
  const taxas=tipo==='linear'?
    [['Encaixe',item.encaixe,item.encaixePercentual],['Friso',item.friso,item.frisoPercentual]]:
    [['Endireitamento',item.endireitamento,item.precoEndireitamento],['Aplainamento',item.aplainamento,item.precoAplainamento]];
  const servicos=priced?taxas.filter(([,ativo])=>ativo).map(([nome,,taxa])=>{
    const percentual=Number(taxa);
    return Number.isFinite(percentual)?nome+' +'+percentual.toLocaleString('pt-BR',{maximumFractionDigits:2})+'%':nome;
  }).join('\n'):'';
  return {produto,quantidade,medidas,volume,servicos,valor:priced?moeda(item.valor):''};
}

function documentoCompartilhadoDados(button){
  const nome=String(lerEmpresaDocumentoV421().nome||'');
  const metricas=rows=>{
    const v={m3:0,m2:0,linear:0,unidade:0};
    for(const item of rows){
      const tipo=item.tipoMedida||'m3';
      v[tipo==='granel'?'m3':tipo]+=Number(item.volume||0);
    }
    return [v.m3>0?num4(v.m3)+' m³':'',v.m2>0?num2(v.m2)+' m²':'',v.linear>0?num2(v.linear)+' m':'',v.unidade>0?v.unidade.toLocaleString('pt-BR')+' un.':''].filter(Boolean).join(' · ');
  };
  if(button.dataset.shareDocument==='resumo'){
    const destino=destinoSelecionado(),rows=fonteResumoAtual();
    const items=organizarBlocosResumoV598(agruparItensResumoCalculadora(rows));
    const packetCounts=documentoCompartilhadoMapaPacotesV905(rows,true);
    if(!items.length)throw Error('Nenhum lançamento para compartilhar.');
    const unidades=rows.some(row=>['linear','granel'].includes(row.tipoMedida)||row.vendaFechadaM3);
    const quantidade=unidades?rows.length:rows.reduce((sum,row)=>sum+Number(row.quantidade||0),0);
    return {tipo:'resumo',destino,nome,totaisProdutos:documentoCompartilhadoTotaisProdutosV907(rows),itens:items.map(item=>({...documentoCompartilhadoItem(item,false),pacotes:packetCounts.get(documentoCompartilhadoChavePacotesV905(item,true))?packetCounts.get(documentoCompartilhadoChavePacotesV905(item,true)).toLocaleString('pt-BR')+' pk':''})),totais:[
      {rotulo:rows.some(row=>row.tipoMedida==='unidade')?'Peças / unidades':unidades?'Lançamentos / unidades':'Peças lançadas',valor:String(quantidade)},
      {rotulo:'Volume total',valor:metricas(rows)},
      ...documentoCompartilhadoTotalPacotesV905(rows),
      {rotulo:'Tipos de lançamento',valor:String(items.length)}
    ]};
  }
  const saved=button.dataset.shareDocument==='pedido';
  const id=button.closest('[id^="orcGuardado_"]')?.id.slice('orcGuardado_'.length);
  const order=saved?orcamentosGuardados.find(row=>String(row.id)===id):null;
  if(saved&&!order)throw Error('Orçamento ou pedido não encontrado.');
  const rows=(saved?order.itens||[]:orcamento).map(aplicarCobrancaOrcamento);
  if(!rows.length)throw Error('Nenhum item para compartilhar.');
  const desconto=saved?order.desconto:$('orcDesconto').value;
  const extras=saved?order:budgetExtraSnapshotV950();
  const total=totaisOrcItens(rows,desconto,extras.acrescimoV950);
  const servicosPorGrupo=new Map(),packetCounts=documentoCompartilhadoMapaPacotesV905(rows);
  const materiais=rows.map(item=>{
    const chave=chaveAgrupamentoItem(item);
    servicosPorGrupo.set(chave,(servicosPorGrupo.get(chave)||0)+Number(item.valorServicos||0));
    return {...item,valor:item.valorMaterial??item.valor};
  });
  const tipo=saved?(order.status==='pendente'?'orcamento-salvo':'pedido'):'orcamento';
  return {tipo,nome,clienteDetalhes:budgetContactLinesV950(extras.dadosCliente||extras.clienteDados).join(' · '),acrescimoDescricao:extras.acrescimoV950?.descricao||'',totaisProdutos:documentoCompartilhadoTotaisProdutosV907(rows),cliente:saved?nomeClientePedido(order):$('orcCliente').value.trim(),entrega:dataEntregaBR(saved?order.dataEntrega:window.__smCRM?.budgetDeliveryDate?.())||'a combinar',
    itens:ordenarGruposPorEspecie(agruparItensMedida(materiais)).map(item=>{
      const servicos=servicosPorGrupo.get(chaveAgrupamentoItem(item));
      return {...documentoCompartilhadoItem(item,true),pacotes:packetCounts.get(chaveAgrupamentoItem(item))?packetCounts.get(chaveAgrupamentoItem(item)).toLocaleString('pt-BR')+' pk':'',valorComServicos:servicos?moeda(item.valor+servicos):''};
    }),
    totais:[{rotulo:'Volume total',valor:metricas(rows)},...documentoCompartilhadoTotalPacotesV905(rows),{rotulo:'Subtotal',valor:moeda(total.subtotal)},
      ...(total.servicos?[{rotulo:'Serviços',valor:moeda(total.servicos)}]:[]),
      ...(total.desconto?[{rotulo:'Desconto',valor:'− '+moeda(total.desconto)}]:[]),
      ...(total.acrescimo?[{rotulo:'Acréscimo'+(extras.acrescimoV950?.tipo==='percentual'?' ('+Number(extras.acrescimoV950.percentual).toLocaleString('pt-BR')+'%)':''),valor:moeda(total.acrescimo)}]:[]),
      {rotulo:'Total',valor:moeda(total.total)}]
  };
}

// Use only the phone belonging to the document being shared, never a previous contact.
function documentoCompartilhadoWhatsAppV959(button){
  if(button.dataset.shareDocument==='resumo')return '';
  const saved=button.dataset.shareDocument==='pedido';
  const id=button.closest('[id^="orcGuardado_"]')?.id.slice('orcGuardado_'.length);
  const order=saved?orcamentosGuardados.find(row=>String(row.id)===id):null;
  if(saved&&!order)return '';
  const raw=saved?(order.telefone||order.dadosCliente?.telefone||order.clienteDados?.telefone||''):($('orcTelefone')?.value||'');
  let digits=String(raw).replace(/\D/g,'');
  if([10,11].includes(digits.length))digits='55'+digits;
  return /^[1-9]\d{11,14}$/.test(digits)?digits:'';
}

function documentoCompartilhadoFonte(button,snapshot){
 if(snapshot.tipo!=='resumo'){
  const orderId=button.closest('[id^="orcGuardado_"]')?.id.slice('orcGuardado_'.length);
  if(button.dataset.shareDocument!=='pedido'||!orderId)throw Error('Guarde e sincronize o orçamento; depois gere o link em Orçamentos / pedidos.');
  const saved=orcamentosGuardados.find(row=>String(row.id)===String(orderId));
  if(!saved)throw Error('Reabra o orçamento salvo antes de compartilhar.');
  return {orderId,revision:Number(saved.atualizadoEm||saved.criadoEm||0)};
 }
 const rows=fonteResumoAtual();
 if(snapshot.destino!=='transferencia')return {ids:rows.map(row=>String(row.id||''))};
 const used=new Set(),ids=[];
 for(const row of rows){
  const candidates=movimentos.filter(m=>m.transferencia===true&&m.tipo==='entrada'&&!used.has(m.id)&&m.madeiraId===row.madeiraId&&m.transferenciaDe===row.transferenciaDe&&m.transferenciaPara===row.transferenciaPara&&['quantidade','volume','espessura','largura','comprimento'].every(k=>Math.abs(Number(m[k]||0)-Number(row[k]||0))<1e-8));
  if(!candidates.length)throw Error('Confira e sincronize os movimentos da transferência antes de compartilhar.');
  used.add(candidates[0].id);ids.push(String(candidates[0].id));
 }
 return {ids};
}

async function abrirCompartilhamentoDocumento(button){
  if(button.dataset.shareDocument==='resumo'&&destinoSelecionado()==='transferencia')return abrirCopiaTransferenciaV979(button);
  if(document.querySelector('.share-document-dialog'))return;
  const dialog=document.createElement('dialog');
  dialog.className='share-document-dialog';
  dialog.style.cssText='width:min(440px,90vw);padding:16px;background:#fff;color:#16231b;border:1px solid #355845;border-radius:10px';
  dialog.setAttribute('aria-label','Compartilhar link');
  dialog.innerHTML=`<h3>Compartilhar link</h3><p role="status">Criando link…</p>
    <div data-share-ready hidden>
      <p>O link mostra uma cópia deste documento e vale por 30 dias. Quem tiver o link pode abrir.</p>
      <label style="color:#16231b">Link do documento<input type="url" readonly></label>
      <div class="row-actions share-primary-v983"><a class="btn btn-primary" target="_blank" rel="noopener noreferrer">Enviar pelo WhatsApp</a>
      <button type="button" class="btn btn-secondary" data-link-copy>Copiar link</button></div>
    </div><button type="button" class="btn btn-secondary" data-link-close>Fechar</button>`;
  document.body.append(dialog);
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  dialog.querySelector('[data-link-close]').onclick=()=>dialog.close();
  dialog.showModal();
  const status=dialog.querySelector('[role="status"]');
  try{
    if(lotePacotesEmCurso)throw Error('Aguarde a gravação dos lançamentos para compartilhar.');
    if(!navigator.onLine)throw Error('Conecte-se à internet para criar o link.');
    const user=authV456.currentUser,company=empresaV456;
    if(!user)throw Error('Entre no sistema para compartilhar.');
    if(typeof creditPrepareSharedDocumentV1003==='function'){status.textContent='Conferindo crédito da troca…';await creditPrepareSharedDocumentV1003(button);}
    flushLaunchPaintV831();
    const snapshot=documentoCompartilhadoDados(button);
    snapshot.source=documentoCompartilhadoFonte(button,snapshot);
    const recipient=documentoCompartilhadoWhatsAppV959(button);
    const response=await fetch('/.netlify/functions/compartilhar-documento',{
      method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+await user.getIdToken()},
      signal:AbortSignal.timeout(20000),body:JSON.stringify({action:'create',document:snapshot})
    });
    const result=await response.json();
    if(!response.ok)throw Error(result.error||'Não foi possível criar o link.');
    if(!dialog.open)return;
    if(company!==empresaV456||authV456.currentUser?.uid!==user.uid||result.empresaId!==company)throw Error('A sessão mudou. Abra o documento novamente.');
    const url=new URL('/documento-compartilhado/',document.baseURI);
    url.hash=result.token;
    const title=snapshot.tipo==='resumo'?'Resumo dos lançamentos':snapshot.tipo==='pedido'?'Pedido':'Orçamento';
    dialog.querySelector('a').href='https://wa.me/'+recipient+'?text='+encodeURIComponent(title+'\n\n👉 Abrir documento:\n'+url.href);
    if(recipient){const note=document.createElement('p');note.textContent='Destinatário: '+recipient;dialog.querySelector('[data-share-ready]').prepend(note);}
    const input=dialog.querySelector('input');
    input.value=url.href;
    dialog.querySelector('[data-link-copy]').onclick=async()=>{
      try{await navigator.clipboard.writeText(url.href);status.textContent='Link copiado.';}
      catch{input.focus();input.select();status.textContent='Copie o endereço selecionado.';}
    };
    dialog.querySelector('[data-share-ready]').hidden=false;
    status.textContent='';
  }catch(error){status.textContent=error.message;}
}

document.addEventListener('click',event=>{
  const button=event.target.closest('[data-share-document]');
  if(button)abrirCompartilhamentoDocumento(button);
});

