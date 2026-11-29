import {promissoriaCss,promissoriaSheet,promissoriaSignature,promissoriaPrint} from '../promissoria-document.mjs';

const [token,parte]=location.hash.slice(1).split('/');
const parcela=parte===undefined?undefined:Number(parte);
const main=document.querySelector('main'), preview=document.querySelector('#documento');
const dialog=main.querySelector('.signature-dialog'), open=main.querySelector('#abrir-assinatura');
const form=dialog.querySelector('form'), status=main.querySelector('#status');
const signatureStatus=dialog.querySelector('#status-assinatura'), close=dialog.querySelector('#fechar-assinatura');
const confirm=form.querySelector('[type="submit"]'), save=main.querySelector('#salvar');
const signature=promissoriaSignature(form.querySelector('canvas'));
const style=document.createElement('style');
style.textContent=promissoriaCss;
document.head.append(style);
let saved,paymentRequest;

async function request(action,additional={}){
  const response=await fetch('/.netlify/functions/assinatura-promissoria',{
    method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',
    signal:AbortSignal.timeout(20000),
    body:JSON.stringify({action,token,parcela,...additional})
  });
  const result=await response.json();
  if(!response.ok)throw new Error(result.error||'Não foi possível acessar a promissória.');
  return result;
}

function renderDocument(){
  const result=saved;
  const {numeroPedido,snapshot,vencimento,local,emissao}=result.document;
  preview.innerHTML=promissoriaSheet(numeroPedido,snapshot,vencimento,local,emissao,result.parcela?{...result.parcela,quantidade:result.document.parcelas.length}:null,result.payment,result.orderCreditCents);
  const pay=document.querySelector('#pagar-promissoria'),link=result.paymentLink;
  pay.hidden=!!result.payment||!link?.url?.startsWith('https://');
  if(pay.hidden)pay.removeAttribute('href');
  else{
    pay.href=link.url;
    pay.textContent='Pagar '+(link.amountCents/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
  }
  if(result.signedAt){
    const image=preview.querySelector('.promissoria-sign img');
    image.src=result.signature;
    image.hidden=false;
  }
}

const deliveryForm=document.querySelector('#confirmar-entrega'),deliveryStatus=document.querySelector('#status-entrega');
const deliveryConsent=form.elements.delivery;
const updateSignatureLabel=()=>{confirm.textContent=deliveryConsent.checked?'Confirmar assinatura e entrega':'Confirmar assinatura';};
deliveryConsent.onchange=updateSignatureLabel;
function renderDelivery(){
  const delivery=saved?.delivery;
  deliveryForm.hidden=!saved?.signedAt||!delivery?.canConfirm;
  deliveryConsent.disabled=!!saved?.signedAt||!delivery?.canConfirm;
  deliveryConsent.closest('label').hidden=deliveryConsent.disabled;
  if(deliveryConsent.disabled)deliveryConsent.checked=false;
  updateSignatureLabel();
  if(delivery?.confirmedAt){
    deliveryStatus.hidden=false;
    deliveryStatus.textContent='Entrega confirmada em '+new Date(delivery.confirmedAt).toLocaleString('pt-BR')+'.';
  }
}

function render(result){
  saved=result;
  renderDocument();
  renderDelivery();
  if(result.signedAt){
    status.textContent='Assinatura recebida pela empresa. Salve uma cópia em PDF.';
  }else{
    status.textContent='';
  }
  open.hidden=!!result.signedAt;
  save.hidden=!result.signedAt;
}

function refreshPayment(){
  if(!paymentRequest){
    paymentRequest=request('payment-status').then(({payment,orderCreditCents,paymentLink,delivery})=>{
      if(!saved.delivery?.confirmedAt)saved.delivery=delivery;
      renderDelivery();
      if(saved.payment?.date===payment?.date&&saved.orderCreditCents===orderCreditCents&&
        saved.paymentLink?.url===paymentLink?.url&&saved.paymentLink?.amountCents===paymentLink?.amountCents)return;
      saved={...saved,payment,orderCreditCents,paymentLink};
      renderDocument();
    }).finally(()=>{paymentRequest=null;});
  }
  return paymentRequest;
}

function refreshVisiblePayment(){
  if(!document.hidden&&saved)refreshPayment().catch(()=>{});
}

deliveryForm.onsubmit=async event=>{
  event.preventDefault();
  const button=deliveryForm.querySelector('button');
  if(button.disabled||!saved?.delivery?.canConfirm||!deliveryForm.reportValidity())return;
  button.disabled=true;
  deliveryStatus.hidden=false;
  deliveryStatus.textContent='Confirmando entrega…';
  try{
    const result=await request('confirm-delivery',{accepted:true});
    saved.delivery=result.delivery;
    renderDelivery();
  }catch(error){deliveryStatus.textContent=error.message;}
  finally{button.disabled=false;}
};

open.onclick=()=>{signatureStatus.textContent='';dialog.showModal();refreshVisiblePayment();};
close.onclick=()=>dialog.close();
dialog.addEventListener('cancel',event=>{if(confirm.disabled)event.preventDefault();});
form.querySelector('#limpar').onclick=()=>{signature.clear();signatureStatus.textContent='';};
form.onsubmit=async event=>{
  event.preventDefault();
  if(confirm.disabled||saved?.signedAt)return;
  const image=signature.image();
  if(!image){signatureStatus.textContent='Desenhe sua assinatura antes de confirmar.';return;}
  confirm.disabled=close.disabled=true;
  signatureStatus.textContent='Enviando assinatura…';
  try{
    const reviewedDetailedItems=saved.document.snapshot.produtos.some(row=>row.madeiraCentavos!==undefined);
    const acceptedDelivery=!deliveryConsent.disabled&&deliveryConsent.checked;
    const result=await request('sign',{accepted:true,signature:image,reviewedDetailedItems,acceptedDelivery});
    dialog.close();
    render({...result,payment:saved.payment,orderCreditCents:saved.orderCreditCents,paymentLink:saved.paymentLink,delivery:result.delivery??saved.delivery});
    refreshVisiblePayment();
  }
  catch(error){signatureStatus.textContent=error.message+' Você pode tentar novamente.';}
  finally{confirm.disabled=close.disabled=false;}
};
save.onclick=async()=>{
  if(!saved?.signedAt||save.disabled)return;
  save.disabled=true;
  try{
    await refreshPayment();
    promissoriaPrint(main,preview.firstElementChild,saved.document.numeroPedido,status);
  }catch(error){status.textContent=error.message;}
  finally{save.disabled=false;}
};

try{
  if(!/^[A-Za-z0-9_-]{43}$/.test(token))throw new Error('Link inválido. Peça o link de assinatura à empresa.');
  render(await request('view'));
  setInterval(refreshVisiblePayment,15000);
  document.addEventListener('visibilitychange',refreshVisiblePayment);
}catch(error){status.textContent=error.message;}
