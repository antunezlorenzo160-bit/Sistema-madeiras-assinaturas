// Display only: saved orders and delivered cards share this renderer, including PDF clones.
export function applyClosedOrderDisplayV972(app){
 if(app.includes('// CLOSED_ORDER_DISPLAY_V972'))return app;
 const start=app.indexOf('function htmlPlanilhaOrcamentoGuardado('),end=app.indexOf('\nfunction ',start+10);
 if(start<0||end<0)throw Error('Exibição de volume fechado: função do pedido ausente.');
 let part=app.slice(start,end);
 const anchor="    return subtotalAnterior+titulo+(tipo==='granel'";
 if(!part.includes(anchor))throw Error('Exibição de volume fechado: linha do pedido mudou.');
 part=part.replace(anchor, `    // CLOSED_ORDER_DISPLAY_V972
    if(tipo==='m3'&&x.vendaFechadaM3===true){
      const medidaFechada=Number(x.largura||0)>0
        ?numCm(x.espessura)+' × '+numCm(x.largura)+' cm'
        :numCm(x.espessura)+' cm · larg. mista';
      return subtotalAnterior+titulo+'<tr class="pedido-m3-linha"><td>—</td><td>'+medidaFechada+' · '+compOrcamento(x)+'<small style="display:block">Volume fechado</small></td><td>'+medida+'</td><td>—</td><td>'+moeda(x.valor)+'</td></tr>';
    }
`+anchor);
 return app.slice(0,start)+part+app.slice(end);
}
