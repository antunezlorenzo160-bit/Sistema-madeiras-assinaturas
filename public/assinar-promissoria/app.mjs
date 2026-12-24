import {publicAccessFetch} from '../public-access-wait.mjs?v=1032';
import {safePaymentLinkUrlV1023} from '../payment-link-url.mjs';
import {promissoriaCss,promissoriaSheet,promissoriaSignature,promissoriaPrint} from '../promissoria-document.mjs';

const [token,parte]=location.hash.slice(1).split('/');
let parcela=parte===undefined?undefined:Number(parte);
const main=document.querySelector('main'), preview=document.querySelector('#documento');
const installments=main.querySelector('#parcela-promissoria'),pay=main.querySelector('#pagar-promissoria');
const dialog=main.querySelector('.signature-dialog'), open=main.querySelector('#abrir-assinatura');
const form=dialog.querySelector('form'), status=main.querySelector('#status');
const signatureStatus=dialog.querySelector('#status-assinatura'), close=dialog.querySelector('#fechar-assinatura');
const confirm=form.querySelector('[type="submit"]'), save=main.querySelector('#salvar');
const gov=main.querySelector('#assinar-gov'),saveForGov=gov.querySelector('button');
const signature=promissoriaSignature(form.querySelector('canvas'));
const style=document.createElement('style');
style.textContent=promissoriaCss;
document.head.append(style);
let saved,paymentRequest,selectionVersion=0;
const money=cents=>(cents/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});

async function request(action,additional={}){
  const response=await publicAccessFetch('/.netlify/functions/assinatura-promissoria',{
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
  preview.innerHTML=promissoriaSheet(numeroPedido,snapshot,vencimento,local,emissao,result.parcela?{...result.parcela,quantidade:result.document.parcelas.length}:null,result.payment,result.orderCreditCents,result.issuedCreditCentsV1011||0);
  const link=result.paymentLink;
  const paymentUrl=safePaymentLinkUrlV1023(link?.url);
  pay.hidden=!!result.payment||!paymentUrl;
  if(pay.hidden)pay.removeAttribute('href');
  else{
    pay.href=paymentUrl;
    pay.textContent='Pagar '+money(link.amountCents);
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
  parcela=result.parcela?.numero;
  const plan=result.document.parcelas;
  installments.closest('label').hidden=!plan;
  if(plan){
    installments.replaceChildren(...plan.map(row=>new Option(
      'Parcela '+row.numero+'/'+plan.length+' · '+row.vencimento.split('-').reverse().join('/')+' · '+money(row.centavos),String(row.numero)
    )));
    installments.value=String(parcela);
  }
  renderDocument();
  renderDelivery();
  if(result.signedAt){
    status.textContent='Assinatura recebida pela empresa. Salve uma cópia em PDF.';
  }else{
    status.textContent='';
  }
  open.hidden=!!result.signedAt;
  save.hidden=!result.signedAt;
  gov.hidden=!!result.signedAt;
}

function refreshPayment(){
  if(!paymentRequest){
    const version=selectionVersion;
    const pending=request('payment-status').then(({payment,orderCreditCents,paymentLink,delivery})=>{
      if(version!==selectionVersion||!saved)return;
      if(!saved.delivery?.confirmedAt)saved.delivery=delivery;
      renderDelivery();
      if(saved.payment?.date===payment?.date&&saved.orderCreditCents===orderCreditCents&&
        saved.paymentLink?.url===paymentLink?.url&&saved.paymentLink?.amountCents===paymentLink?.amountCents)return;
      saved={...saved,payment,orderCreditCents,paymentLink};
      renderDocument();
    }).finally(()=>{if(paymentRequest===pending)paymentRequest=null;});
    paymentRequest=pending;
  }
  return paymentRequest;
}

function refreshVisiblePayment(){
  if(!document.hidden&&saved)refreshPayment().catch(error=>{if(error.status===429)status.textContent=error.message;});
}

installments.onchange=async()=>{
  const previous=saved;
  if(!previous)return;
  installments.disabled=true;
  parcela=Number(installments.value);
  selectionVersion++;
  paymentRequest=null;
  saved=null;
  preview.replaceChildren();
  open.hidden=save.hidden=pay.hidden=deliveryForm.hidden=deliveryStatus.hidden=gov.hidden=true;
  pay.removeAttribute('href');
  status.textContent='Carregando parcela…';
  try{render(await request('view'));}
  catch(error){
    render(previous);
    status.textContent=error.message;
  }
  finally{installments.disabled=false;}
};

deliveryForm.onsubmit=async event=>{
  event.preventDefault();
  const button=deliveryForm.querySelector('button');
  if(button.disabled||!saved?.delivery?.canConfirm||!deliveryForm.reportValidity())return;
  button.disabled=installments.disabled=true;
  deliveryStatus.hidden=false;
  deliveryStatus.textContent='Confirmando entrega…';
  try{
    const result=await request('confirm-delivery',{accepted:true});
    saved.delivery=result.delivery;
    renderDelivery();
  }catch(error){deliveryStatus.textContent=error.message;}
  finally{button.disabled=installments.disabled=false;}
};

open.onclick=()=>{signature.clear();form.reset();updateSignatureLabel();signatureStatus.textContent='';dialog.showModal();refreshVisiblePayment();};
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
async function savePdf(button){
  if(!saved||button.disabled||button.hidden||button===saveForGov&&gov.hidden)return;
  button.disabled=installments.disabled=true;
  try{
    await refreshPayment();
    promissoriaPrint(main,preview.firstElementChild,saved.document.numeroPedido,status);
  }catch(error){status.textContent=error.message;}
  finally{button.disabled=installments.disabled=false;}
}
save.onclick=()=>savePdf(save);
saveForGov.onclick=()=>savePdf(saveForGov);

try{
  if(!/^[A-Za-z0-9_-]{43}$/.test(token))throw new Error('Link inválido. Peça o link de assinatura à empresa.');
  render(await request('view'));
  setInterval(refreshVisiblePayment,15000);
  document.addEventListener('visibilitychange',refreshVisiblePayment);
}catch(error){status.textContent=error.message;}

