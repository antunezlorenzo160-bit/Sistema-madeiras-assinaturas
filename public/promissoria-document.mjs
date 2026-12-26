const escapePromissoria=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const vencimentoDaPromissoria=value=>escapePromissoria(value.split('-').reverse().join('/'));
const valorPromissoria=cents=>(cents/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});

export const promissoriaCss = `
.promissoria-sheet{box-sizing:border-box;color:#16231b;background:white;border:1px solid #355845;padding:3mm;font:10pt/1.25 Arial,sans-serif;overflow-wrap:anywhere}
.promissoria-sheet h2,.promissoria-sheet h3,.promissoria-sheet th,.promissoria-band{background:#154423;color:white;margin:0;text-align:center;padding:1.2mm 2mm}
.promissoria-sheet h2{font-size:17pt}.promissoria-sheet h3{font-size:14pt}
.promissoria-sheet table{width:100%;border-collapse:collapse;margin:2mm 0;font:inherit;color:inherit!important;background:#fff!important;min-width:0}
.promissoria-sheet th,.promissoria-sheet td{border:1px solid #788b7e;padding:1mm 1.6mm;white-space:normal;background-image:none}
/* The desktop theme uses important colors on table cells, including dialogs. */
.promissoria-sheet td,.promissoria-sheet tbody tr:hover td{color:#16231b!important;background:#fff!important;border-color:#788b7e!important;text-shadow:none!important}
.promissoria-sheet th{color:#fff!important;background:#154423!important;border-color:#788b7e!important;text-shadow:none!important}
.promissoria-sheet .promissoria-money{text-align:right}
.promissoria-item-detail{display:block;color:#405549}
.promissoria-sheet .promissoria-order-items .promissoria-money{white-space:nowrap}
.promissoria-company{padding:2mm 0}.promissoria-company .v421-empresa-cab{display:flex;align-items:center;gap:4mm}
.promissoria-company img{max-width:44mm;max-height:25mm;object-fit:contain}
.promissoria-company .v421-empresa-nome{font-size:16pt;font-weight:bold;color:#154423}
.promissoria-total{padding:1.6mm;background:#e4ebe4;text-align:right;font-weight:bold;color:#154423}
.promissoria-cut{border:0;border-top:1px dashed #55645a;margin:4mm 0}
.promissoria-note{position:relative;display:grid;grid-template-columns:auto minmax(0,1fr);gap:2mm}
.promissoria-side{writing-mode:vertical-rl;transform:rotate(180deg);white-space:nowrap;font-weight:bold}
.promissoria-paid{position:absolute;z-index:1;top:50%;left:50%;transform:translate(-50%,-50%) rotate(-21deg);width:max-content;max-width:70%;box-sizing:border-box;color:rgba(0,0,0,.52);text-align:center;line-height:1.15;pointer-events:none}
.promissoria-paid strong,.promissoria-paid span{display:block}
.promissoria-paid strong{font-size:clamp(42px,13vw,90px);font-weight:900;letter-spacing:.06em;color:rgba(0,0,0,.25)}
.promissoria-paid span{font-size:13px;font-weight:700;overflow-wrap:anywhere}
.promissoria-paid time{font-size:12px}
.promissoria-sign{text-align:center;padding:2mm 0}.promissoria-sign img{display:block;margin:auto;width:85mm;max-width:100%;height:17mm;object-fit:contain}
.promissoria-sign span{display:block;border-top:1px solid;margin:auto;width: min(85mm,95%);padding-top:1mm;font-weight:bold}
.promissoria-sign img[hidden]{display:none}
.promissoria-sign:has(img[hidden]){padding-top:19mm}
@media print{.promissoria-sheet{print-color-adjust:exact;-webkit-print-color-adjust:exact}.promissoria-order-items tr,.promissoria-note{break-inside:avoid}}
`;

export function promissoriaSheet(numeroPedido, snapshot, vencimento, local, emissao, parcela=null, pagamento=null, recebidoPedidos=0,creditoNaEmissao=0){
  const {cliente,empresa,produtos,calc,totalPedidos,total,transporte}=snapshot;
  const data=parcela?vencimentoDaPromissoria(parcela.vencimento):vencimento?escapePromissoria(vencimento.split('-').reverse().join('/')):'—';
  const logo=typeof empresa.logoDataUrl==='string'&&/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(empresa.logoDataUrl)?empresa.logoDataUrl:'';
  const cabecalho=[empresa.cnpj&&'CNPJ '+empresa.cnpj,[empresa.logradouro,empresa.numero,empresa.bairro].filter(Boolean).join(' · '),[empresa.cidade,empresa.uf].filter(Boolean).join(' / '),[empresa.telefone,empresa.email,empresa.site].filter(Boolean).join(' · ')].filter(Boolean);

  const valor=valorPromissoria(total);
  const baseNota=parcela?parcela.centavos:total;
  if(!Number.isSafeInteger(creditoNaEmissao)||creditoNaEmissao<0||creditoNaEmissao>baseNota)throw Error('Confira o crédito aplicado à promissória.');
  const valorNota=valorPromissoria(baseNota-creditoNaEmissao);
  const endereco=[cliente.logradouro,cliente.numero,cliente.complemento,cliente.bairro,cliente.cep].filter(Boolean).join(' · ');
  const detailedItems=snapshot.origem==='pedido'||produtos.some(row=>row.medidas!==undefined);
  const rowsProdutos=produtos.map(({titulo,volume,centavos,quantidade,medidas,servicos,madeiraCentavos})=>{
    const detalhado=medidas!==undefined||snapshot.origem==='pedido'&&madeiraCentavos!==undefined;
    const nome=snapshot.origem==='pedido'?titulo.split(/\s+(?:—|–|·)\s+/)[0]:titulo;
    const produto=detalhado?[nome,quantidade,medidas].filter(Boolean).join(' · '):titulo;
    const percentuais=detalhado?servicos?.join(' · '):'';
    const volumeTexto=typeof volume==='string'?volume:volume>0?volume.toLocaleString('pt-BR',{minimumFractionDigits:4,maximumFractionDigits:4})+' m³':'—';
    const preco=servicos?.length&&madeiraCentavos!==undefined?`<span class="promissoria-item-detail">Madeira ${valorPromissoria(madeiraCentavos)}</span><strong>${valorPromissoria(centavos)}</strong>`:valorPromissoria(centavos);
    return `<tr><td>${escapePromissoria(produto)}${percentuais?`<span class="promissoria-item-detail">${escapePromissoria(percentuais)}</span>`:''}</td><td class="promissoria-money">${escapePromissoria(volumeTexto)}</td><td class="promissoria-money">${preco}</td></tr>`;
  }).join('');
  const resumo=[
    [snapshot.origem==='pedido'?'Subtotal do pedido':'Subtotal do carregamento',Math.round(calc.subtotal*100)],
    ['Desconto',-Math.round(calc.desconto*100)],
    ['Frete',Math.round(calc.frete*100)],
    ['Outras despesas',Math.round(calc.outras*100)],
    ['Pedidos incluídos',totalPedidos]
  ];
  const rows=resumo.filter(([,amount],index)=>index===0||amount!==0).map(([label,amount])=>
    `<tr><td colspan="2">${label}</td><td class="promissoria-money">${valorPromissoria(amount)}</td></tr>`
  ).join('');
  return `<article class="promissoria-sheet"${detailedItems?' data-promissoria-pedido':''}>
    <div class="promissoria-company"><div class="v421-empresa-cab">
      ${logo?`<img src="${logo}" alt="Logomarca">`:''}<div><div class="v421-empresa-nome">${escapePromissoria(empresa.nome)}</div>
      ${cabecalho.map(line=>`<div>${escapePromissoria(line)}</div>`).join('')}</div>
    </div></div>
    <h2>PEDIDO <small>nº ${escapePromissoria(numeroPedido)}</small></h2>
    <table><tbody>
      <tr><td><b>Cliente</b> ${escapePromissoria(cliente.nome)}</td><td><b>Telefone</b> ${escapePromissoria(cliente.telefone||'—')}</td></tr>
      <tr><td colspan="2"><b>Endereço</b> ${escapePromissoria(endereco||'—')}</td></tr>
      <tr><td><b>Cidade / UF</b> ${escapePromissoria([cliente.cidade,cliente.uf].filter(Boolean).join(' / ')||'—')}</td><td><b>Pagamento</b> Nota promissória</td></tr>
      <tr><td colspan="2"><b>Transporte</b> ${escapePromissoria(transporte||'—')}</td></tr>
    </tbody></table>
    <table${detailedItems?' class="promissoria-order-items"':''}><thead><tr><th>PRODUTO</th><th>${detailedItems?'VOLUME / ÁREA':'VOLUME'}</th><th>VALOR</th></tr></thead>
    <tbody>${rowsProdutos}</tbody><tfoot>${rows}</tfoot></table>
    <div class="promissoria-total">TOTAL DO PEDIDO: ${valor}</div>
    ${creditoNaEmissao>0?`<div class="promissoria-total">CRÉDITO UTILIZADO: − ${valorPromissoria(creditoNaEmissao)}</div><div class="promissoria-total">VALOR DA PROMISSÓRIA APÓS CRÉDITO: ${valorNota}</div>`:''}
    ${recebidoPedidos>0&&!pagamento&&!creditoNaEmissao?`<div class="promissoria-total">${snapshot.origem==='pedido'?'CRÉDITO UTILIZADO NO PEDIDO':'RECEBIDO NOS PEDIDOS INCLUÍDOS'}: ${valorPromissoria(recebidoPedidos)}</div>`:''}
    <hr class="promissoria-cut">
    <section class="promissoria-note"><div class="promissoria-band promissoria-side">REPÚBLICA FEDERATIVA DO BRASIL</div><div>
      <h3>NOTA PROMISSÓRIA${parcela?` · PARCELA ${escapePromissoria(parcela.numero)}/${escapePromissoria(parcela.quantidade)}`: ''}</h3>
      <table><tbody>
        <tr><td><b>Número</b> ${escapePromissoria(numeroPedido)}</td><td><b>Vencimento</b> ${data}</td><td><b>Valor</b> ${valorNota}</td></tr>
        <tr><td colspan="3"><b>Empresa</b> ${escapePromissoria(empresa.nome)}${empresa.cnpj?' · CNPJ '+escapePromissoria(empresa.cnpj):''}</td></tr>
        <tr><td colspan="3"><b>Cliente</b> ${escapePromissoria(cliente.nome)}</td></tr>
        <tr><td colspan="3"><b>CPF / CNPJ</b> ${escapePromissoria(cliente.documento||'—')}</td></tr>
        <tr><td colspan="3"><b>Local e data de emissão</b> ${escapePromissoria(local||'—')} · ${escapePromissoria(emissao)}</td></tr>
        <tr><td colspan="3">Pagarei por esta nota promissória, no vencimento indicado, a ${escapePromissoria(empresa.nome)} ou à sua ordem, a quantia de ${valorNota}, em moeda corrente nacional. Local de pagamento: ${escapePromissoria(local||'—')}.</td></tr>
      </tbody></table>
      <div class="promissoria-sign"><img alt="Assinatura desenhada pelo cliente" hidden><span>Assinatura do cliente</span></div>
    </div>
    ${pagamento&&!pagamento.voided?`<div class="promissoria-paid">
      <strong>PAGO</strong><span>${escapePromissoria(empresa.nome)}</span>
      <time datetime="${escapePromissoria(pagamento.date)}">${vencimentoDaPromissoria(pagamento.date)}</time>
    </div>`:''}
    </section>
  </article>`;
}

export function promissoriaSignature(canvas){
  const ctx=canvas.getContext('2d');
  ctx.lineWidth=4;
  ctx.lineCap=ctx.lineJoin='round';
  let pointer=null, signed=false;
  const point=event=>{
    const box=canvas.getBoundingClientRect();
    return [(event.clientX-box.left)*canvas.width/box.width,(event.clientY-box.top)*canvas.height/box.height];
  };
  canvas.onpointerdown=event=>{
    if(pointer!==null||event.button!==0)return;
    pointer=event.pointerId;
    canvas.setPointerCapture(pointer);
    ctx.beginPath();
    ctx.moveTo(...point(event));
  };
  canvas.onpointermove=event=>{
    if(event.pointerId!==pointer)return;
    const next=point(event);
    ctx.lineTo(...next);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(...next);
    signed=true;
  };
  canvas.onlostpointercapture=()=>{pointer=null;};
  return {
    clear(){ctx.clearRect(0,0,canvas.width,canvas.height);signed=false;},
    image(){
      if(!signed)return '';
      const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
      let left=canvas.width,top=canvas.height,right=-1,bottom=-1;
      for(let y=0;y<canvas.height;y++){
        for(let x=0;x<canvas.width;x++){
          if(!pixels[(y*canvas.width+x)*4+3])continue;
          left=Math.min(left,x);top=Math.min(top,y);
          right=Math.max(right,x);bottom=Math.max(bottom,y);
        }
      }
      if(right<left)return '';
      const width=right-left+1,height=bottom-top+1;
      const scale=Math.min(1,784/width,184/height);
      const renderedWidth=width*scale,renderedHeight=height*scale;
      const image=document.createElement('canvas');
      image.width=Math.max(100,Math.ceil(renderedWidth)+16);
      image.height=Math.max(50,Math.ceil(renderedHeight)+16);
      image.getContext('2d').drawImage(canvas,left,top,width,height,
        (image.width-renderedWidth)/2,(image.height-renderedHeight)/2,renderedWidth,renderedHeight);
      return image.toDataURL('image/png');
    }
  };
}

export function promissoriaPrint(dialog, sheet, numeroPedido, status){
  const frame=document.createElement('iframe');
  frame.title='Impressão da promissória';
  frame.style.cssText='position:absolute;width:194mm;height:281mm;left:-10000px;border:0';
  frame.onload=async()=>{
    try{
      const doc=frame.contentDocument;
      await Promise.allSettled([...doc.images].map(img=>img.decode()));
      if(!dialog.isConnected){frame.remove();return;}
      const page=doc.querySelector('main'),content=page.firstElementChild;
      const scale=Math.min(1,(page.clientHeight-2)/content.offsetHeight);
      if(scale<0.7){
        if(!content.hasAttribute('data-promissoria-pedido'))throw Error('Este carregamento tem itens demais para um PDF legível em uma folha.');
        page.style.height='auto';
      }else content.style.zoom=String(scale);
      frame.contentWindow.addEventListener('afterprint',()=>frame.remove(),{once:true});
      frame.contentWindow.focus();
      frame.contentWindow.print();
    }catch(error){status.textContent=error.message;frame.remove();}
  };
  const parcela=sheet.querySelector('.promissoria-note h3')?.textContent.split(' · ')[1];
  frame.srcdoc=`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Promissória ${escapePromissoria(numeroPedido)}${parcela?` - ${escapePromissoria(parcela)}`: ''}</title>
    <style>${promissoriaCss} @page{size:A4;margin:8mm}body{margin:0}main{height:280mm;width:194mm}</style>
    <main>${sheet.outerHTML}</main></html>`;
  dialog.querySelector('iframe')?.remove();
  dialog.append(frame);
}

