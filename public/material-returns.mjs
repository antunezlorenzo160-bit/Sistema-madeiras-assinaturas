export const RETURN_PHYSICAL_FIELDS_V970=['madeiraId','madeira','especie','produto','qualidade','bitolaUnidadeV910','codigoProduto','tipoMedida','tipoCadastro','largura','espessura','comprimento','quantidade','volume','volumeReal','estadoMadeira','lastroM3V825','lastrosV826','linearTotalV744','vendaFechadaM3','tipoBitolaV829','secagemDias','dataEntradaVerde','secagemPrevista'];
export function returnUnitsV970(value,scale=1){
 const n=Number(String(value??'').replace(',','.')),units=Math.round(n*scale);
 if(!Number.isFinite(n)||n<=0||!Number.isSafeInteger(units)||Math.abs(n*scale-units)>1e-5)throw Error('Informe uma quantidade válida, respeitando a unidade indicada.');
 return units;
}
export function returnRoundV970(amount,numerator,denominator){
 if(![amount,numerator,denominator].every(Number.isSafeInteger)||amount<0||numerator<0||denominator<=0)throw Error('Valor da devolução inválido.');
 return Number((BigInt(amount)*BigInt(numerator)+BigInt(Math.floor(denominator/2)))/BigInt(denominator));
}
export function returnAllocateV970(total,weights){
 const sum=weights.reduce((s,n)=>s+n,0);if(!Number.isSafeInteger(total)||total<0||!Number.isSafeInteger(sum)||sum<0||weights.some(n=>!Number.isSafeInteger(n)||n<0))throw Error('Confira os valores da entrega.');
 if(!sum){if(total)throw Error('Os valores da entrega não conferem.');return weights.map(()=>0);}
 const rows=weights.map((n,i)=>({i,value:Number(BigInt(total)*BigInt(n)/BigInt(sum)),remainder:BigInt(total)*BigInt(n)%BigInt(sum)}));
 const missing=total-rows.reduce((s,n)=>s+n.value,0);const order=[...rows].sort((a,b)=>a.remainder===b.remainder?a.i-b.i:a.remainder>b.remainder?-1:1);for(let i=0;i<missing;i++)order[i].value++;
 return rows.map(row=>row.value);
}
export function returnStockV970(line,units){
 const p=line.physical,q=units/line.scale,kind=p.tipoMedida||p.tipoCadastro||'m3';
 if(!p.madeiraId)throw Error('O item precisa de identificação do cadastro para voltar ao estoque disponível.');
 if(p.lastroM3V825||p.vendaFechadaM3)throw Error('Este item precisa de conferência das medidas físicas. Selecione Em avaliação.');
 if(line.scale!==1&&kind!=='granel'&&!(kind==='linear'&&p.linearTotalV744))throw Error('A quantidade por volume precisa de conferência física. Selecione Em avaliação.');
 if(kind==='granel')return {...p,quantidade:q,volume:q,volumeReal:q};
 if(kind==='linear'&&!p.produto)throw Error('Confira o tipo do material linear ou selecione Em avaliação.');
 if(kind==='linear'&&p.linearTotalV744)return {...p,quantidade:0,volume:q,volumeReal:q,comprimento:0};
 if(!Number.isSafeInteger(q)||q<=0)throw Error('A entrada no estoque disponível precisa de uma quantidade inteira de peças.');
 if(kind==='unidade'){if(!p.bitolaUnidadeV910||!['1ª','2ª'].includes(p.qualidade))throw Error('Confira a bitola e qualidade por unidade ou selecione Em avaliação.');return {...p,quantidade:q,volume:q,volumeReal:q};}
 if(!['m3','m2','linear'].includes(kind)||!(Number(p.comprimento)>0)||kind!=='linear'&&!(Number(p.largura)>0)||kind==='m3'&&!(Number(p.espessura)>0))throw Error('Confira as medidas físicas ou selecione Em avaliação.');
 const volume=kind==='m3'?q*Number(p.espessura)/100*Number(p.largura)/100*Number(p.comprimento):kind==='m2'?q*Number(p.largura)/100*Number(p.comprimento):q*Number(p.comprimento);
 return {...p,quantidade:q,volume,volumeReal:volume};
}
export function materialReturnV970(source,state,input){
 if(!input||!Array.isArray(input.lines)||!input.lines.length||input.lines.length>50||typeof input.refundServices!=='boolean'||!['estoque1','estoque2'].includes(input.stock)||typeof input.reason!=='string'||!input.reason.trim()||input.reason.length>1000)throw Error('Informe motivo, destino, valor a creditar e de 1 a 50 materiais.');
 const selected=new Set(),next={...(state?.returned||{})};let creditCents=0;
 const lines=input.lines.map(item=>{
  const line=source.lines.find(row=>row.key===item.key);if(!line||selected.has(line.key))throw Error('Material inválido ou repetido.');selected.add(line.key);
  if(!['available','inspection','damaged'].includes(item.condition))throw Error('Confira a condição do material.');
  const units=returnUnitsV970(item.quantity,line.scale),previous=next[line.key]||0;
  if(!Number.isSafeInteger(previous)||previous<0||previous+units>line.soldUnits)throw Error('A quantidade ultrapassa o que ainda pode ser devolvido.');
  const basis=input.refundServices?line.totalCents:line.materialCents;
  if(!Number.isSafeInteger(basis)||basis<0)throw Error('O valor do material e dos serviços precisa de conferência na entrega original.');
  const amountCents=returnRoundV970(basis,previous+units,line.soldUnits)-returnRoundV970(basis,previous,line.soldUnits);
  const physical=item.condition==='available'?returnStockV970(line,units):null;next[line.key]=previous+units;creditCents+=amountCents;
  return {key:line.key,description:line.description,quantity:units/line.scale,units,scale:line.scale,unit:line.unit,condition:item.condition,creditCents:amountCents,physical};
 });
 if(!Number.isSafeInteger(creditCents)||creditCents<0||creditCents>100000000000000)throw Error('Valor da devolução acima do limite.');
 return {lines,returned:next,creditCents,reason:input.reason.trim(),stock:input.stock,refundServices:input.refundServices};
}
