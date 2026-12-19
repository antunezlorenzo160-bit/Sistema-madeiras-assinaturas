import {returnAllocationV976} from './sale-receipts.mjs';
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
export function returnPiecesV971(line,pieces){
 if((line.physical.tipoMedida||line.physical.tipoCadastro||'m3')!=='m3'||!Array.isArray(pieces)||!pieces.length||pieces.length>50)throw Error('Informe de 1 a 50 medidas de madeira por m³.');
 let volume=0,count=0;
 const rows=pieces.map(piece=>{
  const values=['espessura','largura','comprimento','quantidade'].map(key=>Number(String(piece[key]??'').replace(',','.')));
  const [espessura,largura,comprimento,quantidade]=values;
  if(values.some(n=>!Number.isFinite(n)||n<=0)||!Number.isSafeInteger(quantidade)||quantidade>1000000||espessura>1000||largura>1000||comprimento>100)throw Error('Confira bitola, largura, comprimento e quantidade inteira de peças.');
  if(line.scale===1&&['espessura','largura','comprimento'].some((key,i)=>Math.abs(Number(line.physical[key])-values[i])>1e-9))throw Error('Esta entrega foi registrada por peças. Use as mesmas medidas da entrega original.');
  const amount=espessura*largura*comprimento*quantidade/10000;
  volume+=amount;count+=quantidade;
  return {espessura,largura,comprimento,quantidade,volume:amount};
 });
 const units=line.scale===1?count:Math.round(volume*line.scale);
 if(!Number.isSafeInteger(units)||units<=0)throw Error('O volume calculado é menor que a precisão permitida.');
 return {rows,units,quantity:units/line.scale};
}
export function materialReturnV970(source,state,input){
 const maximum=input?.calculator===true&&input?.all===true?200:50;
 if(!input||!Array.isArray(input.lines)||!input.lines.length||input.lines.length>maximum||typeof input.refundServices!=='boolean'||!['estoque1','estoque2'].includes(input.stock)||typeof input.reason!=='string'||!input.reason.trim()||input.reason.length>1000)throw Error('Informe motivo, destino e os materiais válidos para a devolução.');
 if(input.lines.reduce((sum,item)=>sum+(Array.isArray(item.pieces)?item.pieces.length:1),0)>maximum)throw Error('A devolução ultrapassa o limite de medidas.');
 if(input.all===true){
  if(input.calculator!==true)throw Error('A devolução total precisa ser aberta pela calculadora.');
  const remaining=source.lines.filter(line=>line.soldUnits>(state?.returned?.[line.key]||0));
  if(input.lines.length!==remaining.length||remaining.some(line=>!input.lines.some(item=>item.key===line.key)))throw Error('Selecione todos os materiais com saldo para a devolução total.');
 }
 if(input.refundProcessingV992&&!input.lines.some(item=>source.processing?.[item.key]?.aplainado))throw Error('A devolução dos serviços está disponível somente para materiais aplainados.');
 const selected=new Set(),next={...(state?.returned||{})};let creditCents=0;const servicesReturnedV992={...(state?.servicesReturnedV992||{})};
 const lines=input.lines.map(item=>{
  const line=source.lines.find(row=>row.key===item.key);if(!line||selected.has(line.key))throw Error('Material inválido ou repetido.');selected.add(line.key);
  if(!['available','inspection','damaged'].includes(item.condition))throw Error('Confira a condição do material.');
  const measured=item.pieces?returnPiecesV971(line,item.pieces):null;
  const units=measured?measured.units:returnUnitsV970(item.quantity,line.scale),previous=next[line.key]||0;
  if(measured&&returnUnitsV970(item.quantity,line.scale)!==units)throw Error('A quantidade não confere com as peças informadas.');
  if(!Number.isSafeInteger(previous)||previous<0||previous+units>line.soldUnits)throw Error('A quantidade ultrapassa o que ainda pode ser devolvido.');
  if(input.all===true&&previous+units!==line.soldUnits)throw Error('A devolução total deve incluir todo o saldo restante de cada material.');
  if(input.calculator&&item.stock!==undefined&&(!['estoque1','estoque2'].includes(item.stock)||(!input.destinationV993&&source.stockOrigins?.[line.key]&&source.stockOrigins[line.key]!==item.stock)||(input.destinationV993&&item.stock!==input.stock)))throw Error('Confira o estoque de origem do material.');
  const basis=input.refundServices?line.totalCents:line.materialCents;
  if(!Number.isSafeInteger(basis)||basis<0)throw Error('O valor do material e dos serviços precisa de conferência na entrega original.');
  const materialAmountV992=returnRoundV970(basis,previous+units,line.soldUnits)-returnRoundV970(basis,previous,line.soldUnits);
  const processing=source.processing?.[line.key],serviceBasis=input.refundProcessingV992&&processing?.aplainado?processing.servicesCents:0;
  if(!Number.isSafeInteger(serviceBasis)||serviceBasis<0)throw Error('Confira os valores originais de aplainamento e endireitamento antes de devolver serviços.');
  const servicesCents=returnRoundV970(serviceBasis,previous+units,line.soldUnits)-returnRoundV970(serviceBasis,previous,line.soldUnits),amountCents=materialAmountV992+servicesCents;
  if(servicesCents)servicesReturnedV992[line.key]=(servicesReturnedV992[line.key]||0)+servicesCents;

  let physical=null;
  if(item.condition==='available'&&!measured){
   if(input.calculator&&item.closed===true&&(line.physical.tipoMedida||line.physical.tipoCadastro||'m3')==='m3'&&line.scale===1000000&&(line.physical.vendaFechadaM3||line.physical.lastroM3V825)){
    if(!line.physical.madeiraId)throw Error('Confira o cadastro do material.');
    physical={...line.physical,quantidade:0,volume:units/line.scale,volumeReal:units/line.scale,lastroM3V825:true,lastrosV826:1,vendaFechadaM3:false,returnClosedVolumeV973:true};
   }else physical=returnStockV970(line,units);
  }
  const physicalRows=measured&&item.condition==='available'?measured.rows.map(piece=>{
   const p={...line.physical,...piece,volumeReal:piece.volume};
   delete p.lastroM3V825;delete p.lastrosV826;delete p.vendaFechadaM3;
   return returnStockV970({physical:p,scale:1},piece.quantidade);
  }):null;
  next[line.key]=previous+units;creditCents+=amountCents;
  return {key:line.key,description:line.description,quantity:units/line.scale,units,scale:line.scale,unit:line.unit,condition:item.condition,creditCents:amountCents,materialCents:materialAmountV992,endireitadoV992:processing?.endireitado===true,...(servicesCents?{servicesCents,returnCents:amountCents}:{}),...(processing?.aplainado?{acabamentoV992:'aplainado'}:{}),physical,...(input.calculator?{stock:input.destinationV993?input.stock:source.stockOrigins?.[line.key]||item.stock||input.stock,...(input.destinationV993?{originStockV993:source.stockOrigins?.[line.key]||null}:{}),closed:item.closed===true}:{}),...(measured?{pieces:measured.rows,physicalRows}:{} )};
 });
 if(!Number.isSafeInteger(creditCents)||creditCents<0||creditCents>100000000000000)throw Error('Valor da devolução acima do limite.');
 const returnCents=creditCents,materialCents=lines.reduce((sum,line)=>sum+line.materialCents,0),servicesCents=returnCents-materialCents;
 let financial=null;
 if(source.financial){
  financial=returnAllocationV976(source.financial,returnCents);
  let debt=financial.debtReductionCents;
  for(const line of lines){line.debtReductionCents=Math.min(debt,line.returnCents??line.materialCents);line.creditCents=(line.returnCents??line.materialCents)-line.debtReductionCents;debt-=line.debtReductionCents;}
  creditCents=financial.creditCents;
 }
 return {lines,returned:next,servicesReturnedV992,servicesCents,returnCents,materialCents,creditCents,debtReductionCents:financial?.debtReductionCents||0,financial,reason:input.reason.trim(),stock:input.stock,refundServices:input.refundServices};
}


// Original calculator fields interpreted against one immutable sold line.
export function returnCalculatorEntryV973(line,state,fields){
 const kind=line.physical.tipoMedida||line.physical.tipoCadastro||'m3',mode=fields.mode;
 const n=key=>Number(String(fields[key]??'').replace(',','.'));
 let quantity,pieces,closed=false;
 if(kind==='m3'&&mode==='m3fechado'){
  if(line.scale!==1000000||!line.physical.vendaFechadaM3&&!line.physical.lastroM3V825)throw Error('Este material foi vendido por peças. Lance as medidas originais.');
  if(['espessura','largura','comprimento'].some(key=>fields[key]!==undefined&&String(fields[key]).trim()!==''&&Math.abs(n(key)-Number(line.physical[key]||0))>1e-9))throw Error('No volume fechado, mantenha as medidas da venda. Para informar outras medidas, mude para peças.');
  quantity=n('volume');closed=true;
 }else if(kind==='m3'&&mode==='m3'){
  pieces=[{espessura:n('espessura'),largura:n('largura'),comprimento:n('comprimento'),quantidade:n('quantidade')}];
  quantity=returnPiecesV971(line,pieces).quantity;
 }else if(kind===mode){
  if(kind==='granel'||kind==='linear'&&line.physical.linearTotalV744)quantity=n('volume');
  else{
   quantity=n('quantidade');
   const keys=kind==='unidade'?['espessura','largura','comprimento'].filter(key=>Number(line.physical[key])>0):kind==='m2'?['largura','comprimento']:kind==='linear'?['comprimento']:[];
   if(keys.some(key=>Math.abs(n(key)-Number(line.physical[key]))>1e-9))throw Error('Use as medidas da linha original da venda.');
  }
 }else throw Error('Selecione o modo correspondente ao material original.');
 const units=returnUnitsV970(quantity,line.scale),previous=state.returned[line.key]||0;
 if(previous+units>line.soldUnits)throw Error('A quantidade ultrapassa o saldo disponível para devolver.');
 return {key:line.key,quantity,condition:fields.condition,...(pieces?{pieces}:{}),...(closed?{closed:true}:{})};
}


export function returnAllEntriesV974(source,state,condition,stock){
 const lines=source.lines.filter(line=>line.soldUnits>(state.returned[line.key]||0));
 if(!lines.length)throw Error('Este documento não tem saldo para devolver.');
 return lines.map(line=>({
  key:line.key,quantity:(line.soldUnits-(state.returned[line.key]||0))/line.scale,condition,
  stock:source.stockOrigins?.[line.key]||stock,
  ...((line.physical.tipoMedida||line.physical.tipoCadastro||'m3')==='m3'&&line.scale===1000000&&(line.physical.vendaFechadaM3||line.physical.lastroM3V825)?{closed:true}:{})
 }));
}
export function returnRemainingTotalsV974(source,state){
 const totals={};
 for(const line of source.lines){
  const remaining=Math.max(0,line.soldUnits-(state.returned[line.key]||0))/line.scale,p=line.physical,kind=p.tipoMedida||p.tipoCadastro||'m3';
  if(!remaining)continue;
  const unit=kind==='unidade'?'un.':kind==='m2'?'m²':kind==='linear'?'m':'m³';
  const amount=line.scale!==1||kind==='unidade'?remaining:kind==='m3'?Number(p.espessura)/100*Number(p.largura)/100*Number(p.comprimento)*remaining:kind==='m2'?Number(p.largura)/100*Number(p.comprimento)*remaining:kind==='linear'?Number(p.comprimento)*remaining:remaining;
  if(!Number.isFinite(amount)||amount<0)throw Error('Confira as medidas originais do documento.');
  totals[unit]=(totals[unit]||0)+amount;
 }
 return totals;
}
