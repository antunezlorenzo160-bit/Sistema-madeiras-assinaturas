import {PlatformError} from './platform.mjs';
import {orderCommercialV767,orderPromissoriaItems,orderCustomerLabelV768} from '../../../public/order-document.mjs';
import {creditDocumentSummaryV1002} from '../../../public/customer-credit.mjs';
import {purchasePacketCountV755} from '../../../public/stock-purchase.mjs';
const id=x=>typeof x==='string'&&/^[-\w]{1,180}$/.test(x);
const clean=x=>typeof x==='string'?x.slice(0,300):'';
const number=(v,d=4)=>Number(v||0).toLocaleString('pt-BR',{maximumFractionDigits:d});
const money=c=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(c/100);
const collections={orcamento:'sm2_orcamento_itens',carga:'sm2_carregamentos',plaina:'sm2_carregamentos',estoque1:'sm2_estoque1',estoque2:'sm2_estoque2',transferencia:'sm2_movimentos'};
const fail=()=>{throw new PlatformError(409,'Salve e sincronize o documento antes de compartilhar. Reabra os dados atualizados.');};
export async function verifiedSharedDocument(db,company,input,read){
 const source=input.source;
 if(!source||typeof source!=='object'||Array.isArray(source))fail();
 const get=async(collection,key)=>{
  if(!id(key))fail();
  const snap=await read(db.doc(`empresas/${company}/dados/${collection}/registros/${key}`)),row=snap.exists?snap.data():null;
  if(!row||row.excluido||row.empresaId&&row.empresaId!==company)fail();return row;
 };
 const profile=await read(db.doc(`empresas/${company}/dados/sm2_empresas_perfis_dev/registros/${company}`));
 const legal=await read(db.doc('empresas/'+company));
 const nome=clean(profile.data()?.nome||legal.data()?.nome||'');
 if(input.tipo!=='resumo'){
  if(Object.keys(source).some(k=>!['orderId','revision'].includes(k))||!id(source.orderId)||!Number.isSafeInteger(source.revision)||source.revision<0)fail();
  const order=await get('sm2_orcamentos_guardados',source.orderId);
  if(Number(order.atualizadoEm||order.criadoEm||0)!==source.revision)fail();
  if(!['pendente','confirmado','entregue'].includes(order.status))fail();
  if((input.tipo==='pedido')!==(order.status!=='pendente'))fail();
  let values,items;try{const commercial={...order,status:'confirmado'};values=orderCommercialV767(commercial,true);items=orderPromissoriaItems(commercial,values);}catch{fail();}
  const material=values.lines.reduce((sum,line)=>sum+line.grossParts[0],0),services=values.subtotalCents-material;
  const volumes=new Map();for(const row of order.itens){const kind=row.tipoMedida||row.tipoCadastro||'m3',unit=({m3:'m³',granel:'m³',m2:'m²',linear:'m',unidade:'un.'})[kind];const volume=Number(kind==='unidade'?row.quantidade:row.volume||0);if(!Number.isFinite(volume)||volume<0)fail();volumes.set(unit,(volumes.get(unit)||0)+volume);}
  const totais=[{rotulo:'Volume total',valor:[...volumes].map(([unit,value])=>number(value)+' '+unit).join(' · ')},{rotulo:'Subtotal',valor:money(material)},...(services?[{rotulo:'Serviços',valor:money(services)}]:[]),...(values.discountCents?[{rotulo:'Desconto',valor:'− '+money(values.discountCents)}]:[]),...(values.surchargeCents?[{rotulo:'Acréscimo',valor:money(values.surchargeCents)}]:[]),{rotulo:'Total',valor:money(values.totalCents)}];
  try{for(const row of creditDocumentSummaryV1002(order,values.totalCents))totais.push({rotulo:row.label,valor:(row.cents<0?'− ':'')+money(Math.abs(row.cents))});}catch{fail();}
  const contact=order.dadosCliente||order.clienteDados||{};
  return {tipo:input.tipo,nome,cliente:orderCustomerLabelV768(order),clienteDetalhes:['documento','logradouro','numero','complemento','bairro','cidade','uf','cep'].map(k=>clean(contact[k])).filter(Boolean).join(' · '),entrega:/^\d{4}-\d{2}-\d{2}$/.test(order.dataEntrega||'')?order.dataEntrega.split('-').reverse().join('/'):'a combinar',acrescimoDescricao:clean(values.surchargeDescription),itens:items.map((item,i)=>({produto:[clean(order.itens[i].madeira||order.itens[i].especie),clean(order.itens[i].produto),clean(order.itens[i].qualidade)].filter(Boolean).join(' · ')||item.titulo,quantidade:item.quantidade,medidas:item.medidas,volume:item.volume,servicos:item.servicos.join('\n'),valor:money(item.madeiraCentavos),valorComServicos:item.centavos!==item.madeiraCentavos?money(item.centavos):'',pacotes:packets(order.itens[i])})),totais};
 }
 const collection=collections[input.destino];
 if(!collection||Object.keys(source).some(k=>k!=='ids')||!Array.isArray(source.ids)||!source.ids.length||source.ids.length>500||new Set(source.ids).size!==source.ids.length)fail();
 const rows=[];for(const key of source.ids){const row=await get(collection,key);if(input.destino==='transferencia'&&(row.transferencia!==true||row.tipo!=='entrada'))fail();if(['carga','plaina'].includes(input.destino)&&row.destino&&row.destino!==input.destino)fail();rows.push(row);}
 const volumes=new Map();
 const itens=rows.map(row=>{
  const kind=row.tipoMedida||row.tipoCadastro||'m3',unit=({m3:'m³',granel:'m³',m2:'m²',linear:'m',unidade:'un.'})[kind];if(!unit)fail();
  const volume=Number(kind==='unidade'?row.quantidade:row.volume),quantity=Number(row.quantidade||0);
  if(!Number.isFinite(volume)||volume<0||!Number.isFinite(quantity)||quantity<0)fail();volumes.set(unit,(volumes.get(unit)||0)+volume);
  return {produto:[clean(row.madeira||row.especie),clean(row.produto),clean(row.qualidade)].filter(Boolean).join(' · ')||'Madeira',quantidade:kind==='granel'||row.linearTotalV744||row.vendaFechadaM3?'—':row.lastroM3V825?number(row.lastrosV826||1)+' Lstr':number(quantity)+(kind==='unidade'?' un.':' pç'),medidas:kind==='unidade'?clean(row.bitolaUnidadeV910):[Number(row.espessura)>0?number(row.espessura)+' cm':'',Number(row.largura)>0?number(row.largura)+' cm':'',Number(row.comprimento)>0?number(row.comprimento)+' m':''].filter(Boolean).join(' × '),volume:number(volume)+' '+unit,pacotes:packets(row)};
 });
 return {tipo:'resumo',nome,itens,totais:[{rotulo:'Volume total',valor:[...volumes].map(([unit,value])=>number(value)+' '+unit).join(' · ')},{rotulo:'Lançamentos',valor:String(rows.length)}]};
}
function packets(row){if((row.tipoMedida||row.tipoCadastro)!=='m2')return '';let count;try{count=row.purchasePacketsV755!==undefined?purchasePacketCountV755(row):Number(row.pacotes??(row.contadoComoPacote?1:0));}catch{fail();}if(!Number.isSafeInteger(count)||count<0)fail();return count?number(count)+' pk':'';}
