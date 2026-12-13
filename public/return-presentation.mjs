import {returnMeasureDisplayV996} from './return-measure-display.mjs';
export function returnFinishTextV995(line){return [line.acabamentoV992==='aplainado'||line.aplainamento===true?'Aplainado':'',line.endireitadoV992===true||line.endireitamento===true?'Endireitado':''].filter(Boolean).join(' · ');}
export function returnUnpaidV995(receipt,appliedIncomingCents=undefined){return receipt.paymentSnapshot?.paidCents===0&&(receipt.paymentSnapshot.appliedIncomingCents??appliedIncomingCents)===0&&receipt.creditCents===0&&receipt.debtReductionCents>0;}
export function returnServicesCreditV995(receipt){const detailed=(receipt.lines||[]).some(line=>line.servicesCents!==undefined);return detailed?(receipt.lines||[]).reduce((sum,line)=>sum+Math.min(line.servicesCents||0,line.creditCents||0),0):Math.min(receipt.servicesCents||0,receipt.creditCents||0);}
export function returnReceiptBodyV995(receipt,presentation){
 const money=n=>(n/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}),unpaid=presentation?.unpaid??returnUnpaidV995(receipt),lines=presentation?.lines||receipt.lines,services=returnServicesCreditV995(receipt);
 const items=lines.map(line=>{
  const quantity=Number(line.quantity).toLocaleString('pt-BR',{maximumFractionDigits:6})+' '+line.unit;
  const detail=returnMeasureDisplayV996({produto:line.description,quantidade:quantity,medidas:(line.pieces||[]).map(piece=>piece.quantidade+' pç · '+piece.espessura+' × '+piece.largura+' cm × '+piece.comprimento+' m').join(' · ')});
  return line.description+(returnFinishTextV995(line)?' · '+returnFinishTextV995(line):'')+' · '+quantity+' · '+({available:'Material aprovado',inspection:'Em avaliação',damaged:'Danificado'})[line.condition]+' · Crédito '+money(line.creditCents||0)+(detail?'\n  '+detail:'');
 });
 return ['COMPROVANTE DE DEVOLUÇÃO',receipt.customer.name,receipt.date.split('-').reverse().join('/'),(receipt.kind==='order'?'Pedido: ':'Carregamento: ')+receipt.sourceId,'Referência: '+receipt.id,'Motivo: '+receipt.reason,...(unpaid?['Documento em aberto: não havia pagamento registrado na data da devolução. Não houve valor a reembolsar nem crédito gerado; a devolução foi abatida do saldo a pagar.']:[]),...items,'Crédito registrado: '+money(receipt.creditCents||0),...(!unpaid&&services?['Serviços incluídos no crédito: '+money(services)]:[]),...(!unpaid&&receipt.debtReductionCents?['Abatimento da dívida: '+money(receipt.debtReductionCents)]:[]),...(receipt.pickupCents?['Coleta informada: '+money(receipt.pickupCents)+' · registro separado']:[])].join('\n');
}
