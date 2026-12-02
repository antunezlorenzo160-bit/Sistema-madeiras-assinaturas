// Unit catalog: identity includes species, product, bitola and grade; never cubic volume.
export function unitWoodKeyV910(row){
 const key=v=>String(v||'').trim().normalize('NFC').toLocaleLowerCase('pt-BR').replace(/\s+/g,' ');
 return JSON.stringify([key(row.especie),key(row.produto),key(row.bitolaUnidadeV910),row.qualidade]);
}
export function unitWoodDraftV910(input,previous=null){
 const text=(v,label,max=160)=>{const value=String(v??'').trim();if(!value||value.length>max)throw Error('Confira '+label+'.');return value;};
 const especie=text(input.especie,'a espécie'),produto=text(input.produto,'o tipo do produto'),bitolaUnidadeV910=text(input.bitolaUnidadeV910,'a bitola');
 const qualidade=input.qualidade;if(!['1ª','2ª'].includes(qualidade))throw Error('Escolha a qualidade 1ª ou 2ª.');
 const number=(v,label,integer=false)=>{const raw=String(v??'').trim().replace(',','.');if(!/^\d+(?:\.\d+)?$/.test(raw))throw Error('Confira '+label+'.');const n=Number(raw);if(!Number.isFinite(n)||n<0||n>1e9||(integer&&!Number.isSafeInteger(n)))throw Error('Confira '+label+'.');return n;};
 const preco=number(input.preco,'o preço por unidade');if(preco<=0||Math.abs(preco*100-Math.round(preco*100))>1e-6)throw Error('Informe preço por unidade positivo, com até duas casas decimais.');
 const estoque=number(input.estoque,'a quantidade em unidades inteiras',true),minimo=number(input.minimo,'o estoque mínimo em unidades inteiras',true);
 const codigo=String(input.codigo||'').trim(),obs=String(input.obs||'').trim();if(codigo.length>100||obs.length>2000)throw Error('Código ou observação muito longo.');
 if(previous&&previous.tipoCadastro!=='unidade')throw Error('Este cadastro não é por unidade.');
 return {...previous,tipoCadastro:'unidade',especie,produto,bitolaUnidadeV910,qualidade,nome:[especie,produto,bitolaUnidadeV910,qualidade].join(' — '),codigo,preco,estoque,minimo,obs};
}
