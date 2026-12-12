// Catalog dimensions are filters only. Entries keep the original registered ID/price.
export function unitCatalogMeasuresV962(row){
 const raw=String(row.bitolaUnidadeV910||'').trim();
 const n='(\\d+(?:[.,]\\d+)?)';
 const match=raw.match(new RegExp('^'+n+'\\s*(?:cm)?\\s*[x×]\\s*'+n+'\\s*(?:cm)?(?:\\s*[x×]\\s*'+n+'\\s*(?:m)?)?$','i'));
 if(!match)return {bitola:raw,largura:'',comprimento:''};
 const normalized=v=>String(Number(String(v).replace(',','.')));
 return {bitola:normalized(match[1]),largura:normalized(match[2]),comprimento:match[3]?normalized(match[3]):''};
}
export function unitCatalogRowsV962(rows,filters={}){
 const normalize=v=>String(v||'').trim().normalize('NFC').toLocaleLowerCase('pt-BR');
 const matchesMeasure=(stored,input)=>{
  const value=String(input??'').trim();if(!value)return true;
  const number=Number(value.replace(',','.'));
  return Number.isFinite(number)&&number>0&&stored!==''&&Number.isFinite(Number(stored))&&Math.abs(Number(stored)-number)<1e-8;
 };
 return rows.filter(row=>{
  if(row.tipoCadastro!=='unidade')return false;
  const measures=unitCatalogMeasuresV962(row);
  return (!filters.especie||normalize(row.especie)===normalize(filters.especie))
   &&(!filters.produto||normalize(row.produto)===normalize(filters.produto))
   &&matchesMeasure(measures.bitola,filters.bitola)
   &&matchesMeasure(measures.largura,filters.largura)
   &&matchesMeasure(measures.comprimento,filters.comprimento);
 });
}
