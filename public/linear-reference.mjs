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
 const ref=linearReferenceValidV919(rule?.referenciaLinearV919);if(!ref)return null;
 const w=Number(String(width??'').replace(',','.'));if(!Number.isFinite(w)||w<=0||w>2000)throw Error('Informe a largura em cm para calcular o preço linear proporcional.');
 const factor=w/ref.widthCm/ref.lengthM,retail=ref.retailPieceCents/100*factor,wholesale=ref.wholesalePieceCents/100*factor;
 if(![retail,wholesale].every(n=>Number.isFinite(n)&&n>=0&&n<=1e12))throw Error('Preço linear proporcional acima do limite.');return {retail,wholesale};
}
export function linearReferenceRuleV919(rule){
 const ref=linearReferenceValidV919(rule?.referenciaLinearV919);if(!ref)return rule;const pair=linearReferencePairV919({referenciaLinearV919:ref},ref.widthCm);return {...rule,referenciaLinearV919:ref,preco:pair.retail,precoVarejo:pair.retail,precoAtacado:pair.wholesale};
}
export function linearReferenceScaleV919(rule,factor){
 const ref=linearReferenceValidV919(rule?.referenciaLinearV919);if(!ref)return {};if(!Number.isFinite(factor)||factor<=0)throw Error('Reajuste linear inválido.');return {referenciaLinearV919:{...ref,retailPieceCents:Math.round(ref.retailPieceCents*factor),wholesalePieceCents:Math.round(ref.wholesalePieceCents*factor)}};
}
