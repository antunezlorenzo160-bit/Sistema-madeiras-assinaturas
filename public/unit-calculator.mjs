// Count is the canonical measure of unit rows. It must never be interpreted as m³.
export function unitEntryV912(wood,input,dimensions=null){
 const q=Number(input),price=Number(wood?.preco),cents=Math.round(price*100);
 if(wood?.tipoCadastro!=='unidade'||!wood.id||!wood.bitolaUnidadeV910||!['1ª','2ª'].includes(wood.qualidade))throw Error('Selecione um produto por unidade com bitola e qualidade cadastradas.');
 if(String(input).trim()===''||!Number.isSafeInteger(q)||q<1||q>1000000)throw Error('Informe uma quantidade inteira de 1 a 1.000.000 unidades.');
 if(!Number.isFinite(price)||price<=0||!Number.isSafeInteger(cents)||Math.abs(price*100-cents)>1e-6||!Number.isSafeInteger(cents*q)||cents*q>100000000000000)throw Error('Confira o preço por unidade no cadastro.');
 let measureText=wood.bitolaUnidadeV910,physical={espessura:0,largura:0,comprimento:0},custom=false;
 if(dimensions&&Object.values(dimensions).some(v=>String(v??'').trim()!=='')){
  const raw=String(wood.bitolaUnidadeV910||'').match(/^(\d+(?:[.,]\d+)?)\s*(?:cm)?\s*[x×]\s*(\d+(?:[.,]\d+)?)\s*(?:cm)?(?:\s*[x×]\s*(\d+(?:[.,]\d+)?)\s*m?)?$/i);
  const defaults={espessura:Number(raw?.[1]?.replace(',','.')||0),largura:Number(raw?.[2]?.replace(',','.')||0),comprimento:Number(raw?.[3]?.replace(',','.')||0)};
  for(const key of Object.keys(physical)){
   const text=String(dimensions[key]??'').trim(),number=text?Number(text.replace(',','.')):defaults[key];
   if(text&&(!/^\d+(?:[.,]\d+)?$/.test(text)||!Number.isFinite(number)||number<=0||number>1000000))throw Error('Confira a bitola, a largura e o comprimento digitados.');
   physical[key]=number;custom ||= number!==defaults[key];
  }
  if(custom){const text=n=>n?String(n).replace('.',','):'—';measureText=text(physical.espessura)+' × '+text(physical.largura)+' cm × '+text(physical.comprimento)+' m';}
 }
 const value=cents*q/100;
 return {tipoMedida:'unidade',madeiraId:String(wood.id),madeira:custom?[wood.especie,wood.produto,measureText,wood.qualidade].filter(Boolean).join(' — '):wood.nome,especie:wood.especie||'',produto:wood.produto||'',qualidade:wood.qualidade,bitolaUnidadeV910:measureText,codigoProduto:wood.codigo||'',...physical,quantidade:q,volume:q,volumeReal:q,preco:price,valor:value,valorMaterial:value,valorServicos:0,valorEndireitamento:0,valorAplainamento:0,precoEndireitamento:0,precoAplainamento:0,compensarPerda:false,endireitamento:false,aplainamento:false,estadoMadeira:'seca'};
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
