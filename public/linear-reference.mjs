// Width prices are per linear metre. Legacy piece references remain readable.
export function linearWidthsValidV921(rows){
 if(rows==null)return null;if(!Array.isArray(rows)||rows.length>50)throw Error('Cadastre até 50 larguras por produto.');if(!rows.length)return null;
 const result=rows.map(row=>{const widthCm=Number(String(row.widthCm??'').replace(',','.')),retail=Number(String(row.retail??'').replace(',','.')),wholesale=Number(String(row.wholesale??0).replace(',','.'));if(!Number.isFinite(widthCm)||widthCm<=0||widthCm>2000)throw Error('Informe a largura em cm.');if(!Number.isFinite(retail)||retail<=0||retail>1e9||!Number.isFinite(wholesale)||wholesale<0||wholesale>1e9)throw Error('Confira os preços de atacado e varejo por metro.');return {widthCm,retail,wholesale};}).sort((a,b)=>a.widthCm-b.widthCm);
 for(let n=1;n<result.length;n++)if(Math.abs(result[n].widthCm-result[n-1].widthCm)<1e-8)throw Error('Esta largura já está cadastrada neste produto.');return result;
}
export function linearWidthEnabledV921(rule){return Array.isArray(rule?.largurasLinearV921)&&rule.largurasLinearV921.length>0||rule?.referenciaLinearV919?.enabled===true;}
export function linearWidthSourceV921(rule,width){const rows=linearWidthsValidV921(rule?.largurasLinearV921);if(!rows)return null;const w=Number(String(width??'').replace(',','.'));return rows.reduce((best,row)=>Math.abs(row.widthCm-w)<Math.abs(best.widthCm-w)?row:best,rows[0]);}
// Reference values are per piece; stock quantities remain metres, never square metres.
export function linearReferenceDraftV919(input){
 if(!input||input.enabled!==true)return null;
 const n=(value,label)=>{const result=Number(String(value??'').trim().replace(',','.'));if(!Number.isFinite(result)||result<=0||result>1e9)throw Error('Confira '+label+' da referência linear.');return result;};
 const widthCm=n(input.widthCm,'a largura'),lengthM=n(input.lengthM,'o comprimento');if(widthCm>2000||lengthM>1000)throw Error('Medidas de referência linear acima do limite.');
 const cents=(value,label,optional=false)=>{if(optional&&(value===null||value===undefined||String(value).trim()===''||Number(value)===0))return 0;const price=n(value,label),c=Math.round(price*100);if(!Number.isSafeInteger(c)||Math.abs(c-price*100)>1e-6)throw Error('Use até duas casas decimais no preço da peça de referência.');return c;};
 return {enabled:true,widthCm,lengthM,retailPieceCents:cents(input.retailPiece,'o varejo'),wholesalePieceCents:cents(input.wholesalePiece,'o atacado',true)};
}
export function linearReferenceValidV919(reference){
 if(reference?.enabled!==true)return null;
 const ref=linearReferenceDraftV919({enabled:true,widthCm:reference.widthCm,lengthM:reference.lengthM,retailPiece:Number(reference.retailPieceCents)/100,wholesalePiece:Number(reference.wholesalePieceCents||0)/100});return ref;
}
export function linearReferencePairV919(rule,width){
 const source=linearWidthSourceV921(rule,width),ref=source?null:linearReferenceValidV919(rule?.referenciaLinearV919);if(!source&&!ref)return null;
 const w=Number(String(width??'').replace(',','.'));if(!Number.isFinite(w)||w<=0||w>2000)throw Error('Informe a largura em cm para calcular o preço linear proporcional.');
 const factor=source?w/source.widthCm:w/ref.widthCm/ref.lengthM,retail=source?source.retail*factor:ref.retailPieceCents/100*factor,wholesale=source?source.wholesale*factor:ref.wholesalePieceCents/100*factor;
 if(![retail,wholesale].every(n=>Number.isFinite(n)&&n>=0&&n<=1e12))throw Error('Preço linear proporcional acima do limite.');return {retail,wholesale};
}
export function linearReferenceRuleV919(rule){
 const rows=linearWidthsValidV921(rule?.largurasLinearV921);if(rows)return {...rule,largurasLinearV921:rows,referenciaLinearV919:null,preco:rows[0].retail,precoVarejo:rows[0].retail,precoAtacado:rows[0].wholesale};
 const ref=linearReferenceValidV919(rule?.referenciaLinearV919);if(!ref)return rule;const pair=linearReferencePairV919({referenciaLinearV919:ref},ref.widthCm);return {...rule,referenciaLinearV919:ref,preco:pair.retail,precoVarejo:pair.retail,precoAtacado:pair.wholesale};
}
export function linearReferenceScaleV919(rule,factor){
 const rows=linearWidthsValidV921(rule?.largurasLinearV921);if(rows){if(!Number.isFinite(factor)||factor<=0)throw Error('Reajuste linear inválido.');return {largurasLinearV921:linearWidthsValidV921(rows.map(row=>({...row,retail:Math.round(row.retail*factor*100)/100,wholesale:Math.round(row.wholesale*factor*100)/100})))};}
 const ref=linearReferenceValidV919(rule?.referenciaLinearV919);if(!ref)return {};if(!Number.isFinite(factor)||factor<=0)throw Error('Reajuste linear inválido.');return {referenciaLinearV919:{...ref,retailPieceCents:Math.round(ref.retailPieceCents*factor),wholesalePieceCents:Math.round(ref.wholesalePieceCents*factor)}};
}
export function linearValidateCatalogRulesV921(rules){
 const names=new Map();for(const rule of rules){const key=String(rule.tipo||'').trim().toLocaleLowerCase('pt-BR');const previous=names.get(key);if(previous&&(linearWidthEnabledV921(previous)||linearWidthEnabledV921(rule)))throw Error('Use um nome diferente em Produto e serviços para cada produto. Cadastre as larguras do mesmo produto em + Nova largura.');names.set(key,rule);}return rules;
}
