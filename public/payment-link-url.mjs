// Match the payment-link policy enforced by assinatura-promissoria on creation.
export function safePaymentLinkUrlV1023(value){
 if(typeof value!=='string'||value.length>2048)return '';
 try{
  const url=new URL(value.trim());
  if(url.protocol==='https:'&&!url.username&&!url.password&&url.hostname.includes('.'))return url.href;
 }catch{}
 return '';
}
