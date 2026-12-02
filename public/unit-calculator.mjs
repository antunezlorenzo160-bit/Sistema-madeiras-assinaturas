// Count is the canonical measure of unit rows. It must never be interpreted as m³.
export function unitEntryV912(wood,input){
 const q=Number(input),price=Number(wood?.preco),cents=Math.round(price*100);
 if(wood?.tipoCadastro!=='unidade'||!wood.id||!wood.bitolaUnidadeV910||!['1ª','2ª'].includes(wood.qualidade))throw Error('Selecione um produto por unidade com bitola e qualidade cadastradas.');
 if(String(input).trim()===''||!Number.isSafeInteger(q)||q<1||q>1000000)throw Error('Informe uma quantidade inteira de 1 a 1.000.000 unidades.');
 if(!Number.isFinite(price)||price<=0||!Number.isSafeInteger(cents)||Math.abs(price*100-cents)>1e-6||!Number.isSafeInteger(cents*q)||cents*q>100000000000000)throw Error('Confira o preço por unidade no cadastro.');
 const value=cents*q/100;
 return {tipoMedida:'unidade',madeiraId:String(wood.id),madeira:wood.nome,especie:wood.especie||'',produto:wood.produto||'',qualidade:wood.qualidade,bitolaUnidadeV910:wood.bitolaUnidadeV910,codigoProduto:wood.codigo||'',largura:0,espessura:0,comprimento:0,quantidade:q,volume:q,volumeReal:q,preco:price,valor:value,valorMaterial:value,valorServicos:0,valorEndireitamento:0,valorAplainamento:0,precoEndireitamento:0,precoAplainamento:0,compensarPerda:false,endireitamento:false,aplainamento:false,estadoMadeira:'seca'};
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
