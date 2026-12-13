import {creditEventsV978} from './customer-credit.mjs';
import {paymentDateV757} from './purchase-payments.mjs';
const saleReceiptUuidV807=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
export function normalizeSaleReceiptV807(input,totalCents,saleDate){
 if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).some(k=>!['mode','dueDate','paidDate','paidCents'].includes(k))||!['cash','credit','partial'].includes(input.mode))throw Error('Selecione à vista, a prazo ou recebimento parcial.');
 if(!Number.isSafeInteger(totalCents)||totalCents<=0||!paymentDateV757(saleDate))throw Error('Total ou data da venda inválidos.');
 const cash=input.mode==='cash',credit=input.mode==='credit',paidCents=cash?totalCents:credit?0:input.paidCents,dueDate=cash?null:input.dueDate,paidDate=credit?null:input.paidDate;
 if(!Number.isSafeInteger(paidCents)||paidCents<0||paidCents>totalCents||input.mode==='partial'&&(!paidCents||paidCents>=totalCents))throw Error('O recebimento parcial deve ser maior que zero e menor que o total.');
 if(!cash&&(!paymentDateV757(dueDate)||dueDate<saleDate))throw Error('Informe o vencimento a partir da data da venda.');
 if(!credit&&(!paymentDateV757(paidDate)||paidDate<saleDate))throw Error('Informe a data do recebimento a partir da data da venda.');
 return {mode:input.mode,dueDate,paidDate,paidCents};
}
export function saleSettlementV807(config,now,uid,eventId=config.id){
 if(!config.payment)return null;
 const terms=normalizeSaleReceiptV807(config.payment,config.totalCents,config.date);
 return {mode:terms.mode,dueDate:terms.dueDate,payments:terms.paidCents?[{id:eventId,date:terms.paidDate,amountCents:terms.paidCents,createdAt:now,createdBy:uid}]:[]};
}
export function saleReceivedCentsV807(entry,to='9999-12-31'){
 let paid=0;const ids=new Set();
 for(const row of entry.settlement?.payments||[]){if(!saleReceiptUuidV807.test(row.id||'')||ids.has(row.id)||!paymentDateV757(row.date)||!Number.isSafeInteger(row.amountCents)||row.amountCents<=0)throw Error('Recebimento de venda inconsistente.');ids.add(row.id);if(!row.voidedAt&&row.date<=to)paid+=row.amountCents;}
 if(!Number.isSafeInteger(paid)||paid>entry.amountCents)throw Error('Recebimentos acima do valor da venda.');return paid;
}
export function saleAccountsV807(entries,{from,to}){
 if(!paymentDateV757(from)||!paymentDateV757(to)||from>to)throw Error('Confira o período dos recebimentos.');
 let paidInPeriodCents=0,receivableCents=0,overdueCents=0,unknownCount=0,cancelledPaidCents=0;
 const rows=[];
 for(const entry of entries){
  if(entry.type!=='sale')continue;
  const paid=saleReceivedCentsV807(entry,to);
  for(const payment of entry.settlement?.payments||[])if(!payment.voidedAt&&payment.date>=from&&payment.date<=to)paidInPeriodCents+=payment.amountCents;
  if(entry.date>to)continue;
  if(entry.status==='cancelled'){cancelledPaidCents+=paid;if(paid)rows.push({...entry,paidCents:paid,receivableCents:0,paymentUnknown:false});continue;}
  if(entry.status!=='active')continue;
  const unknown=!entry.settlement,balance=saleBalanceV976(entry,to),remaining=unknown?null:balance.balanceCents;
  if(unknown)unknownCount++;else{receivableCents+=remaining;if(remaining&&entry.settlement.dueDate&&entry.settlement.dueDate<to)overdueCents+=remaining;}
  rows.push({...entry,paidCents:unknown?null:paid,receivableCents:remaining,returnedCents:balance.returnedCents,creditCents:balance.creditCents,appliedIncomingCents:balance.appliedIncomingCents,paymentUnknown:unknown});
 }
 for(const value of [paidInPeriodCents,receivableCents,overdueCents,cancelledPaidCents])if(!Number.isSafeInteger(value))throw Error('Limite do relatório de recebimentos atingido.');
 return {from,to,paidInPeriodCents,receivableCents,overdueCents,unknownCount,cancelledPaidCents,rows:rows.sort((a,b)=>(a.settlement?.dueDate||a.date).localeCompare(b.settlement?.dueDate||b.date))};
}

// Returns reduce receivables; they are never represented as money received.
export function saleReturnedCentsV976(entry,to='9999-12-31'){
 const adjustments=entry.settlement?.returnAdjustments||[];
 if(!Array.isArray(adjustments)||adjustments.length>500)throw Error('Confira o histórico financeiro das devoluções.');
 let total=0;const ids=new Set();
 for(const row of adjustments){
  if(!saleReceiptUuidV807.test(row.id||'')||ids.has(row.id)||!paymentDateV757(row.date)||!Number.isSafeInteger(row.amountCents)||row.amountCents<=0)throw Error('Devolução financeira inconsistente.');
  ids.add(row.id);if(!row.voidedAt&&row.date<=to)total+=row.amountCents;
 }
 if(!Number.isSafeInteger(total)||total>entry.amountCents)throw Error('Devoluções acima do valor original da venda.');
 return total;
}
export function saleBalanceV976(entry,to='9999-12-31'){
 const paidCents=saleReceivedCentsV807(entry,to),returnedCents=saleReturnedCentsV976(entry,to);
 const appliedIncomingCents=creditEventsV978(entry.settlement?.creditApplications,to),spentCents=creditEventsV978(entry.settlement?.creditDispositions,to,'outgoing');
 const settledCents=paidCents+appliedIncomingCents,netCents=entry.amountCents-returnedCents,earnedCreditCents=Math.max(0,settledCents-netCents);
 if(settledCents>entry.amountCents||spentCents>earnedCreditCents)throw Error('Este recebimento sustenta crédito já usado ou devolvido. Confira o acerto do crédito antes de alterá-lo.');
 return {paidCents,returnedCents,appliedIncomingCents,settledCents,netCents,balanceCents:Math.max(0,netCents-settledCents),earnedCreditCents,spentCents,creditCents:earnedCreditCents-spentCents};
}
export function returnAllocationV976(financial,materialCents){
 const {amountCents,paidCents,returnedCents}=financial;const funded=paidCents+(financial.appliedIncomingCents||0);
 if(![amountCents,paidCents,returnedCents,materialCents].every(Number.isSafeInteger)||Math.min(amountCents,paidCents,returnedCents,materialCents)<0||paidCents>amountCents||returnedCents+materialCents>amountCents)throw Error('Confira os valores e recebimentos da venda antes de devolver.');
 const balanceBeforeCents=Math.max(0,amountCents-funded-returnedCents),debtReductionCents=Math.min(materialCents,balanceBeforeCents),creditCents=materialCents-debtReductionCents;
 return {materialCents,debtReductionCents,creditCents,balanceBeforeCents,balanceAfterCents:balanceBeforeCents-debtReductionCents,paidCents,appliedIncomingCents:financial.appliedIncomingCents||0};
}
export function saleInstallmentsV976(entry,installments,to='9999-12-31'){
 const total=entry.amountCents,paid=saleReceivedCentsV807(entry,to);let pool=paid;
 const ids=new Set(),rows=installments.map(row=>{
  if(ids.has(row.number)||!Number.isSafeInteger(row.amountCents)||row.amountCents<=0)throw Error('Confira as parcelas da venda.');ids.add(row.number);
  const direct=(entry.settlement?.payments||[]).filter(p=>!p.voidedAt&&p.date<=to&&p.source?.parcela===row.number).reduce((sum,p)=>sum+p.amountCents,0);
  if(direct>row.amountCents)throw Error('Pagamento acima do valor da parcela.');pool-=direct;
  return {...row,paidCents:direct,remaining:row.amountCents-direct,returnReductionCents:0};
 });
 if(rows.reduce((sum,row)=>sum+row.amountCents,0)!==total||pool<0)throw Error('Parcelas e pagamentos não conferem com a venda.');
 for(const row of rows){const n=Math.min(pool,row.remaining);row.remaining-=n;row.paidCents+=n;pool-=n;}
 let incoming=creditEventsV978(entry.settlement?.creditApplications,to);
 for(const row of rows){const n=Math.min(incoming,row.remaining);row.remaining-=n;if(n)row.creditAppliedCents=n;incoming-=n;}
 let returned=saleReturnedCentsV976(entry,to);
 for(const row of [...rows].sort((a,b)=>String(a.dueDate||'').localeCompare(String(b.dueDate||''))||a.number-b.number)){const n=Math.min(returned,row.remaining);row.remaining-=n;row.returnReductionCents=n;returned-=n;}
 return rows;
}
