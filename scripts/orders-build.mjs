import {readFileSync} from 'node:fs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
export function applyOrdersV1039(app){
 const replace=(from,to)=>{
  if(app.split(from).length!==2)throw Error('Orders V1039: missing or ambiguous anchor '+from.slice(0,100));
  app=app.replace(from,to);
 };
 replace('function renderOrcamentosGuardados(){','function renderOrcamentosGuardadosBaseV1039(){');
 replace('const dadosEscutadosV428=new Map();',read('ui/orders-confirmation.js')+'\nconst dadosEscutadosV428=new Map();');
 const start=app.indexOf("  const digitada=await pedirDataEntrega('Data prevista de entrega',");
 const end=app.indexOf('  const atualizado={...o,status:',start);
 if(start<0||end<start)throw Error('Orders V1039: confirmation boundary missing');
 app=app.slice(0,start)+'  const escolha=await pedirConfirmacaoPedidoV1039(o);\n  if(!escolha)return;\n  const atual=orcamentosGuardados.find(x=>x.id===id);\n  if(!atual||atual.status==="confirmado"||atual.status==="entregue")return;\n  const {dataEntrega,posicaoDesejada,posicaoPadrao}=escolha;\n\n'+app.slice(end);
 const signature='async function confirmarCompraOrcamento(id){';
 const fnStart=app.indexOf(signature),fnEnd=app.indexOf('\nasync function ',fnStart+signature.length);
 if(fnStart<0||fnEnd<0||app.slice(fnStart,fnEnd).trim().at(-1)!=='}')throw Error('Orders V1039: confirmation function boundary missing');
 let fn=app.slice(fnStart,fnEnd).trimEnd();
 fn=fn.slice(0,-1)+'  }finally{confirmacoesPedidosV1039.delete(id);}\n}';
 fn=fn.replace(signature,signature+'\n  if(confirmacoesPedidosV1039.has(id))return;\n  confirmacoesPedidosV1039.add(id);\n  try{');
 fn=fn.replace('const o=orcamentosGuardados.find(x=>x.id===id);if(!o)return;','const o=orcamentosGuardados.find(x=>x.id===id);if(!o||o.status==="confirmado"||o.status==="entregue")return;');
 app=app.slice(0,fnStart)+fn+app.slice(fnEnd);
 replace('function encerrarObservadoresV428(){','function encerrarObservadoresV428(){\n  atualizarEstadoPedidosV1039("carregando");');
 replace('function falhaObservadorV428(err,nome){','function falhaObservadorV428(err,nome){');
 replace('  encerrarObservadoresV428();\n  const codigo=String(err?.code||\'\');','  encerrarObservadoresV428();\n  atualizarEstadoPedidosV1039("erro");\n  const codigo=String(err?.code||\'\');');
 replace('    if(mudouOrcamento){\n      renderOrcamento();','    const primeiraListaPedidosV1039=estadoPedidosV1039!=="pronto";\n    estadoPedidosV1039="pronto";\n    if(primeiraListaPedidosV1039&&!mudouOrcamento)renderOrcamentosGuardados();\n    if(mudouOrcamento){\n      renderOrcamento();');
 replace("    console.warn('V46 sincronismo:',e);","    atualizarEstadoPedidosV1039('erro');\n    console.warn('V46 sincronismo:',e);");
 replace('</head>','<style id="orders-v1039">'+read('ui/orders-confirmation.css')+'</style></head>');
 return app;
}
