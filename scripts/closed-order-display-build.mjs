import {readFileSync} from 'node:fs';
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
        :numCm(x.espessura)+' cm · largura mista';
      return subtotalAnterior+titulo+'<tr class="pedido-m3-linha"><td>'+closedVolumeDisplayV986(x).quantidade+'</td><td>'+medidaFechada+' · '+compOrcamento(x)+'<small style="display:block">Volume fechado</small></td><td>'+medida+'</td><td>—</td><td>'+moeda(x.valor)+'</td></tr>';
    }
`+anchor);
 app=app.slice(0,start)+part+app.slice(end);
 const replace=(a,b)=>{if(!app.includes(a))throw Error('Exibição na produção: trecho ausente '+a.slice(0,100));app=app.replace(a,()=>b);};
 replace('function htmlPlanilhaOrcamentoGuardado(',readFileSync(new URL('../public/closed-volume-display.mjs',import.meta.url),'utf8').replaceAll('export ','')+'\nfunction htmlPlanilhaOrcamentoGuardado(');
 let begin=app.indexOf('function renderTelaProducao(){'),finish=app.indexOf('\nfunction ',begin+1);if(begin<0||finish<0)throw Error('Fila de produção ausente.');
 let queue=app.slice(begin,finish);
 queue=queue.replace('const serv=servicosProducaoTexto(i);','const serv=servicosProducaoTexto(i);const fechadoV986=closedVolumeDisplayV986(i);');
 queue=queue.replace("const medidaLinha=tipoLinha==='m2'","const medidaLinha=fechadoV986?escProd(fechadoV986.medidas):tipoLinha==='m2'");
 const qty="${(tipoLinha==='m2'?pecasLinha:qtd)?`• ${escProd(tipoLinha==='m2'?pecasLinha:qtd)}pç`:''}";
 if(!queue.includes(qty))throw Error('Quantidade da fila de produção mudou.');queue=queue.replace(qty,"${fechadoV986?'• '+escProd(fechadoV986.quantidade):"+qty.slice(2,-1)+'}');
 app=app.slice(0,begin)+queue+app.slice(finish);
 begin=app.indexOf('function producaoDirecionadaHtml(');finish=app.indexOf('function direcionarPedidoProducaoPC(',begin);if(begin<0||finish<0)throw Error('Produção direcionada ausente.');
 let directed=app.slice(begin,finish);
 directed=directed.replace('const servicos=servicosProducaoHtml(i);','const servicos=servicosProducaoHtml(i);const fechadoV986=closedVolumeDisplayV986(i);');
 const heading='<b>${escProd(qtd)} pç</b> • ${escProd(esp)} × ${escProd(larg)} × ${escProd(comp)}m';
 if(!directed.includes(heading))throw Error('Cabeçalho da produção direcionada mudou.');
 directed=directed.replace(heading,'<b>${fechadoV986?escProd(fechadoV986.quantidade):escProd(qtd)+" pç"}</b> • ${fechadoV986?escProd(fechadoV986.medidas):escProd(esp)+" × "+escProd(larg)+" × "+escProd(comp)+"m"}');
 directed=directed.replace('const resumo=calc.erros.length', 'const resumo=fechadoV986?`<div class="prod-dir-resumo">Pedido: ${escProd(fechadoV986.quantidade)} · Volume fechado. Informe as peças reais em Material usado.</div>`:calc.erros.length');
 directed=directed.replace('const baixa=calc.linhas.map((x,k)=>`', "const baixa=calc.linhas.map((x,k)=>fechadoV986&&x.origem!=='informado'?'':`");
 directed=directed.replace('const sobras=productionSurplusHtml(o,n,calc);',"const sobras=fechadoV986?'':productionSurplusHtml(o,n,calc);");
 app=app.slice(0,begin)+directed+app.slice(finish);
 begin=app.indexOf('function compartilharFilaPedidos(){');finish=app.indexOf('window.compartilharFilaPedidos=',begin);if(begin<0||finish<0)throw Error('Compartilhamento da produção ausente.');
 let share=app.slice(begin,finish);share=share.replace('itens.forEach(i=>{txt+=',"itens.forEach(i=>{const fechado=closedVolumeDisplayV986(i);if(fechado){txt+='• '+(i.especie||i.madeira||'')+' | '+fechado.quantidade+' | '+fechado.medidas+'\\n';return;}txt+=");
 app=app.slice(0,begin)+share+app.slice(finish);
 return app;
}
