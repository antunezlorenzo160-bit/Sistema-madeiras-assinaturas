// Documentos combinados; não cria itens de estoque, carga ou lançamentos financeiros.
export function orderCustomerLabelV768(order){
 const direct=[order?.cliente,order?.clienteBusca,order?.nomeCliente,order?.clienteNome,order?.nome_cliente,order?.customerName].find(value=>typeof value==='string'&&value.trim());if(direct)return direct.trim();
 for(const field of ['dadosCliente','clienteDados','contato']){const value=order?.[field];if(!value||typeof value!=='object')continue;const name=[value.nome,value.cliente,value.name].find(v=>typeof v==='string'&&v.trim());if(name)return name.trim();}return '';
}
export const orderCustomerNameV767=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLocaleLowerCase('pt-BR').replace(/\s+/g,' ');
export const orderCustomerIdentifiedV768=name=>!['','cliente','cliente não informado','cliente nao informado','não informado','nao informado','sem cliente'].includes(orderCustomerNameV767(name));
export const orderLoadActiveV767=row=>row.excluido!==true&&!row.cargaArquivadaInconsistenteEm&&!['cancelado','cancelled','excluido'].includes(row.cargaStatus);
export const orderLoadDraftV767=row=>orderLoadActiveV767(row)&&row.cargaStatus==='montagem'&&!row.cargaBaixadaEm&&!row.cargaFechadaEm;
const finite=(v,label)=>{const n=Number(v||0);if(!Number.isFinite(n)||n<0||n>1e12)throw Error('Confira '+label+' no pedido.');return n;};
export function orderLineUnitsV767(item,forPromissory=false){
 const kind=item.tipoMedida||item.tipoCadastro||'m3';
 const measureUnit=kind==='linear'?'m':kind==='m2'?'m²':'m³';
 const measured=kind==='granel'||item.lastroM3V825===true||item.vendaFechadaM3===true||item.linearTotalV744===true;
 const volume=Number(item.volume)||(forPromissory?Number(kind==='granel'?item.volumeGranel:item.vendaFechadaM3?item.volumeFechado:0):0);
 const byVolume=measured||forPromissory&&Number(item.quantidade??0)===0&&volume>0;
 const total=finite(byVolume?volume:item.quantidade,'a quantidade');
 const fractionalPieces=forPromissory&&['m2','m3'].includes(kind);
 if(!['unidade','m3','m2','linear','granel'].includes(kind)||total<=0||!byVolume&&!fractionalPieces&&!Number.isSafeInteger(total))
  throw Error('A unidade ou a quantidade do pedido precisa de conferência.');
 return {kind,byVolume,total,unit:kind==='unidade'?'un.':byVolume?measureUnit:'pç',volume};
}
function rates(item,flag,key,value){if(!item[flag])return 0;if(item[key]!==undefined)return finite(item[key],'o serviço');const base=Number(item.valorMaterial);if(base>0&&item[value]!==undefined)return finite(item[value],'o serviço')/base*100;throw Error('O serviço do pedido está sem percentual salvo. Confira o pedido antes de importar.');}
// Largest remainder keeps the sum of rounded lines equal to the document total.
function centsParts(values,total=Math.round(values.reduce((s,n)=>s+n,0))){const result=values.map(Math.floor),delta=total-result.reduce((s,n)=>s+n,0);if(delta<0||delta>values.length)throw Error('Valores do pedido precisam de conferência.');const indexes=values.map((v,i)=>({i,rest:v-result[i]})).sort((a,b)=>b.rest-a.rest||a.i-b.i);for(let i=0;i<delta;i++)result[indexes[i].i]++;return result;}
export function orderSurchargeV950(order,baseCents){
 const value=order?.acrescimoV950;if(value==null)return {centavos:0,descricao:''};
 const invalid=()=>{throw Error('Confira o acréscimo e use até duas casas decimais.');};
 if(typeof value!=='object'||Array.isArray(value)||typeof value.descricao!=='string'||value.descricao.length>300)invalid();
 if(value.tipo==='percentual'){
  const percent=value.percentual,basis=Math.round(percent*100);
  if(typeof percent!=='number'||!Number.isFinite(percent)||percent<0||percent>100||Math.abs(percent*100-basis)>1e-7)throw Error('Informe um percentual entre 0 e 100, com até duas casas decimais.');
  if(baseCents!==undefined&&(!Number.isSafeInteger(baseCents)||baseCents<0||baseCents>100000000000000))invalid();
  const centavos=baseCents===undefined?0:Number((BigInt(baseCents)*BigInt(basis)+5000n)/10000n);
  return {tipo:'percentual',percentual:percent,centavos,descricao:value.descricao.trim()};
 }
 if(value.tipo!==undefined&&value.tipo!=='valor'||!Number.isSafeInteger(value.centavos)||value.centavos<0||value.centavos>100000000000000)invalid();
 return {centavos:value.centavos,descricao:value.descricao.trim()};
}
export function orderCommercialV767(order,forPromissory=false){
 if(!order||order.status!=='confirmado'||order.excluido===true||!Array.isArray(order.itens)||!order.itens.length||order.itens.length>400)throw Error('Escolha um pedido confirmado que ainda aguarda entrega.');
 const raw=order.itens.map((item,index)=>{
  let kind;
  try{({kind}=orderLineUnitsV767(item,forPromissory));}
  catch(error){
   if(!forPromissory)throw error;
   const species=item.especie||item.madeira;
   throw Error('Confira a unidade e a quantidade do item '+(index+1)+(species?' ('+species+')':'')+' do pedido.');
  }
  const amount=finite(item.valor,'o valor');let material=amount,end=0,apl=0,enc=0,friso=0;
  if(kind==='m3'&&!item.vendaFechadaM3){end=material*rates(item,'endireitamento','precoEndireitamento','valorEndireitamento')/100;apl=material*rates(item,'aplainamento','precoAplainamento','valorAplainamento')/100;}
  if(kind==='linear'){const e=rates(item,'encaixe','encaixePercentual','valorEncaixe'),f=rates(item,'friso','frisoPercentual','valorFriso');material=amount/(1+(e+f)/100);enc=material*e/100;friso=material*f/100;}
  return [material,end,apl,enc,friso];
 });
 const discount=finite(order.desconto,'o desconto');if(discount>100)throw Error('Desconto inválido no pedido.');const flattened=raw.flat().map(n=>n*100),gross=centsParts(flattened),sum=gross.reduce((s,n)=>s+n,0),discountCents=Math.round(sum*discount/100),net=centsParts(gross.map(n=>sum?n*(sum-discountCents)/sum:0),sum-discountCents);
 if(!Number.isSafeInteger(sum)||sum>100000000000000)throw Error('Valor do pedido acima do limite.');
 const surcharge=orderSurchargeV950(order,sum-discountCents);if(!Number.isSafeInteger(sum-discountCents+surcharge.centavos)||sum-discountCents+surcharge.centavos>100000000000000)throw Error('Valor do pedido acima do limite.');
 return {subtotalCents:sum,discountCents,...(surcharge.centavos?{surchargeCents:surcharge.centavos,surchargeDescription:surcharge.descricao}:{}),totalCents:sum-discountCents+surcharge.centavos,lines:raw.map((_,i)=>({grossCents:gross.slice(i*5,i*5+5).reduce((s,n)=>s+n,0),grossParts:gross.slice(i*5,i*5+5),parts:net.slice(i*5,i*5+5)}))};
}

export function orderDocumentV767(order){
 const values=orderCommercialV767(order);
 return {orderId:order.id,customer:orderCustomerLabelV768(order),subtotalCents:values.subtotalCents,discountCents:values.discountCents,...(values.surchargeCents?{surchargeCents:values.surchargeCents,surchargeDescription:values.surchargeDescription}:{}),totalCents:values.totalCents,lines:order.itens.map((item,index)=>{
  const fields=['madeira','especie','produto','tipoLinear','codigoProduto','qualidade','tipoMedida','tipoCadastro','bitolaUnidadeV910','quantidade','volume','comprimento','largura','espessura','linearTotalV744','vendaFechadaM3','lastroM3V825','lastrosV826','tipoBitolaV829','compensarPerda','comprimentoCobrado','preco','madeiraId','estadoMadeira'],kind=item.tipoMedida||item.tipoCadastro||'m3';
  const services=orderLineServicesV767(item,kind);
  return {...Object.fromEntries(fields.filter(k=>item[k]!==undefined).map(k=>[k,item[k]])),parts:values.lines[index].parts,services};
 })};
}

function orderLineServicesV767(item,kind){
  const definitions=kind==='m3'&&!item.vendaFechadaM3?[[1,'endireitamento','precoEndireitamento','valorEndireitamento','Endireitamento'],[2,'aplainamento','precoAplainamento','valorAplainamento','Aplainamento']]:kind==='linear'?[[3,'encaixe','encaixePercentual','valorEncaixe','Encaixe'],[4,'friso','frisoPercentual','valorFriso','Friso']]:[];
  return definitions.filter(([,flag])=>item[flag]===true).map(([part,flag,percent,value,label])=>({part,label,percent:rates(item,flag,percent,value)}));
}

export function orderPromissoriaItems(order,values){
 const number=(value,digits)=>Number(value).toLocaleString('pt-BR',{maximumFractionDigits:digits});
 return order.itens.map((item,index)=>{
  const {kind,byVolume,total,volume}=orderLineUnitsV767(item,true),{grossCents,grossParts}=values.lines[index];
  const especie=String(item.especie||item.madeira||'').split(/\s+(?:—|–|·)\s+/)[0].trim()||'Madeira';
  const dimensoes=[kind==='m3'?item.espessura:null,['m3','m2','linear'].includes(kind)?item.largura:null].filter(v=>Number(v)>0);
  const medidas=kind==='unidade'?[item.produto,item.bitolaUnidadeV910,item.qualidade].filter(Boolean).join(' · '):kind==='granel'?'A granel':kind==='linear'&&byVolume?'Metragem total'+(Number(item.largura)>0?' · '+number(item.largura,2)+' cm':''):[
    dimensoes.length?dimensoes.map(v=>number(v,2)).join(' × ')+' cm':'',
    Number(item.comprimento)>0?number(item.comprimento,3)+' m':''
  ].filter(Boolean).join(' · ');
  return {titulo:especie,medidas,quantidade:kind==='unidade'?number(total,0)+' un.':item.lastroM3V825?number(item.lastrosV826||1,0)+' Lstr':byVolume?'':number(total,Number.isInteger(total)?0:8)+' pç',
    volume:volume>0?number(volume,4)+' '+(kind==='unidade'?'un.':kind==='linear'?'m':kind==='m2'?'m²':'m³'):'—',
    centavos:grossCents,madeiraCentavos:grossParts[0],servicos:orderLineServicesV767(item,kind).map(({label,percent})=>label+' +'+number(percent,2)+'%')};
 });
}

