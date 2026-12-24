export function applyDeliveryReceiptOuterV765(html,root){
 const replace=(a,b)=>{if(!html.includes(a)||html.indexOf(a)!==html.lastIndexOf(a))throw Error('Trecho da assinatura mudou: '+a.slice(0,90));html=html.replace(a,()=>b);};
 replace('window.__v456CreateDeliverySignature=async orderId=>{',root+'\nwindow.__v456CreateDeliverySignature=async (orderId,action=\'mark-delivered\')=>{');
 replace("JSON.stringify({action:'create',orderId:String(orderId)})","JSON.stringify({action,orderId:String(orderId)})");
 replace('let pedidoAssinaturaCarregado=false;','let pedidoAssinaturaCarregado=false,assinaturaResumoHashV765;');
 replace("  const p=data.pedido,n=v=>", "  assinaturaResumoHashV765=data.previewHash;\n  const p=data.pedido,n=v=>");
 replace("  if(p.cliente)linha(conteudo,'p','Cliente: '+p.cliente);", "  if(p.empresa?.nome)linha(conteudo,'h3',p.empresa.nome);if(p.empresa?.cnpj)linha(conteudo,'p','CNPJ: '+p.empresa.cnpj);\n  if(p.cliente)linha(conteudo,'p','Cliente: '+p.cliente);");
 replace("tipo==='linear'?n(x.comprimento)+' m'", "tipo==='linear'?(x.linearTotalV744?'Metragem total':n(x.comprimento)+' m')");
 replace("(tipo==='granel'?'':n(x.quantidade)+' pç · ')", "(tipo==='granel'||x.linearTotalV744?'':n(x.quantidade)+' pç · ')");
 replace("document.getElementById('assinatura-concluida').textContent='Este pedido já foi confirmado.';}","document.getElementById('assinatura-concluida').textContent='Recebimento confirmado.';receiptPublicV765(data);}");
 replace("signatureImage:canvasAssinatura.toDataURL('image/png')", "signatureImage:canvasAssinatura.toDataURL('image/png'),previewHash:assinaturaResumoHashV765");
 replace("textContent=data.alreadySigned?'Este pedido já foi confirmado.':'Recebimento confirmado. Obrigado!';", "textContent='Recebimento confirmado. Obrigado!';await carregarPedidoAssinatura();");
 replace("}catch(e){st.textContent=String(e?.message||e);b.disabled=false;", "}catch(e){document.getElementById('assinatura-resumo-repetir').hidden=false;document.getElementById('assinatura-resumo-repetir').textContent='Recarregar pedido';st.textContent=String(e?.message||e);b.disabled=false;");
 // Public receipt retries share the browser cooldown without changing authenticated delivery actions.
 replace("const r=await fetch('/.netlify/functions/assinatura-entrega',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'preview',token:assinaturaTokenV683})});","const {publicAccessFetch}=await import('/public-access-wait.mjs?v=1032');const r=await publicAccessFetch('/.netlify/functions/assinatura-entrega',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'preview',token:assinaturaTokenV683})});");
 // This legacy address now serves signed receipts only. Pending delivery uses the promissory note.
 replace('<form id="assinatura-form-v683">','<form id="assinatura-form-v683" hidden inert>');
 replace('<h1>Confirmar recebimento do pedido</h1>','<h1>Comprovante de entrega</h1>');
 replace('Informe seu nome e desenhe sua assinatura para confirmar o recebimento.','A entrega é confirmada pelo link da promissória. Aqui você consulta comprovantes já assinados.');
 const submitStart=html.indexOf("document.getElementById('assinatura-form-v683').addEventListener('submit'");
 const submitEnd=html.indexOf('\nwindow.__v456Context=',submitStart);
 if(submitStart<0||submitEnd<0||!html.slice(submitStart,submitEnd).endsWith('});}'))throw Error('Envio antigo da assinatura não encontrado.');
 html=html.slice(0,submitStart)+'}'+html.slice(submitEnd);
 return html;
}
