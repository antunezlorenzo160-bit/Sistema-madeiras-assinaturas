import {orderCommercialV767} from './order-document.mjs';
import {catalogPricePair,m3TypeChoicesV829,m3BitolaForType} from './document-pricing.mjs';
export {m3TypeChoicesV829};
const price=value=>{const n=Number(value||0);if(!Number.isFinite(n)||n<0||n>1e9)throw Error('Preço indisponível.');return n;};
const short=value=>String(value||'').trim().slice(0,160);
const rule=row=>({larguraRegra:short(row.larguraRegra??row.larguras),acimaDe:Number(row.acimaDe||0),comprimentoRegra:short(row.comprimentoRegra),percentual:Number(row.percentual??row.acrescimoPercentual??0),precoVarejo:price(row.precoVarejo??row.preco)});
// Public allowlist: never publishes cost, stock, supplier, customer or wholesale data.
export function publicWood(id,wood){
 const type=wood.tipoCadastro||'m3';if(wood.excluido||!['m3','m2','linear','unidade'].includes(type))throw Error('Produto não disponível para orçamento público.');
 return {id,nome:short(wood.nome),tipoCadastro:type,especie:short(wood.especie),produto:short(wood.produto),qualidade:short(wood.qualidade),bitolaUnidadeV910:short(wood.bitolaUnidadeV910),preco:price(wood.precoVarejo??wood.preco),precoBaseVarejoM3:price(wood.precoBaseVarejoM3),compensacaoPerdaAtiva:wood.compensacaoPerdaAtiva===true,
 bitolas:(wood.bitolas||[]).slice(0,100).map(bit=>({espessuraRegra:short(bit.espessuraRegra??bit.espessura),tipo:short(bit.tipo??bit.produto),precoVarejo:price(bit.precoVarejo??bit.preco),regrasLargura:(bit.regrasLargura||[]).slice(0,100).map(rule),regrasComprimento:(bit.regrasComprimento||[]).slice(0,100).map(rule)})),
 regrasM2:(wood.regrasM2||[]).slice(0,100).map(rule),regrasLinear:(wood.regrasLinear||[]).slice(0,100).map(row=>({...rule(row),tipo:short(row.tipo),encaixeAtivo:row.encaixeAtivo===true,frisoAtivo:row.frisoAtivo===true,encaixePercentual:price(row.encaixePercentual),frisoPercentual:price(row.frisoPercentual)}))};
}
const measure=(v,label,max=10000)=>{const n=Number(String(v??'').replace(',','.'));if(!Number.isFinite(n)||n<=0||n>max)throw Error('Confira '+label+'.');return n;};
export function publicServiceRates(input={}){
 return Object.fromEntries(['endireitamento','aplainamento'].map(key=>{const value=input[key];if(value===null||value===undefined)return [key,null];const rate=Number(value);if(!Number.isFinite(rate)||rate<0||rate>1000)throw Error('Confira os percentuais dos serviços com a madeireira.');return [key,rate];}));
}
export function publicQuote(items,woods,serviceInput={}){
 const services=publicServiceRates(serviceInput);
 if(!Array.isArray(items)||!items.length||items.length>80)throw Error('Informe de 1 a 80 medidas.');
 const rows=items.map(input=>{
  const wood=woods.find(row=>row.id===input.productId);if(!wood)throw Error('Produto indisponível. Atualize a página.');
  const tipoMedida=wood.tipoCadastro,q=measure(input.quantity,'a quantidade',10000);if(!Number.isSafeInteger(q))throw Error('A quantidade deve ser inteira.');
  const length=tipoMedida==='unidade'?0:measure(input.length,'o comprimento',100),width=['m3','m2'].includes(tipoMedida)?measure(input.width,'a largura',2000):0,thickness=tipoMedida==='m3'?measure(input.thickness,'a espessura',200):0;
  const product=tipoMedida==='linear'?short(input.type):wood.produto;
  if(tipoMedida==='linear'&&wood.regrasLinear.length&&!wood.regrasLinear.some(row=>row.tipo===product))throw Error('Escolha o tipo cadastrado do produto.');
  const bitType=tipoMedida==='m3'?short(input.type):'';
  const choices=tipoMedida==='m3'?m3TypeChoicesV829(wood.bitolas,thickness):[];if(choices.length&&!choices.includes(bitType))throw Error('Escolha o tipo cadastrado para esta espessura.');
  if(tipoMedida==='m3'&&wood.bitolas.length&&!m3BitolaForType(wood.bitolas,thickness,bitType))throw Error('Escolha uma espessura e tipo cadastrados.');
  for(const flag of ['cmdp','endireitamento','aplainamento','encaixe','friso'])if(input[flag]!==undefined&&typeof input[flag]!=='boolean')throw Error('Confira as opções de serviços e CMDP.');
  const cmdp=input.cmdp===undefined?wood.compensacaoPerdaAtiva:input.cmdp;
  if(cmdp&&(!wood.compensacaoPerdaAtiva||tipoMedida==='unidade'))throw Error('CMDP não está disponível para este produto.');
  if((input.endireitamento||input.aplainamento)&&tipoMedida!=='m3'||(input.encaixe||input.friso)&&tipoMedida!=='linear')throw Error('Serviço não disponível para esta unidade.');
  if(input.endireitamento&&services.endireitamento===null||input.aplainamento&&services.aplainamento===null)throw Error('Consulte a madeireira sobre este serviço.');
  const linearRule=tipoMedida==='linear'?wood.regrasLinear.find(rule=>rule.tipo===product):null;
  if(input.encaixe&&!linearRule?.encaixeAtivo||input.friso&&!linearRule?.frisoAtivo)throw Error('Serviço não disponível para este tipo linear.');
  const base={tipoMedida,madeiraId:wood.id,madeira:wood.nome,especie:wood.especie,produto:product,tipoBitolaV829:bitType,qualidade:wood.qualidade,bitolaUnidadeV910:wood.bitolaUnidadeV910,quantidade:q,comprimento:length,largura:width,espessura:thickness,estadoMadeira:'seca',compensarPerda:cmdp};
  const cc=cmdp&&tipoMedida!=='unidade'?Math.ceil((length-1e-9)*2)/2:length;
  const real=tipoMedida==='unidade'?q:tipoMedida==='linear'?length*q:width/100*length*q*(tipoMedida==='m3'?thickness/100:1),bill=tipoMedida==='unidade'?q:tipoMedida==='linear'?cc*q:width/100*cc*q*(tipoMedida==='m3'?thickness/100:1);
  const unitPrice=tipoMedida==='unidade'?wood.preco:catalogPricePair({...base,preco:0},wood).retail;
  if(!(unitPrice>0))throw Error('Esta medida precisa de consulta ao vendedor.');
  const material=bill*unitPrice;if(!Number.isFinite(material)||Math.round(material*100)<=0||material*100>1e12)throw Error('Valor acima do limite de simulação.');
  const end=input.endireitamento===true,apl=input.aplainamento===true,encaixe=input.encaixe===true,friso=input.friso===true;
  const endRate=end?services.endireitamento:0,aplRate=apl?services.aplainamento:0,encRate=encaixe?linearRule.encaixePercentual:0,frisoRate=friso?linearRule.frisoPercentual:0;
  const linearServices=material*(encRate+frisoRate)/100;
  return {...base,preco:unitPrice,volume:tipoMedida==='linear'?real:bill,volumeReal:real,comprimentoCobrado:cc,volumeAdicional:bill-real,valor:tipoMedida==='linear'?material+linearServices:material,valorMaterial:material,endireitamento:end,aplainamento:apl,precoEndireitamento:endRate,precoAplainamento:aplRate,encaixe,friso,encaixePercentual:encRate,frisoPercentual:frisoRate};
 });
 const commercial=orderCommercialV767({status:'confirmado',desconto:0,itens:rows},true);
 const priced=rows.map((row,index)=>{const parts=commercial.lines[index].grossParts,total=commercial.lines[index].grossCents,serviceCents=parts.slice(1).reduce((sum,value)=>sum+value,0);if(total>1e12)throw Error('Valor acima do limite de simulação.');return {...row,publicEstimateV916:true,valor:total/100,valorMaterial:parts[0]/100,valorServicos:serviceCents/100,valorEndireitamento:(row.tipoMedida==='linear'?parts[3]:parts[1])/100,valorAplainamento:(row.tipoMedida==='linear'?parts[4]:parts[2])/100,valorEncaixe:parts[3]/100,valorFriso:parts[4]/100,centavos:total,centavosMaterial:parts[0],centavosServicos:serviceCents,partesCentavos:parts};});
 if(commercial.totalCents>1e13)throw Error('Valor acima do limite.');return {items:priced,totalCents:commercial.totalCents};
}
