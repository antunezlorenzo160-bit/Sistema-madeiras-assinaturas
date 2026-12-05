import {catalogPricePair,applyDocumentPrices} from './document-pricing.mjs';
// A new quotation revision. Source rows and issued documents are immutable here.
export function crmRequote(document,woods,policy,services,charge){
 if(document?.status!=='pendente'||!Array.isArray(document.itens)||!document.itens.length)throw Error('Somente um orçamento em preparação pode ter os preços refeitos.');
 const prepared=document.itens.map(saved=>{
  const item=structuredClone(saved);delete item.publicEstimateV916;const wood=woods.find(w=>String(w.id)===String(item.madeiraId)&&!w.excluido);
  if(!wood)throw Error('Madeira indisponível no cadastro: '+(item.madeira||item.madeiraId||'não identificada')+'. Confira antes de reabrir.');
  const type=item.tipoMedida||'m3';let pair;
  if(type==='unidade')pair={retail:Number(wood.preco),wholesale:0,locked:true};
  else if(item.estadoMadeira==='verde')pair={retail:Number(wood.precoVerde),wholesale:0,locked:true};
  else pair=catalogPricePair({...item,preco:0},wood);
  if(!Number.isFinite(pair.retail)||pair.retail<=0)throw Error('Confira o preço atual de '+(wood.nome||item.madeira)+' no cadastro.');
  if(type==='linear'){
   const rule=(wood.regrasLinear||[]).find(r=>String(r.tipo||'')===String(item.produto||''));
   if(item.encaixe)item.encaixePercentual=Number(rule?.encaixePercentual||0);if(item.friso)item.frisoPercentual=Number(rule?.frisoPercentual||0);
  }
  item.precoEndireitamento=Number(services?.endireitamento||0);item.precoAplainamento=Number(services?.aplainamento||0);
  return {...item,preco:pair.retail,autoPriceV1:{...pair,policy:structuredClone(policy||{enabled:false,limits:{}})}};
 });
 const itens=applyDocumentPrices(prepared).map(item=>charge(item));
 if(itens.some(item=>!Number.isFinite(item.valor)||item.valor<0))throw Error('Confira os preços e serviços do orçamento.');
 return {...structuredClone(document),itens};
}
