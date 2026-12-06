function linearReferenceFormV919(row,data){
 const retail=row.querySelector('.cad-linear-varejo-v381'),wholesale=row.querySelector('.cad-linear-atacado-v381'),type=row.querySelector('.cad-linear-tipo-v381'),code=row.querySelector('.cad-linear-codigo-v381'),services=row.querySelector('.linear-service-fields');
 // LINEAR_PRODUCT_SERVICES_V922: one visible product header and service setup per product.
 const header=document.createElement('div');header.className='linear-product-header-v922';row.insertBefore(header,row.firstChild);header.append(type.parentElement,code.parentElement);retail.parentElement.hidden=true;wholesale.parentElement.hidden=true;type.value=String(data.tipo||data.produto||'');
 services.classList.add('linear-product-services-v922');row.insertBefore(services,header.nextSibling);
 const box=document.createElement('div');box.className='linear-ref-v919';box.innerHTML='<div data-linear-widths></div><button type="button" class="btn btn-secondary" data-add-width>+ Nova largura</button><small>Preços por metro linear. Outras larguras usam a proporção da largura cadastrada mais próxima.</small><p data-width-status></p>';row.insertBefore(box,services);
 const ref=data.referenciaLinearV919;const saved=linearWidthsValidV921(data.largurasLinearV921);const initial=saved||[ref?.enabled?{widthCm:ref.widthCm,retail:ref.retailPieceCents/100/ref.lengthM,wholesale:(ref.wholesalePieceCents||0)/100/ref.lengthM}:{widthCm:'',retail:data.precoVarejo??data.preco??'',wholesale:data.precoAtacado||''}];row.__linearLegacyV921=!saved&&!ref?.enabled&&!!String(data.tipo||data.produto||'').trim();
 const list=box.querySelector('[data-linear-widths]'),status=box.querySelector('[data-width-status]');
 const sync=()=>{const first=list.firstElementChild;if(first){retail.value=first.querySelector('[data-width-retail]').value;wholesale.value=first.querySelector('[data-width-wholesale]').value;}for(const node of list.children)node.querySelector('[data-remove-width]').disabled=list.children.length===1;};
 const add=value=>{if(list.children.length>=50){status.textContent='Limite de 50 larguras por produto.';return;}const node=document.createElement('div');node.className='linear-width-row-v921';node.innerHTML='<label>Largura (cm)<input type="number" min="0.01" max="2000" step="any" inputmode="decimal" data-width-cm></label><div class="linear-width-prices-v921"><label>Atacado (R$/m)<input type="number" min="0" step="any" inputmode="decimal" data-width-wholesale></label><label>Varejo (R$/m)<input type="number" min="0" step="any" inputmode="decimal" data-width-retail></label></div><button type="button" class="btn btn-danger" data-remove-width>Remover largura</button>';node.querySelector('[data-width-cm]').value=value.widthCm??'';node.querySelector('[data-width-wholesale]').value=value.wholesale||'';node.querySelector('[data-width-retail]').value=value.retail??'';node.querySelector('[data-remove-width]').onclick=()=>{node.remove();sync();};node.addEventListener('input',sync);list.append(node);sync();return node;};
 for(const value of initial)add(value);box.querySelector('[data-add-width]').onclick=()=>{const node=add({});node?.querySelector('[data-width-cm]').focus();};
 if(row.__linearLegacyV921)status.textContent='Cadastro antigo: preço fixo por metro. Informe a largura para usar o preço proporcional.';
}
function linearReferenceReadV919(row){
 const name=row.querySelector?.('.cad-linear-tipo-v381');if(name&&!String(name.value||'').trim())throw Error('Informe o tipo / produto, como Espelho.');
 const nodes=[...row.querySelectorAll('.linear-width-row-v921')],read=(node,key)=>node.querySelector('[data-width-'+key+']').value;
 if(row.__linearLegacyV921&&nodes.length===1&&!String(read(nodes[0],'cm')).trim())return {referenciaLinearV919:null,largurasLinearV921:null};
 const rows=nodes.map(node=>({widthCm:read(node,'cm'),retail:read(node,'retail'),wholesale:read(node,'wholesale')||0}));
 return {referenciaLinearV919:null,largurasLinearV921:linearWidthsValidV921(rows)};
}
function linearReferenceCurrentRateV919(rule,width){
 if(!linearWidthEnabledV921(rule))return Number(rule?.precoVarejo??rule?.preco??0);try{return linearReferencePairV919(rule,width).retail;}catch{return 0;}
}
function linearReferenceCalcV919(){
 if(modoMedida!=='linear'){if(document.body.classList.contains('linear-reference-active-v919'))document.body.classList.remove('linear-reference-active-v919');return;}
 const rule=regraLinearSelecionadaV381(),ref=rule?.referenciaLinearV919,on=linearWidthEnabledV921(rule);if(document.body.classList.contains('linear-reference-active-v919')!==on)document.body.classList.toggle('linear-reference-active-v919',on);
 let hint=document.getElementById('linearRefCalcHintV919');if(!hint){hint=document.createElement('p');hint.id='linearRefCalcHintV919';$('campoTipoLinear')?.append(hint);}hint.hidden=!on;if(!on)return;
 const price=linearReferenceCurrentRateV919(rule,$('largura').value),source=linearWidthSourceV921(rule,$('largura').value),message=(source?'Largura-base: '+source.widthCm+' cm · '+moeda(source.retail)+'/m. ':'Largura-base: '+ref.widthCm+' cm. ')+(price>0?'Preço nesta largura: '+moeda(price)+'/m.':'Informe a largura para calcular o valor proporcional.');if(hint.textContent!==message)hint.textContent=message;
 const label=$('precoTipoLinear'),text=price>0?moeda(price)+'/m':'Informe a largura';if(label&&label.textContent!==text)label.textContent=text;
}
