function promissoriaLoadProducts(items,anexos,copia){
  const groups=new Map();
  const format=(n,digits=4)=>Number(n).toLocaleString('pt-BR',{maximumFractionDigits:digits});
  const volumeUnit=kind=>kind==='unidade'?'un.':kind==='linear'?'m':kind==='m2'?'m²':'m³';
  const commercialKey=row=>JSON.stringify([chaveLinhaV392(row),chaveProdutoCopiaV400(row)]);
  const copies=new Map(copia?.linhas.map(row=>[commercialKey(row),row])||[]);
  const orderById=new Map(orcamentosGuardados.map(order=>[String(order.id),order]));
  const add=(row,source,total,material,services,cmdp,chargedLength)=>{
    if(!cmdp)chargedLength=0;
    const kind=row.tipoMedida||row.tipoCadastro||'m3';
    const title=String(row.madeira||row.especie||row.produto||'Madeira').trim();
    const length=Number(row.comprimento||0);
    const quantities=[row.espessura,row.largura,length].map(value=>Number(value||0));
    const base=Number(row.volume||0);
    const amount=Number(row.quantidade||0);
    const measured=['granel'].includes(kind)||row.vendaFechadaM3||row.linearTotalV744||row.lastroM3V825;
    const units=measured||!amount?base:amount;
    const key=JSON.stringify([source,row.madeiraId,title,kind,row.produto,row.qualidade,row.estadoMadeira,quantities,
      row.vendaFechadaM3,row.linearTotalV744,row.lastroM3V825,services,cmdp,chargedLength,
      row.preco,units?Number((total/units).toFixed(6)):total,
      material===null?null:units?Number((material/units).toFixed(6)):material]);
    if(!groups.has(key)){
      const dims=quantities.slice(0,2).filter((value,index)=>value>0&&(index===0?kind==='m3':['m2','m3'].includes(kind)));
      const measures=[dims.length?dims.map(value=>format(value)).join(' × ')+' cm':'',length>0?format(length)+' m':''].filter(Boolean).join(' · ');
      groups.set(key,{titulo:title,kind,medidas:kind==='unidade'?[row.bitolaUnidadeV910,row.qualidade].filter(Boolean).join(' · '):kind==='granel'?'A granel':row.linearTotalV744?'Metragem total':measures,
        quantity:0,volume:0,lastro:!!row.lastroM3V825,measured,servicos:cmdp?[...services,chargedLength>0?'CMDP '+format(chargedLength)+' m':'CMDP']:services,total:0,material:material===null?null:0});
    }
    const group=groups.get(key);
    group.quantity+=row.lastroM3V825?Number(row.lastrosV826||1):amount;
    group.volume+=base;
    group.total+=total;
    if(material!==null)group.material+=material;
  };
  const ordinary=[];
  for(const row of items){
    const meta=row.producaoPendenteV388;
    if(!meta?.pedidoId){ordinary.push(row);continue;}
    const order=orderById.get(String(meta.pedidoId));
    const original=order&&pedidoProducaoDados(order).itens[meta.itemIndex];
    const factors=copies.get(commercialKey(row));
    const originalValue=valorOriginalLinhaV399(row);
    const factor=copia?(factors?.valor?factors._valorComercial/factors.valor:0):1;
    const services=[
      ['Endireitamento',row.endireitamento,row.precoEndireitamento],['Aplainamento',row.aplainamento,row.precoAplainamento],
      ['Encaixe',row.encaixe,row.encaixePercentual],['Friso',row.friso,row.frisoPercentual]
    ].filter(([,active])=>active===true).map(([name,,percent])=>Number.isFinite(Number(percent))&&percent!=null?name+' +'+format(percent,2)+'%':name);
    const cmdp=meta.cmdpPedido??original?.compensarPerda??row.compensarPerda;
    const charged=Number(meta.comprimentoCobradoPedido??original?.comprimentoCobrado??row.comprimentoCobrado??0);
    const material=Number(row.valorMaterial);
    add(row,'carga',originalValue*factor,services.length&&row.valorMaterial!=null&&Number.isFinite(material)&&material>=0&&material<=originalValue?material*factor:null,services,cmdp===true,charged);
  }
  for(const order of anexos){
    for(const row of order.lines){
      const services=orderDocServicesV770(row).map(({label,percent})=>Number.isFinite(percent)?label+' +'+format(percent,2)+'%':label);
      add(row,'pedido',row.parts.reduce((sum,part)=>sum+part,0)/100,services.length?row.parts[0]/100:null,
        services,row.compensarPerda===true,Number(row.comprimentoCobrado||0));
    }
  }
  const summarized=[...gruposMedidasCargaV599(ordinary,false).values()].map(group=>{
    const kind=group.itens[0].tipoMedida||group.itens[0].tipoCadastro||'m3';
    const volume=['m3','granel'].includes(kind)?group.itens.reduce((sum,row)=>sum+numeroFisicoV418(row.volume),0):null;
    const value=group.itens.reduce((sum,row)=>{
      const original=valorOriginalLinhaV399(row),copy=copies.get(commercialKey(row));
      return sum+(copia?(copy?.valor?original*copy._valorComercial/copy.valor:0):original);
    },0);
    return {titulo:group.titulo,volume,total:value};
  });
  if(!groups.size)return summarized.map(({total,...row})=>({...row,centavos:Math.round(total*100)}));
  let accumulated=0;
  return [...summarized,...[...groups.values()].map(group=>({
    titulo:group.titulo,medidas:group.medidas,
    quantidade:group.kind==='unidade'?format(group.quantity)+' un.':group.lastro?format(group.quantity)+' Lstr':!group.measured&&group.quantity>0?format(group.quantity)+' pç':'',
    servicos:group.servicos,volume:group.volume>0?format(group.volume)+' '+volumeUnit(group.kind):'—',
    total:group.total,...(group.material===null?{}:{madeiraCentavos:Math.round(group.material*100)})
  }))].map(({total,...row})=>{
    const previous=Math.round(accumulated*100);
    accumulated+=total;
    return {...row,centavos:Math.round(accumulated*100)-previous};
  });
}

