function numeroProd(v){
  if(typeof v==='number')return Number.isFinite(v)?v:0;
  const n=Number(String(v??'').trim().replace(',','.').replace(/[^0-9.\-]/g,''));
  return Number.isFinite(n)?n:0;
}
function specsMaterialUsado(texto,item){
  const req={
    qtd:numeroProd(item.quantidade||item.qtd||item.pecas),
    esp:numeroProd(item.espessura),larg:numeroProd(item.largura),
    comp:numeroProd(item.comprimento||item.comp)
  };
  let t=String(texto||'').trim();
  if(!t)return {req,specs:[],atendidas:0,restantes:req.qtd,erros:[]};
  // Aceita o formato visual [ 2 × 30 ] [ 1 × 45 ] e também valores antigos.
  const grupos=[];
  const re=/\[([^\]]*)\]/g; let m;
  while((m=re.exec(t))) if(m[1].trim()) grupos.push(m[1].trim());
  if(!grupos.length) grupos.push(...t.split(/\s*\.\.\s*/).map(x=>x.trim()).filter(Boolean));
  const specs=[],erros=[];
  grupos.forEach((g,idx)=>{
    const partes=g.replace(/[xX×]/g,' ').trim().split(/\s+/).filter(Boolean);
    const vals=partes.map(numeroProd);
    let qtd=0,esp=req.esp,larg=req.larg,comp=req.comp;
    if(vals.length===2){
      qtd=vals[0];
      // V178: com 2 dados, o sufixo m identifica comprimento.
      // Ex.: [ 2 × 6m ] herda espessura + largura do pedido.
      // Sem m continua sendo quantidade × largura: [ 2 × 30 ].
      if(/m\s*$/i.test(partes[1])) comp=vals[1];
      else larg=vals[1];
    }
    else if(vals.length===3){qtd=vals[0];larg=vals[1];comp=vals[2];}
    else if(vals.length===4){[qtd,esp,larg,comp]=vals;}
    else {erros.push(`Especificação ${idx+1}: use 2, 3 ou 4 números.`);return;}
    if(!(qtd>0&&esp>0&&larg>0&&comp>0)){erros.push(`Especificação ${idx+1}: medida inválida.`);return;}
    // Quantas peças da linha original podem sair desta madeira usada.
    const porLarg=req.larg>0?Math.floor((larg+1e-9)/req.larg):0;
    const porComp=req.comp>0?Math.floor((comp+1e-9)/req.comp):0;
    const equiv=qtd*Math.max(0,porLarg)*Math.max(0,porComp);
    specs.push({qtd,esp,larg,comp,equiv});
  });
  const atendidas=Math.min(req.qtd,specs.reduce((a,x)=>a+x.equiv,0));
  const restantes=Math.max(0,req.qtd-atendidas);
  return {req,specs,atendidas,restantes,erros};
}
export function baixaCalculadaMaterial(item,texto){
  let c=specsMaterialUsado(texto,item);
  const ready=item.aplainadosProntosV1012;
  if(ready?.text){
    const text=/^\s*\d+\s*$/.test(ready.text)?`[ ${ready.text.trim()} × ${c.req.esp} × ${c.req.larg} × ${c.req.comp} ]`:ready.text;
    const parsed=specsMaterialUsado(text,item);
    const specs=parsed.specs.map(x=>({...x,acabamentoV992:'aplainado',estoqueOrigem:ready.stock}));
    const errors=[...c.erros,...parsed.erros];
    if(!['estoque1','estoque2'].includes(ready.stock))errors.push('Escolha o estoque dos aplainados prontos.');
    if(specs.some(x=>!Number.isSafeInteger(x.qtd)||x.esp<c.req.esp||x.larg<c.req.larg||x.comp<c.req.comp))errors.push('Confira as medidas reais das peças aplainadas.');
    const all=[...c.specs,...specs],equiv=all.reduce((sum,x)=>sum+x.equiv,0);
    if(equiv>c.req.qtd)errors.push('O material normal e os aplainados ultrapassam a quantidade do pedido.');
    c={...c,specs:all,erros:errors,atendidas:Math.min(c.req.qtd,equiv),restantes:Math.max(0,c.req.qtd-equiv)};
  }
  const linhas=c.specs.map(x=>({quantidade:x.qtd,espessura:x.esp,largura:x.larg,comprimento:x.comp,origem:'informado',equiv:x.equiv,...(x.acabamentoV992?{acabamentoV992:x.acabamentoV992,estoqueOrigem:x.estoqueOrigem}:{})}));
  if(c.restantes>0)linhas.push({quantidade:c.restantes,espessura:c.req.esp,largura:c.req.larg,comprimento:c.req.comp,origem:'restante',equiv:c.restantes});

  // V174 — sobras de produção: cálculo físico das peças remanescentes.
  // 1) sobra de largura em cada peça realmente usada (mínimo 5 cm);
  // 2) peças da medida pedida produzidas além da quantidade necessária;
  // 3) sobra de comprimento (mínimo 5 cm), quando o material usado é mais comprido.
  const sobras=[];
  c.specs.forEach((x,idx)=>{
    const porLarg=c.req.larg>0?Math.floor((x.larg+1e-9)/c.req.larg):0;
    const porComp=c.req.comp>0?Math.floor((x.comp+1e-9)/c.req.comp):0;
    if(!(porLarg>0&&porComp>0))return;
    const sobraLarg=x.larg-(porLarg*c.req.larg);
    const sobraComp=x.comp-(porComp*c.req.comp);
    // Material com 30 cm ou mais: corta antes a partir de 50 cm de sobra.
    // Material mais estreito: refila inteiro com sobra menor que 1 m.
    const limiteCorte=x.larg>=30-1e-9?0.5:1;
    const cortarAntes=sobraComp>=limiteCorte-1e-9;
    if(sobraLarg>=5-1e-9){
      sobras.push({tipo:'largura',quantidade:x.qtd*(cortarAntes?porComp:1),espessura:x.esp,largura:+sobraLarg.toFixed(4),comprimento:cortarAntes?c.req.comp:x.comp,origem:idx});
    }
    if(sobraComp>=0.05-1e-9){
      // O pedaço da ponta conserva a largura original quando cortado antes.
      // No refilo inteiro, ele já foi dividido nas larguras do pedido.
      sobras.push({tipo:'comprimento',quantidade:x.qtd*(cortarAntes?1:porLarg),espessura:x.esp,largura:cortarAntes?x.larg:c.req.larg,comprimento:+sobraComp.toFixed(4),origem:idx});
    }
  });
  const produzidas=c.specs.reduce((a,x)=>a+x.equiv,0);
  const excedentes=Math.max(0,produzidas-c.req.qtd);
  if(excedentes>0){
    sobras.push({tipo:'excedente',quantidade:excedentes,espessura:c.req.esp,largura:c.req.larg,comprimento:c.req.comp});
  }
  return {...c,linhas,sobras,produzidas,excedentes};
}
export function productionSurplusFingerprint(calc){
  return JSON.stringify([calc.linhas,calc.sobras]);
}

