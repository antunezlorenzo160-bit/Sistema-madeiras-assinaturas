export function unitPriceV968(wood,dimensions={}){
 const base=Number(wood?.preco||0),reference=wood?.unitReferenceV968;
 if(!reference)return base;
 const baseCents=Math.round(base*100);
 if(!Number.isFinite(base)||base<=0||!Number.isSafeInteger(baseCents)||Math.abs(base*100-baseCents)>1e-6)throw Error('Confira o preço da unidade de referência.');
 let factor=1;
 for(const key of ['espessura','largura','comprimento']){
  const ref=Number(reference[key]),raw=String(dimensions?.[key]??'').trim(),value=raw?Number(raw.replace(',','.')):ref;
  if(!Number.isFinite(ref)||ref<=0||ref>1000000)throw Error('Confira as medidas de referência no cadastro.');
  if(!Number.isFinite(value)||value<=0||value>1000000||raw&&!/^\d+(?:[.,]\d+)?$/.test(raw))throw Error('Confira as medidas digitadas.');
  factor*=value/ref;
 }
 const amount=baseCents*factor,cents=Math.round(amount+Number.EPSILON*Math.abs(amount)*4);
 if(!Number.isSafeInteger(cents)||cents<1||cents>100000000000000)throw Error('O preço proporcional precisa ser de pelo menos R$ 0,01 e estar dentro do limite permitido.');
 return cents/100;
}
// Count is the canonical measure of unit rows. It must never be interpreted as m³.
export function unitEntryV912(wood,input,dimensions=null){
 const q=Number(input),price=unitPriceV968(wood,dimensions),cents=Math.round(price*100);
 if(wood?.tipoCadastro!=='unidade'||!wood.id||!wood.bitolaUnidadeV910||!['1ª','2ª'].includes(wood.qualidade))throw Error('Selecione um produto por unidade com bitola e qualidade cadastradas.');
 if(String(input).trim()===''||!Number.isSafeInteger(q)||q<1||q>1000000)throw Error('Informe uma quantidade inteira de 1 a 1.000.000 unidades.');
 if(!Number.isFinite(price)||price<=0||!Number.isSafeInteger(cents)||Math.abs(price*100-cents)>1e-6||!Number.isSafeInteger(cents*q)||cents*q>100000000000000)throw Error('Confira o preço por unidade no cadastro.');
 let measureText=wood.bitolaUnidadeV910,physical={espessura:0,largura:0,comprimento:0},custom=false;
 if(wood.unitReferenceV968||dimensions&&Object.values(dimensions).some(v=>String(v??'').trim()!=='')){
  dimensions=dimensions||{};
  const raw=String(wood.bitolaUnidadeV910||'').match(/^(\d+(?:[.,]\d+)?)\s*(?:cm)?\s*[x×]\s*(\d+(?:[.,]\d+)?)\s*(?:cm)?(?:\s*[x×]\s*(\d+(?:[.,]\d+)?)\s*m?)?$/i);
  const defaults=wood.unitReferenceV968||{espessura:Number(raw?.[1]?.replace(',','.')||0),largura:Number(raw?.[2]?.replace(',','.')||0),comprimento:Number(raw?.[3]?.replace(',','.')||0)};
  for(const key of Object.keys(physical)){
   const text=String(dimensions[key]??'').trim(),number=text?Number(text.replace(',','.')):defaults[key];
   if(text&&(!/^\d+(?:[.,]\d+)?$/.test(text)||!Number.isFinite(number)||number<=0||number>1000000))throw Error('Confira a bitola, a largura e o comprimento digitados.');
   physical[key]=number;custom ||= number!==defaults[key];
  }
  if(custom){const text=n=>n?String(n).replace('.',','):'—';measureText=text(physical.espessura)+' × '+text(physical.largura)+' cm × '+text(physical.comprimento)+' m';}
 }
 const value=cents*q/100;
 return {tipoMedida:'unidade',madeiraId:String(wood.id),madeira:custom?[wood.especie,wood.produto,measureText,wood.qualidade].filter(Boolean).join(' — '):wood.nome,especie:wood.especie||'',produto:wood.produto||'',qualidade:wood.qualidade,bitolaUnidadeV910:measureText,codigoProduto:wood.codigo||'',...(wood.unitReferenceV968?{unitPricingReferenceV968:{...wood.unitReferenceV968,precoBase:Number(wood.preco)}}:{}),...physical,quantidade:q,volume:q,volumeReal:q,preco:price,valor:value,valorMaterial:value,valorServicos:0,valorEndireitamento:0,valorAplainamento:0,precoEndireitamento:0,precoAplainamento:0,compensarPerda:false,endireitamento:false,aplainamento:false,estadoMadeira:'seca'};
}
export function unitSameStockV912(a,b){
 if((a.tipoMedida||a.tipoCadastro)!=='unidade'&&(b.tipoMedida||b.tipoCadastro)!=='unidade')return null;
 return (a.tipoMedida||a.tipoCadastro)==='unidade'&&(b.tipoMedida||b.tipoCadastro)==='unidade'&&Boolean(a.madeiraId)&&String(a.madeiraId)===String(b.madeiraId)&&String(a.qualidade)===String(b.qualidade)&&String(a.bitolaUnidadeV910)===String(b.bitolaUnidadeV910);
}
export function unitStockCountV912(rows,id){return rows.filter(row=>row.tipoMedida==='unidade'&&String(row.madeiraId)===String(id)).reduce((sum,row)=>sum+Number(row.quantidade||0),0);}
export function unitQuantityTextV912(n){return Number(n||0).toLocaleString('pt-BR',{maximumFractionDigits:0})+' un.';}
export function unitRepriceV912(row){
 const q=Number(row.quantidade),price=Number(row.preco),cents=Math.round(price*100);
 if(!Number.isSafeInteger(q)||q<0||!Number.isFinite(price)||price<0||!Number.isSafeInteger(cents*q)||Math.abs(price*100-cents)>1e-6)throw Error('Confira a quantidade e o preço por unidade.');
 const value=cents*q/100;
 return {...row,volume:q,volumeReal:q,compensarPerda:false,valor:value,valorMaterial:value,valorServicos:0,valorEndireitamento:0,valorAplainamento:0,volumeAdicional:0,valorAdicional:0};
}
