let unitLayoutMovedV964=[];
function unitCatalogLayoutV964(active){
 if(typeof document.createComment!=='function')return;
 if(!active){for(const {node,anchor}of unitLayoutMovedV964){anchor.parentNode?.insertBefore(node,anchor);anchor.remove();}unitLayoutMovedV964=[];return;}
 if(unitLayoutMovedV964.length)return;
 const targets=[
  [$('calcMadeira'),$('unitVariantSlotV964')],
  [document.querySelector('.madeira-total-row .bloco-total-preco-m2-v319'),$('unitTotalSlotV964')],
  [$('btnLancar'),$('unitLaunchSlotV964')]
 ];
 if(targets.some(([node,host])=>!node||!host))return;
 for(const [node,host]of targets){const anchor=document.createComment('unit-layout-v964');node.parentNode.insertBefore(anchor,node);unitLayoutMovedV964.push({node,anchor});host.append(node);}
}
let unitCatalogBoundV962=false,unitCatalogTimerV962=null;
function unitCatalogOptionsV962(select,values,placeholder){
 const options=[...new Set(values.filter(Boolean))].sort((a,b)=>String(a).localeCompare(String(b),'pt-BR',{numeric:true}));
 const signature=JSON.stringify(options);
 if(select.dataset.unitOptions===signature)return;
 if(document.activeElement===select)return;
 const old=select.value;select.replaceChildren(new Option(placeholder,''));for(const value of options)select.add(new Option(value,value));
 select.value=options.includes(old)?old:'';select.dataset.unitOptions=signature;
}
function unitCatalogRefreshV962(syncSelected=false){
 const box=$('unitCatalogFieldsV962');if(!box)return;
 box.hidden=modoMedida!=='unidade';unitCatalogLayoutV964(!box.hidden);if(box.hidden){delete $('calcMadeira').dataset.unitVariants;return;}
 const species=$('unitSpeciesV962'),product=$('unitProductV962'),thickness=$('unitThicknessV962'),width=$('unitWidthV962'),length=$('unitLengthV962'),select=$('calcMadeira');
 const rows=madeiras.filter(row=>row.tipoCadastro==='unidade');
 if(!unitCatalogBoundV962){
  unitCatalogBoundV962=true;
  const refresh=()=>{unitCatalogRefreshV962();unitCalcPreviewV912();};
  species.addEventListener('change',()=>{product.value='';thickness.value='';width.value='';length.value='';select.value='';refresh();});
  product.addEventListener('change',()=>{thickness.value='';width.value='';length.value='';select.value='';refresh();});
  for(const node of [thickness,width])node.addEventListener('change',refresh);
  length.addEventListener('input',()=>{clearTimeout(unitCatalogTimerV962);unitCatalogTimerV962=setTimeout(refresh,120);});
  select.addEventListener('change',()=>{if(modoMedida==='unidade')unitCatalogRefreshV962(true);});
 }
 const selected=rows.find(row=>String(row.id)===String(select.value));
 unitCatalogOptionsV962(species,rows.map(row=>row.especie),'Selecione a espécie');
 if(selected&&(syncSelected||!species.value))species.value=selected.especie;
 const speciesRows=unitCatalogRowsV962(rows,{especie:species.value});
 unitCatalogOptionsV962(product,speciesRows.map(row=>row.produto),'Selecione o tipo');
 if(selected&&(syncSelected||!product.value))product.value=selected.produto;
 const productRows=unitCatalogRowsV962(speciesRows,{produto:product.value});
 unitCatalogOptionsV962(thickness,productRows.map(row=>unitCatalogMeasuresV962(row).bitola),'Padrão do cadastro');
 unitCatalogOptionsV962(width,unitCatalogRowsV962(productRows,{bitola:thickness.value}).map(row=>unitCatalogMeasuresV962(row).largura),'Padrão do cadastro');
 if(syncSelected&&selected){thickness.value='';width.value='';length.value=unitCatalogMeasuresV962(selected).comprimento.replace('.',',');}
 const matches=species.value&&product.value?unitCatalogRowsV962(rows,{especie:species.value,produto:product.value,bitola:thickness.value,largura:width.value,comprimento:length.value}):[];
 if(document.activeElement!==select){
  const signature=JSON.stringify(matches.map(row=>[row.id,row.nome,row.codigo]));
  if(select.dataset.unitVariants!==signature){
   const previous=select.value;select.replaceChildren(new Option(matches.length?'Selecione o produto / qualidade':'Nenhum produto correspondente',''));
   for(const row of matches)select.add(new Option(row.nome+(row.codigo?' — '+row.codigo:''),String(row.id)));
   select.value=matches.some(row=>String(row.id)===previous)?previous:matches.length===1?String(matches[0].id):'';
   select.dataset.unitVariants=signature;
  }
 }
 $('unitCatalogHintV962').textContent=!species.value||!product.value?'Escolha a espécie e o tipo.':!matches.length?'Não há produto cadastrado com essas medidas. Confira o comprimento ou cadastre a medida antes de lançar.':matches.length>1?'Escolha o produto / qualidade abaixo. Bitola e largura vazias usam as medidas desse cadastro.':'Bitola e largura vazias usam as medidas do produto cadastrado.';
 const current=matches.find(row=>String(row.id)===select.value);
 // Fill the registered length only after an explicit product choice, never during typing.
 if(syncSelected&&current)length.value=unitCatalogMeasuresV962(current).comprimento.replace('.',',');
}
function unitCatalogValidateV962(wood){
 if(modoMedida!=='unidade'||!$('unitCatalogFieldsV962'))return;
 const filters={especie:$('unitSpeciesV962').value,produto:$('unitProductV962').value,bitola:$('unitThicknessV962').value,largura:$('unitWidthV962').value,comprimento:$('unitLengthV962').value};
 if(!filters.especie||!filters.produto||!unitCatalogRowsV962([wood],filters).length)throw Error('Confira a espécie, o tipo e as medidas do produto cadastrado antes de lançar.');
}
