// CLOSED_STOCK_V1046 — explicit source choice; no stock write or confirmation here.
function updateClosedStockV1046(){
 const destination=document.querySelector('input[name="destinoLancamento"]:checked')?.value;
 const choice=document.getElementById('closedStockChoiceV1046'),check=document.getElementById('closedStockUseV1046');
 const eligible=modoMedida==='m3'&&destination==='carga';
 if(choice)choice.hidden=!eligible;if(check&&!eligible)check.checked=false;
 const entry=document.getElementById('closedStockEntryV1046'),opening=modoMedida==='m3fechado'&&['estoque1','estoque2'].includes(destination);
 if(entry)entry.hidden=!opening;
 const drying=document.getElementById('closedDryingLabelV1046');if(drying)drying.hidden=!opening||!document.getElementById('chkVerdeFechado')?.checked;
}
function closedStockSourceV1046(source,item){
 if(!document.getElementById('closedStockUseV1046')?.checked)return source;
 if(modoMedida!=='m3'||(item.tipoMedida||'m3')!=='m3'||item.lastroM3V825||item.vendaFechadaM3||item.acabamentoV992==='aplainado')throw Error('Para retirar do m³ fechado, lance peças de madeira normal no modo m³.');
 if(!['estoque1','estoque2','verde1','verde2'].includes(source))throw Error('Escolha o estoque de origem das peças.');
 return 'fechado'+(source.startsWith('verde')?'Verde':'')+(source.endsWith('2')?'2':'1');
}
function renderClosedStockV1046(source){
 const anchor=document.getElementById('blocoPlanilhasM3');if(!anchor)return;
 let panel=document.getElementById('closedStockTableV1046');
 if(!panel){panel=document.createElement('section');panel.id='closedStockTableV1046';panel.className='card';anchor.after(panel);}
 const rows=source||(estoquePlanilhaAtivo==='estoque2'?estoque2Lancamentos:estoque1Lancamentos);
 const norm=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/\s+/g,' ');
 const search=norm(document.getElementById('pcBuscaEspecie')?.value),closed=rows.filter(row=>isClosedM3StockV1046(row)&&row.stockReconciliationProtectedV1025===true&&Number(row.volume)>0&&(!search||norm(row.madeira||row.especie).includes(search)));
 panel.hidden=estoqueTipo!=='m3'||!closed.length;if(panel.hidden)return;
 const heading=document.createElement('h3');heading.textContent='m³ fechado — '+(estoquePlanilhaAtivo==='estoque2'?'Estoque 2':'Estoque 1');
 const note=document.createElement('p');note.className='note';note.textContent='Saldo por volume. Sem largura ou contagem de peças presumidas; retiradas por peças são opcionais e confirmadas na Carga.';
 // CLOSED_STOCK_SPECIES_HEADING_V1053 — names above tables; stock rows stay separate.
 const groups=new Map();
 for(const row of closed){const name=String(row.madeira||row.especie||'Espécie não informada'),key=JSON.stringify([String(row.madeiraId||''),name]);if(!groups.has(key))groups.set(key,{name,rows:[]});groups.get(key).rows.push(row);}
 panel.replaceChildren(heading,note);
 for(const group of groups.values()){
  const section=document.createElement('section');section.className='closed-stock-species-v1053';
  const species=document.createElement('h4');species.textContent=group.name;section.append(species);
  const wrap=document.createElement('div');wrap.className='table-wrap';const table=document.createElement('table'),head=document.createElement('thead'),tr=document.createElement('tr');
  table.setAttribute('aria-label','Saldo de m³ fechado — '+group.name);
  for(const title of ['Espessura (cm)','Comprimento (m)','Estado','Saldo (m³)']){const th=document.createElement('th');th.scope='col';th.textContent=title;tr.append(th);}head.append(tr);table.append(head);
  const body=document.createElement('tbody');
  for(const row of group.rows){const tr=document.createElement('tr');for(const value of [Number(row.espessura).toLocaleString('pt-BR'),Number(row.comprimento).toLocaleString('pt-BR'),row.estadoMadeira==='verde'?'Verde':'Seca',num4(row.volume)]){const td=document.createElement('td');td.textContent=String(value??'');tr.append(td);}body.append(tr);}
  table.append(body);wrap.append(table);section.append(wrap);panel.append(section);
 }

}
window.__smClosedStockV1046={update:updateClosedStockV1046,origin:closedStockSourceV1046,renderStock:renderClosedStockV1046};
document.addEventListener('change',()=>{updateClosedStockV1046();});
for(const event of ['input','search'])document.addEventListener(event,e=>{if(e.target?.id==='pcBuscaEspecie')renderClosedStockV1046();});
setTimeout(updateClosedStockV1046,0);
