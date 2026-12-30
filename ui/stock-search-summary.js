// STOCK_SEARCH_SUMMARY_V1036
function normalizarBuscaEstoqueV1036(value){
 return String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/\s+/g,' ');
}
function itensResumoEstoqueV1036(){
 const rows=estoquePlanilhaAtivo==='estoque2'?estoque2Lancamentos:estoque1Lancamentos;
 return rows.filter(item=>{
  const kind=item.tipoMedida||item.tipoCadastro||'m3';
  if(estoqueTipo==='aplainados')return kind==='m3'&&item.acabamentoV992==='aplainado';
  return kind===estoqueTipo&&(kind!=='m3'||(!ehMadeiraVerde(item)&&item.acabamentoV992!=='aplainado'));
 });
}
function renderResumoEstoqueV1036(){
 const panel=document.getElementById('estoquePrincipalPainel'),host=document.getElementById('blocoPlanilhasM3');
 if(!panel||!host)return;
 let card=document.getElementById('estoqueResumoV1036');
 if(!card){card=document.createElement('section');card.id='estoqueResumoV1036';card.className='stock-summary-v1036';card.setAttribute('aria-label','Resumo do estoque');host.before(card);}
 const rows=itensResumoEstoqueV1036(),groups=new Map();
 const group=(name,id)=>{
  const key=normalizarBuscaEstoqueV1036(name)||String(id||'sem-especie');
  if(!groups.has(key))groups.set(key,{name:String(name||'Sem espécie'),volume:0,pieces:0,catalog:0,closedVolume:0});
  return groups.get(key);
 };
 const catalogKind=estoqueTipo==='aplainados'?'m3':estoqueTipo;
 const catalog=madeiras.filter(item=>(item.tipoCadastro||'m3')===catalogKind);
 for(const item of rows){
  const wood=catalog.find(wood=>String(wood.id)===String(item.madeiraId));
  const name=item.especie||item.madeira||item.nomeMadeira||wood?.especie||wood?.nome||'Sem espécie';
  const g=group(name,item.madeiraId),volume=Number(item.volume),pieces=Number(item.quantidade);
  if(Number.isFinite(volume))g.volume+=volume;
  if(item.closedVolumeM3V1046===true&&Number.isFinite(volume))g.closedVolume+=volume;
  else if(Number.isFinite(pieces))g.pieces+=pieces;
 }
 // Catalog balance has no stock/dimensions lineage. Display it; never add it to physical entries.
 if(estoqueTipo!=='aplainados')for(const wood of catalog){
  const balance=Number(wood.estoque);
  if(Number.isFinite(balance)&&balance!==0)group(wood.especie||wood.nome,wood.id).catalog+=balance;
 }
 const unit=estoqueTipo==='m2'?'m²':estoqueTipo==='linear'?'m':estoqueTipo==='unidade'?'un.':'m³';
 const fmt=value=>(['m2','linear','unidade'].includes(estoqueTipo)?num2(value):num4(value))+' '+unit;
 const title=document.createElement('h3');title.textContent='Resumo por espécie — '+(estoquePlanilhaAtivo==='estoque2'?'Estoque 2':'Estoque 1');
 const content=document.createDocumentFragment();content.append(title);
 const total=document.createElement('p');total.dataset.stockPhysicalV1036='';
 const volume=rows.reduce((sum,row)=>sum+(Number.isFinite(Number(row.volume))?Number(row.volume):0),0);
 total.textContent='Total das entradas físicas: '+fmt(volume);content.append(total);
 for(const g of [...groups.values()].sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'))){
  const item=document.createElement('div');item.dataset.stockSpeciesV1036=g.name;item.className='stock-species-v1036';
  const name=document.createElement('strong');name.textContent=g.name;
  const physical=document.createElement('p');physical.textContent='Entradas físicas: '+fmt(g.volume)+' · '+g.pieces.toLocaleString('pt-BR')+' peças'+(g.closedVolume?' informadas · m³ fechado: '+fmt(g.closedVolume)+' (sem contagem de peças)':'');
  item.append(name,physical);
  if(g.catalog!==0){const balance=document.createElement('p');balance.textContent='Saldo no cadastro: '+fmt(g.catalog)+' (geral, sem separação por estoque). Não é somado às entradas físicas.';item.append(balance);}
  content.append(item);
 }
 if(!groups.size){const empty=document.createElement('p');empty.textContent='Nenhuma espécie com saldo neste modo.';content.append(empty);}
 card.replaceChildren(content);
 pcBuscarEspecie();
}
function instalarBuscaEstoqueV1036(){
 if(document.documentElement.dataset.stockSearchV1036)return;
 document.documentElement.dataset.stockSearchV1036='true';
 for(const event of ['input','change','search'])document.addEventListener(event,e=>{
  if(e.target?.id==='pcBuscaEspecie')pcBuscarEspecie(e.target.value);
 });
}
