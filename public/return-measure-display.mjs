// Remove only a duplicate physical description, retaining different measured pieces.
export function returnMeasureDisplayV996(item){
 const text=String(item.medidas||''),n='(\\d+(?:[.,]\\d+)?)',original=String(item.produto||'').match(new RegExp(n+'\\s*cm\\s*esp\\.?\\s*×\\s*'+n+'\\s*cm\\s*larg\\.?\\s*×\\s*'+n+'\\s*m'));
 if(!original)return text;
 const br=value=>Number(String(value).replaceAll('.','').replace(',','.')),piece=value=>Number(String(value).replace(',','.'));
 const dimensions=original.slice(1).map(br),pattern=new RegExp(n+'\\s*pç\\s*·\\s*'+n+'\\s*×\\s*'+n+'\\s*cm\\s*×\\s*'+n+'\\s*m','g'),matches=[...text.matchAll(pattern)],quantity=String(item.quantidade||'').match(new RegExp('^'+n+'\\s*pç$'));
 if(!quantity||!matches.length||matches.some(match=>match.slice(2,5).some((value,index)=>Math.abs(piece(value)-dimensions[index])>1e-9))||Math.abs(matches.reduce((sum,match)=>sum+piece(match[1]),0)-br(quantity[1]))>1e-9)return text;
 return text.replace(pattern,'').split('·').map(part=>part.trim()).filter(Boolean).join(' · ');
}
