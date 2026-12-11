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
 const length=String(filters.comprimento||'').trim();
 const lengthNumber=Number(length.replace(',','.'));
 return rows.filter(row=>{
  if(row.tipoCadastro!=='unidade')return false;
  const measures=unitCatalogMeasuresV962(row);
  return (!filters.especie||normalize(row.especie)===normalize(filters.especie))
   &&(!filters.produto||normalize(row.produto)===normalize(filters.produto))
   &&(!filters.bitola||measures.bitola===filters.bitola)
   &&(!filters.largura||measures.largura===filters.largura)
   &&(!length||Number.isFinite(lengthNumber)&&lengthNumber>0&&measures.comprimento!==''&&Math.abs(Number(measures.comprimento)-lengthNumber)<1e-8);
 });
}
