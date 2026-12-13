// Presentation only; never replace quantities or material keys used by stock/production.
export function closedVolumeDisplayV986(item){
 if((item.tipoMedida||item.tipoCadastro||'m3')!=='m3'||item.vendaFechadaM3!==true)return null;
 const fmt=value=>Number(value).toLocaleString('pt-BR',{maximumFractionDigits:6}),positive=value=>Number.isFinite(Number(value))&&Number(value)>0;
 const volume=[item.volume,item.volumeFechado].find(positive),thickness=positive(item.espessura)?fmt(item.espessura)+' cm':'Espessura a conferir',width=positive(item.largura)?fmt(item.largura)+' cm de largura':'largura mista',length=positive(item.comprimento||item.comp)?fmt(item.comprimento||item.comp)+' m':'Comprimento a conferir';
 return {quantidade:volume===undefined?'Volume a conferir':fmt(volume)+' m³',medidas:[thickness,width,length,'Volume fechado'].join(' · ')};
}
