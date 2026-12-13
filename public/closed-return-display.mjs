// Presentation only: a returned closed volume is not a counted lastro or piece.
export function closedReturnQuantityV997(item,stock=[]){
 let closed=item.returnClosedVolumeV973===true;
 if(!closed&&Array.isArray(item._ids)&&item._ids.length){const ids=new Set(item._ids.map(String)),rows=stock.filter(row=>ids.has(String(row.id)));closed=rows.length===ids.size&&rows.every(row=>row.returnClosedVolumeV973===true);}
 if(!closed)return null;
 const volume=Number(item.volume);return Number.isFinite(volume)&&volume>=0?volume.toLocaleString('pt-BR',{maximumFractionDigits:6})+' m³ · Volume fechado':'Volume fechado a conferir';
}
