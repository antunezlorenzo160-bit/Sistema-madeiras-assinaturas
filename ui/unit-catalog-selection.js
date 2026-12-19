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
function unitCatalogDimensionsV966(){
 return {espessura:$('unitThicknessV962').value,largura:$('unitWidthV962').value,comprimento:$('unitLengthV962').value};
}
function unitCatalogRefreshV962(syncSelected=false){
 const box=$('unitCatalogFieldsV962');if(!box)return;
 box.hidden=modoMedida!=='unidade';unitCatalogLayoutV964(!box.hidden);if(box.hidden)return;
 const species=$('unitSpeciesV962'),product=$('unitProductV962'),select=$('calcMadeira'),rows=madeiras.filter(row=>row.tipoCadastro==='unidade');
 if(!unitCatalogBoundV962){
  unitCatalogBoundV962=true;
  species.addEventListener('change',()=>{product.value='';select.value='';unitCatalogRefreshV962();unitCalcPreviewV912();focoCampo(product.value?'unitThicknessV962':'unitProductV962');});
  product.addEventListener('change',()=>{select.value=product.value;unitCalcPreviewV912();if(product.value)focoCampo('unitWidthV962');});
  for(const [id,next]of [['unitThicknessV962','unitWidthV962'],['unitWidthV962','unitLengthV962'],['unitLengthV962','quantidade']]){
   const node=$(id);node.setAttribute('enterkeyhint','next');
   node.addEventListener('input',()=>{clearTimeout(unitCatalogTimerV962);unitCatalogTimerV962=setTimeout(unitCalcPreviewV912,80);});
   node.addEventListener('focus',()=>{try{node.select();}catch{}});
   node.addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.isComposing){event.preventDefault();focoCampo(next);}});
  }
  select.addEventListener('change',()=>{if(modoMedida==='unidade')unitCatalogRefreshV962(true);});
 }
 const selected=rows.find(row=>String(row.id)===String(select.value));
 unitCatalogOptionsV962(species,rows.map(row=>row.especie),'Selecione a espécie');
 if(selected&&(syncSelected||!species.value))species.value=selected.especie;
 const variants=rows.filter(row=>row.especie===species.value);
 const signature=JSON.stringify(variants.map(row=>[row.id,row.nome,row.codigo]));
 if(product.dataset.unitProducts!==signature&&document.activeElement!==product){
  const previous=product.value;product.replaceChildren(new Option('Selecione o tipo',''));
  for(const row of variants){
   const repeated=variants.filter(other=>other.produto===row.produto).length>1;
   product.add(new Option(row.produto+(repeated?' · '+row.qualidade+' · '+row.bitolaUnidadeV910:''),String(row.id)));
  }
  product.value=variants.some(row=>String(row.id)===previous)?previous:variants.length===1?String(variants[0].id):'';
  product.dataset.unitProducts=signature;
 }
 if(syncSelected&&selected)product.value=String(selected.id);
 if(variants.some(row=>String(row.id)===product.value))select.value=product.value;
 else select.value='';
 $('unitCatalogHintV962').textContent=select.value?'':'Escolha a espécie e o tipo.';
}
function unitCatalogValidateV962(wood){
 if(modoMedida!=='unidade'||!$('unitCatalogFieldsV962'))return;
 if(!wood||String(wood.id)!==$('unitProductV962').value||wood.especie!==$('unitSpeciesV962').value)throw Error('Escolha a espécie e o tipo antes de lançar.');
 unitEntryV912(wood,$('quantidade').value,unitCatalogDimensionsV966());
}
