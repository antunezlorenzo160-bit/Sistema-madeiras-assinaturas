export function unitWoodReadReferenceV968(row){
 const stored=row?.unitReferenceV968;
 if(stored)return {...stored};
 const raw=String(row?.bitolaUnidadeV910||'').trim().match(/^(\d+(?:[.,]\d+)?)\s*(?:cm)?\s*[x×]\s*(\d+(?:[.,]\d+)?)\s*(?:cm)?\s*[x×]\s*(\d+(?:[.,]\d+)?)\s*m?$/i);
 return raw?{espessura:Number(raw[1].replace(',','.')),largura:Number(raw[2].replace(',','.')),comprimento:Number(raw[3].replace(',','.'))}:null;
}
// Unit catalog: identity includes species, product, bitola and grade; never cubic volume.
export function unitWoodKeyV910(row){
 const key=v=>String(v||'').trim().normalize('NFC').toLocaleLowerCase('pt-BR').replace(/\s+/g,' ');
 return JSON.stringify([key(row.especie),key(row.produto),key(row.bitolaUnidadeV910),row.qualidade]);
}
export function unitWoodDraftV910(input,previous=null){
 const text=(v,label,max=160)=>{const value=String(v??'').trim();if(!value||value.length>max)throw Error('Confira '+label+'.');return value;};
 const especie=text(input.especie,'a espécie'),produto=text(input.produto,'o tipo do produto');
 let bitolaUnidadeV910,unitReferenceV968;
 if(Object.hasOwn(input,'unitEspessura')){
  unitReferenceV968={};
  for(const [key,field,label]of [['espessura','unitEspessura','a bitola'],['largura','unitLargura','a largura'],['comprimento','unitComprimento','o comprimento']]){
   const raw=String(input[field]??'').trim().replace(',','.'),n=Number(raw);
   if(!/^\d+(?:\.\d+)?$/.test(raw)||!Number.isFinite(n)||n<=0||n>1000000)throw Error('Confira '+label+' de referência.');
   unitReferenceV968[key]=n;
  }
  const prior=unitWoodReadReferenceV968(previous);
  const same=prior&&Object.keys(unitReferenceV968).every(key=>unitReferenceV968[key]===Number(prior[key]));
  bitolaUnidadeV910=same?previous.bitolaUnidadeV910:String(unitReferenceV968.espessura).replace('.',',')+' × '+String(unitReferenceV968.largura).replace('.',',')+' cm × '+String(unitReferenceV968.comprimento).replace('.',',')+' m';
 }else bitolaUnidadeV910=text(input.bitolaUnidadeV910,'a bitola');
 const qualidade=input.qualidade;if(!['1ª','2ª'].includes(qualidade))throw Error('Escolha a qualidade 1ª ou 2ª.');
 const number=(v,label,integer=false)=>{const raw=String(v??'').trim().replace(',','.');if(!/^\d+(?:\.\d+)?$/.test(raw))throw Error('Confira '+label+'.');const n=Number(raw);if(!Number.isFinite(n)||n<0||n>1e9||(integer&&!Number.isSafeInteger(n)))throw Error('Confira '+label+'.');return n;};
 const preco=number(input.preco,'o preço por unidade');if(preco<=0||Math.abs(preco*100-Math.round(preco*100))>1e-6)throw Error('Informe preço por unidade positivo, com até duas casas decimais.');
 const estoque=number(input.estoque,'a quantidade em unidades inteiras',true),minimo=number(input.minimo,'o estoque mínimo em unidades inteiras',true);
 const codigo=String(input.codigo||'').trim(),obs=String(input.obs||'').trim();if(codigo.length>100||obs.length>2000)throw Error('Código ou observação muito longo.');
 if(previous&&previous.tipoCadastro!=='unidade')throw Error('Este cadastro não é por unidade.');
 return {...previous,...(unitReferenceV968?{unitReferenceV968}:{}),tipoCadastro:'unidade',especie,produto,bitolaUnidadeV910,qualidade,nome:[especie,produto,bitolaUnidadeV910,qualidade].join(' — '),codigo,preco,estoque,minimo,obs};
}
