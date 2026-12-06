function linearReferenceFormV919(row,data){
 const box=document.createElement('div');box.className='linear-ref-v919';box.innerHTML='<label class="linear-ref-check"><input type="checkbox" data-ref="enabled"> Preço proporcional por largura e comprimento</label><div class="grid" data-ref-fields><label>Largura de referência (cm)<input type="number" min="0.01" max="2000" step="any" inputmode="decimal" data-ref="width"></label><label>Comprimento de referência (m)<input type="number" min="0.01" max="1000" step="any" inputmode="decimal" data-ref="length"></label><label>Varejo da peça de referência (R$)<input type="number" min="0.01" step="0.01" inputmode="decimal" data-ref="retail"></label><label>Atacado da peça de referência (R$) — opcional<input type="number" min="0" step="0.01" inputmode="decimal" data-ref="wholesale"></label></div><small>Preço = preço da peça de referência × (largura atual ÷ largura de referência) × (comprimento atual ÷ comprimento de referência) × quantidade. Ex.: 10 cm × 3 m por R$ 30; 20 cm × 6 m por R$ 120.</small><p data-ref-status></p>';
 const get=key=>box.querySelector('[data-ref="'+key+'"]'),ref=data.referenciaLinearV919;
 get('enabled').checked=ref?.enabled===true||!String(data.tipo||data.produto||'').trim();get('width').value=ref?.widthCm||'';get('length').value=ref?.lengthM||'';get('retail').value=ref?.retailPieceCents?ref.retailPieceCents/100:'';get('wholesale').value=ref?.wholesalePieceCents?ref.wholesalePieceCents/100:'';
 const sync=()=>{const on=get('enabled').checked;box.querySelector('[data-ref-fields]').hidden=!on;const rateRetail=row.querySelector('.cad-linear-varejo-v381'),rateWholesale=row.querySelector('.cad-linear-atacado-v381');rateRetail.readOnly=rateWholesale.readOnly=on;
  if(!on){box.querySelector('[data-ref-status]').textContent='Preço fixo por metro: regra antiga preservada.';return;}
  try{const rule=linearReferenceRuleV919({referenciaLinearV919:linearReferenceDraftV919({enabled:true,widthCm:get('width').value,lengthM:get('length').value,retailPiece:get('retail').value,wholesalePiece:get('wholesale').value})});rateRetail.value=rule.precoVarejo;rateWholesale.value=rule.precoAtacado||'';box.querySelector('[data-ref-status]').textContent='Preço-base na largura de referência: '+moeda(rule.precoVarejo)+'/m. Outras larguras e comprimentos serão proporcionais.';}catch(error){box.querySelector('[data-ref-status]').textContent=error.message;}
 };
 box.addEventListener('input',sync);box.addEventListener('change',sync);row.insertBefore(box,row.querySelector('.linear-service-fields'));sync();
}
function linearReferenceReadV919(row){
 const get=key=>row.querySelector('[data-ref="'+key+'"]');if(!get('enabled')?.checked)return null;
 return linearReferenceDraftV919({enabled:true,widthCm:get('width').value,lengthM:get('length').value,retailPiece:get('retail').value,wholesalePiece:get('wholesale').value});
}
function linearReferenceCurrentRateV919(rule,width){
 if(!rule?.referenciaLinearV919?.enabled)return Number(rule?.precoVarejo??rule?.preco??0);try{return linearReferencePairV919(rule,width).retail;}catch{return 0;}
}
function linearReferenceCalcV919(){
 if(modoMedida!=='linear'){if(document.body.classList.contains('linear-reference-active-v919'))document.body.classList.remove('linear-reference-active-v919');return;}
 const rule=regraLinearSelecionadaV381(),ref=rule?.referenciaLinearV919,on=ref?.enabled===true;if(document.body.classList.contains('linear-reference-active-v919')!==on)document.body.classList.toggle('linear-reference-active-v919',on);
 let hint=document.getElementById('linearRefCalcHintV919');if(!hint){hint=document.createElement('p');hint.id='linearRefCalcHintV919';$('campoTipoLinear')?.append(hint);}hint.hidden=!on;if(!on)return;
 const price=linearReferenceCurrentRateV919(rule,$('largura').value),message='Referência: '+ref.widthCm+' cm × '+ref.lengthM+' m = '+moeda(ref.retailPieceCents/100)+' por peça. '+(price>0?'Preço nesta largura: '+moeda(price)+'/m.':'Informe a largura para calcular o valor proporcional.');if(hint.textContent!==message)hint.textContent=message;
 const label=$('precoTipoLinear'),text=price>0?moeda(price)+'/m':'Informe a largura';if(label&&label.textContent!==text)label.textContent=text;
}
