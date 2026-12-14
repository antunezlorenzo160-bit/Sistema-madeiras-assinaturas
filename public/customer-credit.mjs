import {paymentDateV757} from './purchase-payments.mjs';
const creditUuidV978=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
export function creditMoneyV978(value){
 const text=String(value??'').trim().replace(',','.');
 if(!/^\d+(?:\.\d{1,2})?$/.test(text))throw Error('Informe o valor com até duas casas decimais.');
 const cents=Math.round(Number(text)*100);if(!Number.isSafeInteger(cents)||cents<=0||cents>100000000000)throw Error('Informe um valor válido.');return cents;
}
export function creditEventsV978(rows,to='9999-12-31',kind='incoming'){
 if(rows===undefined)return 0;
 if(!Array.isArray(rows)||rows.length>500)throw Error('Confira o histórico de uso do crédito.');
 let total=0;const ids=new Set();
 for(const row of rows){
  if(!creditUuidV978.test(row.id||'')||ids.has(row.id)||!paymentDateV757(row.date)||!Number.isSafeInteger(row.amountCents)||row.amountCents<=0||kind==='outgoing'&&!['refund','apply'].includes(row.type)||row.voidedAt&&!paymentDateV757(row.voidedDate))throw Error('Movimentação de crédito inconsistente.');
  ids.add(row.id);if(row.date<=to&&(!row.voidedAt||row.voidedDate>to))total+=row.amountCents;
 }
 if(!Number.isSafeInteger(total))throw Error('Limite do crédito atingido.');return total;
}
export function creditOrderSnapshotV978(order){
 const value={id:order.id,clientId:order.clienteIdV938||null,cliente:order.cliente||'',telefone:order.telefone||'',status:order.status||'pendente',excluded:order.excluido===true,itens:order.itens||[],desconto:order.desconto||0,acrescimo:order.acrescimoV950||null,...(order.exchangeV990?{exchangeV990:order.exchangeV990}: {})};
 const sort=v=>Array.isArray(v)?v.map(sort):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().filter(k=>v[k]!==undefined).map(k=>[k,sort(v[k])])):v;
 return JSON.stringify(sort(value));
}

// Presentation only: credit is payment, never a reduction of the item's commercial price.
export function creditDocumentSummaryV1002(order,totalCents){
 const applied=order?.creditAppliedV978,credit=applied||order?.creditIntentV978;
 if(!credit?.amountCents)return [];
 if(!Number.isSafeInteger(totalCents)||totalCents<0||!Number.isSafeInteger(credit.amountCents)||credit.amountCents<0||credit.amountCents>totalCents)throw Error('Confira o crédito e o total deste documento.');
 return [
  {label:applied?(order.exchangeV990?'Crédito utilizado na troca':'Crédito utilizado'):(order.exchangeV990?'Crédito previsto da devolução':'Crédito previsto'),cents:-credit.amountCents},
  {label:applied?'Diferença após crédito':'Diferença prevista a pagar',cents:totalCents-credit.amountCents}
 ];
}
