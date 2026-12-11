function unitWoodFieldsV910(active){
 $('cadUnidadeCamposV910').style.display=active?'':'none';
 $('painelCadastroUnidadeV910').style.display=active?'':'none';
 $('cadFiscalProdutoV584').style.display=active?'none':'';
 if(!active)return;
 $('labelNomeMadeira').textContent='Espécie';
 $('nomeMadeira').placeholder='Ex.: Eucalipto, Pinus';
 $('cadCodigoPrecoUnico').style.display='';$('cadPrecoUnico').style.display='';
 $('labelCadPreco').textContent='Preço da unidade de referência (R$)';
 $('labelCadEstoque').textContent='Quantidade inicial em estoque (un.)';
 $('labelCadMinimo').textContent='Estoque mínimo (un.)';
 $('cadEstoque').step='1';$('cadMinimo').step='1';
 unitWoodRenderV910();
}
function unitWoodEditReferenceV968(wood){
 const reference=unitWoodReadReferenceV968(wood);
 for(const [id,key]of [['cadUnitThicknessV968','espessura'],['cadUnitWidthV968','largura'],['cadUnitLengthV968','comprimento']])$(id).value=reference?String(reference[key]).replace('.',','):'';
}
function unitWoodClearV910(){
 for(const id of ['cadUnitThicknessV968','cadUnitWidthV968','cadUnitLengthV968'])$(id).value='';

 $('cadUnidadeProdutoV910').value='';$('cadUnidadeBitolaV910').value='';$('cadUnidadeQualidadeV910').value='1ª';
}
function unitWoodRenderV910(){
 if(cadastroTipo!=='unidade')return;
 const body=$('tbCadastroUnidadeV910');if(!body)return;
 body.replaceChildren();
 const rows=madeiras.filter(row=>row.tipoCadastro==='unidade');
 for(const row of rows){
  const tr=document.createElement('tr');
  for(const value of [row.especie,row.produto,row.bitolaUnidadeV910,row.qualidade,moeda(row.preco)+'/un.',Number(row.unitOpeningPostedV912&&typeof unitAvailableV912==='function'?unitAvailableV912(row,'estoque1')+unitAvailableV912(row,'estoque2'):row.estoque).toLocaleString('pt-BR')+' un.',Number(row.minimo).toLocaleString('pt-BR')+' un.']){
   const td=document.createElement('td');td.textContent=value;tr.append(td);
  }
  const actions=document.createElement('td');
  for(const [label,fn,style] of [['Editar',editarMadeira,'secondary'],['Excluir',excluirMadeira,'danger']]){
   const button=document.createElement('button');button.type='button';button.className='btn btn-'+style;button.textContent=label;button.addEventListener('click',()=>fn(row.id));actions.append(button);
  }
  tr.append(actions);body.append(tr);
 }
 if(!rows.length){const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=8;td.className='empty';td.textContent='Nenhuma madeira por unidade cadastrada.';tr.append(td);body.append(tr);}
}
let unitWoodSavingV910=false;
async function salvarCadastroUnidadeV910(){
 if(unitWoodSavingV910)return;
 const button=$('btnSalvarMadeira');
 let obj;const id=$('editId').value,previous=id?madeiras.find(row=>String(row.id)===String(id)):null;
 try{
  if(id&&!previous)throw Error('Cadastro não encontrado. Abra a edição novamente.');
  obj=unitWoodDraftV910({especie:$('nomeMadeira').value,produto:$('cadUnidadeProdutoV910').value,bitolaUnidadeV910:$('cadUnidadeBitolaV910').value,unitEspessura:$('cadUnitThicknessV968').value,unitLargura:$('cadUnitWidthV968').value,unitComprimento:$('cadUnitLengthV968').value,qualidade:$('cadUnidadeQualidadeV910').value,preco:$('cadPrecoM3').value,estoque:$('cadEstoque').value,minimo:$('cadMinimo').value,codigo:$('codigoMadeira').value,obs:$('cadObs').value},previous);
  if(madeiras.some(row=>row.tipoCadastro==='unidade'&&String(row.id)!==String(id)&&unitWoodKeyV910(row)===unitWoodKeyV910(obj)))throw Error('Esta espécie, produto, bitola e qualidade já estão cadastrados. Use Editar.');
  if(previous?.unitOpeningPostedV912){
   if(unitWoodKeyV910(previous)!==unitWoodKeyV910(obj))throw Error('Este produto já tem saldo lançado. Cadastre outra bitola ou qualidade para manter o histórico.');
   obj.estoque=previous.estoque;
  }
  obj.id=id||crypto.randomUUID();obj.atualizadoEm=Date.now();
  unitWoodSavingV910=true;button.disabled=true;
  // Existing guarded durable queue enforces company, employee and plan permissions.
  if(!guardarCadastroOfflineV457(obj.id,obj,'set'))return;
  if(previous)madeiras=madeiras.map(row=>String(row.id)===String(id)?obj:row);else madeiras.push(obj);
  save();limparCadastro();renderAll();
 }catch(error){alert(error.message||'Não foi possível salvar o cadastro.');}
 finally{unitWoodSavingV910=false;button.disabled=false;}
}
