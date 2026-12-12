import {readFileSync} from 'node:fs';
export function applyClosedOrderLoadV930(app){
 if(app.includes('// CLOSED_ORDER_LOAD_V930'))return app;
 const replace=(before,after)=>{if(!app.includes(before)||app.indexOf(before)!==app.lastIndexOf(before))throw Error('Closed order load anchor changed: '+before.slice(0,80));app=app.replace(before,()=>after);};
 replace('function prepararMaterialProducaoNaCalculadora(',readFileSync(new URL('../ui/closed-order-load.js',import.meta.url),'utf8')+'\nfunction prepararMaterialProducaoNaCalculadora(');
 replace('function clientePedidoCargaV926(row){\n const meta=row?.producaoPendenteV388;','function clientePedidoCargaV926(row){\n const meta=row?.producaoPendenteV388||row?.pedidoOrigemCargaV930;');
 replace('    const metaProd=(typeof producaoCalcPendente',"    const pedidoOrigem=closedOrderLoadMetaV930(item);\n    const metaProd=(typeof producaoCalcPendente");
 replace("...(clientePedido&&!String(item.compradorDestino||'').trim()?{compradorDestino:clientePedido}:{}),","...((clientePedido||pedidoOrigem?.clientePedido)&&!String(item.compradorDestino||'').trim()?{compradorDestino:clientePedido||pedidoOrigem.clientePedido}:{}),\n      ...(pedidoOrigem?{pedidoOrigemCargaV930:pedidoOrigem}:{}),");
 replace('  function atualizarFluxoCargaV388(somenteControles=false){','  function atualizarFluxoCargaV388(somenteControles=false){\n    renderClosedOrderLoadV930();');
 return app;
}
