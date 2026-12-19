function unitWoodFieldsV910(active){
 $('cadUnidadeCamposV910').style.display=active?'':'none';
 $('painelCadastroUnidadeV910').style.display=active?'':'none';
 $('cadFiscalProdutoV584').style.display=active?'none':'';
 if(!active)return;
 $('labelNomeMadeira').textContent='Espécie';
 $('nomeMadeira').placeholder='Ex.: Eucalipto, Pinus';
 $('cadCodigoPrecoUnico').style.display='';$('cadPrecoUnico').style.display='none';
 if(!$('unitMeasureListV969').children.length)unitMeasuresRenderV969([{}]);
 $('unitMeasureAddV969').onclick=()=>{if($('unitMeasureListV969').children.length>=50)return alert('Limite de 50 medidas.');unitMeasureAddV969({});};
 $('labelCadPreco').textContent='Preço da unidade de referência (R$)';
 $('labelCadEstoque').textContent='Quantidade inicial em estoque (un.)';
 $('labelCadMinimo').textContent='Estoque mínimo (un.)';
 $('cadEstoque').step='1';$('cadMinimo').step='1';
 unitWoodRenderV910();
}
function unitMeasureAddV969(row){
 const host=$('unitMeasureListV969'),block=document.createElement('div');block.className='unit-measure-v969';
 for(const [fields,cls]of [[['espessura','largura','comprimento'],'unit-measures-v969'],[['atacado','varejo'],'unit-prices-v969']]){
  const grid=document.createElement('div');grid.className=cls;
  for(const key of fields){const box=document.createElement('div'),label=document.createElement('label'),input=document.createElement('input');
   const labels={espessura:'Bitola (cm)',largura:'Largura (cm)',comprimento:'Comprimento (m)',atacado:'Atacado (R$/un.)',varejo:'Varejo (R$/un.)'};
   input.id='unit-measure-'+crypto.randomUUID();label.htmlFor=input.id;label.textContent=labels[key];input.dataset.unitMeasureField=key;input.inputMode='decimal';input.autocomplete='off';input.placeholder=key==='atacado'?'Opcional':'Obrigatório';input.value=row[key]?String(row[key]).replace('.',','):'';box.append(label,input);grid.append(box);
  }block.append(grid);
 }
 const remove=document.createElement('button');remove.type='button';remove.className='btn btn-secondary unit-remove-v969';remove.textContent='Remover medida';remove.onclick=()=>{if(host.children.length===1)return alert('Mantenha pelo menos uma medida.');block.remove();};block.append(remove);host.append(block);
}
function unitMeasuresRenderV969(rows){$('unitMeasureListV969').replaceChildren();for(const row of rows)unitMeasureAddV969(row);}
function unitMeasuresInputV969(){return [...$('unitMeasureListV969').children].map(block=>Object.fromEntries([...block.querySelectorAll('[data-unit-measure-field]')].map(input=>[input.dataset.unitMeasureField,input.value])));}
function unitWoodEditReferenceV968(wood){
 const reference=unitWoodReadReferenceV968(wood);
 unitMeasuresRenderV969(wood.unitMeasurePricesV969?.length?wood.unitMeasurePricesV969:[{...reference,varejo:wood.preco,atacado:wood.precoAtacado}]);
}
function unitWoodClearV910(){
 unitMeasuresRenderV969([{}]);
 $('cadUnidadeProdutoV910').value='';$('cadUnidadeBitolaV910').value='';$('cadUnidadeQualidadeV910').value='1ª';
}
function unitWoodRenderV910(){
 if(cadastroTipo!=='unidade')return;
 const body=$('tbCadastroUnidadeV910');if(!body)return;
 body.replaceChildren();
 const rows=madeiras.filter(row=>row.tipoCadastro==='unidade');
 for(const row of rows){
  const tr=document.createElement('tr');
  for(const value of [row.especie,row.produto,row.unitMeasurePricesV969?.length?row.unitMeasurePricesV969.map(m=>m.espessura+' × '+m.largura+' cm × '+m.comprimento+' m').join(' / '):row.bitolaUnidadeV910,row.qualidade,moeda(row.preco)+'/un.',Number(row.unitOpeningPostedV912&&typeof unitAvailableV912==='function'?unitAvailableV912(row,'estoque1')+unitAvailableV912(row,'estoque2'):row.estoque).toLocaleString('pt-BR')+' un.',Number(row.minimo).toLocaleString('pt-BR')+' un.']){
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
  obj=unitWoodDraftV910({especie:$('nomeMadeira').value,produto:$('cadUnidadeProdutoV910').value,bitolaUnidadeV910:$('cadUnidadeBitolaV910').value,unitMeasurePricesV969:unitMeasuresInputV969(),qualidade:$('cadUnidadeQualidadeV910').value,preco:$('cadPrecoM3').value,estoque:$('cadEstoque').value,minimo:$('cadMinimo').value,codigo:$('codigoMadeira').value,obs:$('cadObs').value},previous);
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
