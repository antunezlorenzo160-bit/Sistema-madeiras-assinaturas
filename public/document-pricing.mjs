import {linearReferencePairV919} from './linear-reference.mjs';
// Prices are snapshotted per document. Existing documents without opt-in metadata stay unchanged.
export function normalizePricePolicy(value={}){
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Configuração inválida.');
 const revision=Number(value.revision||0);if(!Number.isSafeInteger(revision)||revision<0)throw Error('Versão da configuração inválida.');
 const limits={};for(const u of ['m3','m2','linear','unidade']){
  const v=value.limits?.[u];if(v!==null&&v!==undefined&&v!==''){
   const n=Number(v);if(!Number.isFinite(n)||n<0||n>1e9)throw Error('Informe limites válidos, maiores ou iguais a zero.');if(u==='unidade'&&(!Number.isSafeInteger(n)||n<1))throw Error('Informe uma quantidade inteira positiva para o atacado por unidade.');limits[u]=n;
  }
 }
 return {enabled:value.enabled===true,limits,revision};
}
export function priceUnit(item){const t=item.tipoMedida||item.tipoCadastro||'m3';return t==='granel'?'m3':t;}
export function documentQuantities(items){
 const totals={m3:0,m2:0,linear:0};
 for(const i of items){const u=priceUnit(i);if(u==='unidade'){const q=Number(i.quantidade||0);if(Number.isFinite(q)&&q>=0)totals.unidade=(totals.unidade||0)+q;continue;}if(!(u in totals))continue;
  const n=Number(i.volumeReal??i.volume??0);if(Number.isFinite(n)&&n>=0)totals[u]+=n;
 }
 for(const u in totals)totals[u]=Math.round(totals[u]*1e8)/1e8;
 return totals;
}
export function applyDocumentPrices(items,{lastOnly=false}={}){
 const totals=documentQuantities(items);
 const rows=lastOnly?items.slice(-1):items;
 return rows.map(i=>{
  const a=i.autoPriceV1;if(!a||a.locked)return i;
  const u=priceUnit(i),limit=a.policy?.limits?.[u];
  const wholesale=a.policy?.enabled===true&&limit!==undefined&&(u==='unidade'?totals[u]>=limit:totals[u]>limit);
  const missing=wholesale&&!(Number(a.wholesale)>0);
  const price=Number(wholesale&&!missing?a.wholesale:a.retail);
  if(!Number.isFinite(price)||price<0)throw Error('Preço inválido no documento.');
  const amount=u==='unidade'?Math.round(price*100)*Number(i.quantidade||0)/100:Number(i.volume||0)*price;
  return {...i,...(u==='unidade'?{valorMaterial:amount}:{}),preco:price,priceTierV1:wholesale&&!missing?'atacado':'varejo',priceWarningV1:missing?'Preço de atacado não cadastrado; mantido o varejo.':'',valor:amount};
 });
}
export function catalogPricePair(item,catalog){
 const type=item.tipoMedida||'m3';const m=catalog||{};
 const n=v=>Number.isFinite(Number(v))&&Number(v)>=0?Number(v):0;
 const has=(s,v)=>String(s??'').replace(/,/g,'.').split(/[\s;/]+/).some(x=>x!==''&&Math.abs(Number(x)-Number(v))<1e-6);
 const retail=x=>n(x?.precoVarejo??x?.preco??0),wholesale=x=>n(x?.precoAtacado??0);
 if(item.estadoMadeira==='verde')return {retail:n(item.preco),wholesale:0,locked:true};
 if(type==='unidade'){if(item.unitPricePairV969)return {retail:n(item.unitPricePairV969.retail),wholesale:n(item.unitPricePairV969.wholesale),locked:false};return {retail:n(item.preco||m.preco),wholesale:0,locked:true};}
 if(type==='linear'){
  const r=(m.regrasLinear||[]).find(r=>String(r.tipo||'')===String(item.produto||''));const proportional=linearReferencePairV919(r,item.largura);if(proportional)return proportional;return {retail:retail(r||m),wholesale:wholesale(r||m)};
 }
 if(type==='m2'){
  const matchesLength=r=>{const text=String(r.comprimentoRegra||'').trim().toLowerCase();if(!text)return Number(item.comprimento||0)>=Number(r.acimaDe||0);const match=text.match(/(\d+(?:[.,]\d+)?)/);if(!match)return false;const limit=Number(match[1].replace(',','.'));return /acima|maior|>=/.test(text)?Number(item.comprimento||0)>=limit:Math.abs(Number(item.comprimento||0)-limit)<1e-6;};
  const r=(m.regrasM2||[]).filter(r=>(!r.larguras&&!r.larguraRegra||has(r.larguras??r.larguraRegra,item.largura))&&matchesLength(r)).sort((a,b)=>Number(Boolean(b.comprimentoRegra))-Number(Boolean(a.comprimentoRegra))||Number(b.acimaDe||0)-Number(a.acimaDe||0))[0];return {retail:retail(r||m),wholesale:wholesale(r||m)};
 }
 if(type==='granel')return {retail:retail(m),wholesale:wholesale(m)};
 const bit=m3BitolaForType(m.bitolas,item.espessura,item.tipoBitolaV829);
 const baseRetail=n(m.precoBaseVarejoM3),baseWholesale=n(m.precoBaseAtacadoM3);
 if(!bit){
  const hasBitolas=(m.bitolas||[]).length>0;
  return {retail:baseRetail||(hasBitolas?0:retail(m))||n(item.preco),wholesale:baseWholesale||(hasBitolas?0:wholesale(m))};
 }
 const width=(bit.regrasLargura||[]).find(r=>has(r.larguraRegra??r.larguras,item.largura));
 let r=retail(bit)||baseRetail,w=wholesale(bit)||baseWholesale;
 if(width){if(retail(width)>0)r=retail(width);if(wholesale(width)>0)w=wholesale(width);}
 const rule=(bit.regrasComprimento||[]).filter(r=>Number(item.comprimento||0)>=Number(r.acimaDe??r.comprimentoRegra??Infinity)).sort((a,b)=>Number(b.acimaDe??b.comprimentoRegra)-Number(a.acimaDe??a.comprimentoRegra))[0];
 if(rule){const f=1+Number(rule.percentual??rule.acrescimoPercentual??0)/100;r=Math.round(r*f*100)/100;w=Math.round(w*f*100)/100;}
 return {retail:r,wholesale:w};
}

const m3TypeKey=value=>String(value??'').trim().toLocaleLowerCase('pt-BR');
const m3BitolaFloor=(row,target)=>Math.max(-Infinity,...String(row.espessuraRegra??row.espessura??'').replace(/,/g,'.').split(/[\s;/]+/).filter(Boolean).map(Number).filter(n=>Number.isFinite(n)&&n>0&&n<=target+1e-6));
const m3BandRows=(bitolas,target)=>{const rows=(bitolas||[]).map(row=>({row,floor:m3BitolaFloor(row,target)})).filter(x=>Number.isFinite(x.floor));const floor=Math.max(-Infinity,...rows.map(x=>x.floor));return rows.filter(x=>x.floor===floor).map(x=>x.row);};

export function m3GeneralTypes(values){
 const names=Array.isArray(values)?values:String(values??'').split(/\r?\n/);
 const unique=new Map();
 for(const value of names){
  const name=String(value??'').trim(),key=m3TypeKey(name);
  if(name&&!unique.has(key))unique.set(key,name);
 }
 return [...unique.values()];
}

export function m3BitolaForType(bitolas,thickness,type){
 const target=Number(thickness);
 if(!Number.isFinite(target)||target<=0)return undefined;
 const matches=m3BandRows(bitolas,target);
 const key=m3TypeKey(type);
 if(!key)return matches[0];
 return matches.find(row=>m3TypeKey(row.tipo??row.produto)===key)
  ||matches.find(row=>!m3TypeKey(row.tipo??row.produto));
}

export function m3TypeChoicesV829(bitolas,thickness,generalTypes=[]){
 const target=Number(thickness);
 if(!Number.isFinite(target)||target<=0)return [];
 const specific=m3BandRows(bitolas,target).map(row=>row.tipo??row.produto);
 return m3GeneralTypes([...m3GeneralTypes(generalTypes),...specific]);
}

