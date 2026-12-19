import {loadPhysicalM3} from './load-sales.mjs';
import {paginateCompactGroups} from './compact-load-tables.mjs';
import {stockChartDate} from './stock-charts.mjs';
export const TRIP_COSTS=Object.freeze({carrier:'Transportador contratado',fuel:'Combustível',tolls:'Pedágios',driver:'Motorista',maintenance:'Manutenção / pneus',handling:'Manuseio / funcionários',other:'Outros gastos'});
export function normalizeSharedTrip(input){
 const keys=['companyId','id','revision','date','destination','truck','driver','loadIds','costs','status','acknowledgeExistingExpenses'];
 if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).some(k=>!keys.includes(k)))throw Error('Dados da viagem inválidos.');
 if(!/^[-\w]{1,120}$/.test(input.companyId||'')||!(/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i).test(input.id||'')||!Number.isSafeInteger(input.revision)||input.revision<0)throw Error('Empresa ou versão da viagem inválida.');
 if(typeof input.date!=='string'||stockChartDate(input.date)!==input.date||!['active','cancelled'].includes(input.status)||typeof input.acknowledgeExistingExpenses!=='boolean')throw Error('Confira a data e o estado da viagem.');
 const text=(v,max)=>{if(typeof v!=='string'||v.length>max||/[\u0000-\u001f]/.test(v))throw Error('Confira destino, placa e motorista.');return v.trim();};
 const destination=text(input.destination,180),truck=text(input.truck,30),driver=text(input.driver,120);if(!destination)throw Error('Informe o destino comum da viagem.');
 if(!Array.isArray(input.loadIds)||input.loadIds.length<2||input.loadIds.length>20||input.loadIds.some(id=>typeof id!=='string'||!id||id.length>180||/[\u0000-\u001f]/.test(id))||new Set(input.loadIds).size!==input.loadIds.length)throw Error('Selecione de 2 a 20 carregamentos diferentes.');
 if(!input.costs||typeof input.costs!=='object'||Array.isArray(input.costs)||Object.keys(input.costs).some(k=>!Object.hasOwn(TRIP_COSTS,k)))throw Error('Gastos da viagem inválidos.');
 const costs={};let totalCents=0;for(const key of Object.keys(TRIP_COSTS)){const n=input.costs[key];if(!Number.isSafeInteger(n)||n<0||n>100000000000)throw Error('Informe gastos válidos em reais.');costs[key]=n;totalCents+=n;}
 if(totalCents>100000000000)throw Error('Gastos da viagem acima do limite.');
 return {companyId:input.companyId,id:input.id,revision:input.revision,date:input.date,destination,truck,driver,loadIds:[...input.loadIds].sort(),costs,totalCents,status:input.status,acknowledgeExistingExpenses:input.acknowledgeExistingExpenses};
}
export function allocateTripCosts(totalCents,loads){
 if(!Number.isSafeInteger(totalCents)||totalCents<0||totalCents>100000000000||!Array.isArray(loads)||loads.length<2||loads.length>20)throw Error('Não foi possível conferir o rateio.');
 const sorted=[...loads].sort((a,b)=>a.loadId.localeCompare(b.loadId)),ids=new Set();let sum=0n;
 const weighted=sorted.map(load=>{const units=Math.round(load.physicalM3*1e9);if(typeof load.loadId!=='string'||!load.loadId||ids.has(load.loadId)||!Number.isFinite(load.physicalM3)||load.physicalM3<=0||!Number.isSafeInteger(units)||units<=0)throw Error('O rateio exige volume físico em m³ em todos os carregamentos.');ids.add(load.loadId);sum+=BigInt(units);return {...load,units:BigInt(units)};});
 let accumulated=0n,assigned=0;return weighted.map(({units,...load})=>{accumulated+=units;const target=Number((BigInt(totalCents)*accumulated+sum/2n)/sum),amountCents=target-assigned;assigned=target;return {...load,amountCents};});
}
// Read-only physical totals. Weight uses the reference already frozen on each load item.
export function sharedTripPhysicalTotals(loads){
 const total=Object.fromEntries(['faceM2','linearM','weightKg'].map(key=>[key,{value:0,known:0,missing:0}]));
 const record=(key,value)=>{if(Number.isFinite(value)&&value>0){total[key].value+=value;total[key].known++;}else total[key].missing++;};
 for(const load of loads||[]){
  if(!load.items?.length){for(const key of Object.keys(total))total[key].missing++;continue;}
  for(const item of load.items){
   const kind=item.tipoMedida||item.tipoCadastro||'m3',q=Number(item.quantidade),length=Number(item.comprimento),width=Number(item.largura),pieces=kind==='m3'&&!item.vendaFechadaM3&&!item.lastroM3V825&&Number.isFinite(q)&&q>0;
   record('faceM2',pieces&&width>0&&length>0?width/100*length*q:null);
   record('linearM',pieces&&length>0?length*q:null);
   const physical=Number(item.physicalM3)>0?Number(item.physicalM3):loadPhysicalM3([item]),density=Number(item.pesoReferenciaV420?.kgM3);
   record('weightKg',physical>0&&density>0?physical*density:null);
  }
 }
 return total;
}
// Presentation only: preserve customer boundaries and sum unrounded source metrics.
export function sharedTripPrintGroups(report){
 const groups=[];
 for(const [clientIndex,load] of report.loads.entries()){
  const woods=new Map();
  for(const item of load.items){
   const wood=String(item.madeira||item.especie||item.produto||'Madeira'),product=String(item.produto||'');
   const key=JSON.stringify([wood,product,Number(item.espessura||0)]);
   if(!woods.has(key))woods.set(key,{customer:String(load.customer||'Cliente não informado'),customerVolume:load.physicalM3,clientIndex,wood,product,thickness:Number(item.espessura||0),measures:new Map(),volume:0});
   const group=woods.get(key),lastro=item.lastroM3V825===true,known=!item.vendaFechadaM3&&Number(item.quantidade)>0;
   const measure=JSON.stringify([Number(item.largura||0),Number(item.comprimento||0),lastro,known]);
   if(!group.measures.has(measure))group.measures.set(measure,{quantity:0,lastros:0,lastro,known,width:Number(item.largura||0),length:Number(item.comprimento||0),volume:0});
   const row=group.measures.get(measure);if(known)row.quantity+=Number(item.quantidade);if(lastro)row.lastros+=Math.max(0,Number(item.lastrosV826||0));row.volume+=Number(item.physicalM3||0);group.volume+=Number(item.physicalM3||0);
  }
  for(const group of woods.values()){
   const rows=[...group.measures.values()].sort((a,b)=>a.length-b.length||a.width-b.width||Number(a.lastro)-Number(b.lastro));
   groups.push({...group,rows,footer:true});
  }
 }
 return groups;
}
export function sharedTripDocument(report,{companyHtml=''}={}){
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),num=(n,places=4)=>Number(n||0).toLocaleString('pt-BR',{minimumFractionDigits:places,maximumFractionDigits:places}),measure=n=>Number(n)>0?Number(n).toLocaleString('pt-BR',{maximumFractionDigits:4}):'—';
 const groups=sharedTripPrintGroups(report),pages=paginateCompactGroups(groups,32,2),volume=report.loads.reduce((sum,load)=>sum+Number(load.physicalM3||0),0),date=/^\d{4}-\d{2}-\d{2}$/.test(report.trip.date)?report.trip.date.split('-').reverse().join('/'):report.trip.date;
 const metrics=report.physicalTotals||sharedTripPhysicalTotals(report.loads),metric=(key,places,unit)=>{const part=metrics[key];return part?.known>0?num(part.value,places)+' '+unit+(part.missing>0?' (parcial)':''):'Não informado';};
 const physicalHeader='<div class="trip-physical-totals"><span>Área de face: <b>'+metric('faceM2',4,'m²')+'</b></span><span>Metros lineares: <b>'+metric('linearM',2,'m')+'</b></span><span>Peso estimado: <b>'+metric('weightKg',1,'kg')+'</b></span></div>';
 const header='<header>'+companyHtml+'<h1>Romaneio geral da viagem</h1><div class="trip-route"><span><b>Data:</b> '+esc(date)+'</span><span><b>Rota / destino:</b> '+esc(report.trip.destination)+'</span><span><b>Caminhão:</b> '+esc(report.trip.truck||'Não informado')+'</span><span><b>Motorista:</b> '+esc(report.trip.driver||'Não informado')+'</span></div><div class="trip-total"><span>'+report.loads.length+' carregamentos</span><strong>Volume total: '+num(volume)+' m³</strong></div>'+physicalHeader+'</header>';
 const renderGroup=group=>'<section class="trip-print-group"><h2>'+esc(group.customer)+(group.continued?' (continuação)':'')+'<small>Total do cliente: '+num(group.customerVolume)+' m³</small></h2><h3>'+esc(group.wood)+(group.product&&!group.wood.toLowerCase().includes(group.product.toLowerCase())?' — '+esc(group.product):'')+' · Esp. '+measure(group.thickness)+' cm</h3><table><thead><tr><th>Pç. / Lstr</th><th>Esp. cm</th><th>Larg. cm</th><th>Comp. m</th><th>Volume m³</th></tr></thead><tbody>'+group.rows.map(row=>'<tr><td>'+(row.lastro?(row.lastros>0?measure(row.lastros)+' Lstr':'—'):row.known?measure(row.quantity):'—')+'</td><td>'+measure(group.thickness)+'</td><td>'+measure(row.width)+'</td><td>'+measure(row.length)+'</td><td>'+num(row.volume)+'</td></tr>').join('')+'</tbody>'+(group.finalFragment?'<tfoot><tr><td colspan="4">Volume do grupo</td><td>'+num(group.volume)+'</td></tr></tfoot>':'')+'</table></section>';
 const styles='@page{size:A4;margin:12mm}*{box-sizing:border-box}body{margin:0;color:#173e2a;font:8.5pt Arial,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}h1{font-size:15pt;text-transform:uppercase;background:#17472b;color:#fff;padding:2.5mm;text-align:center;margin:3mm 0}h2{font-size:9pt;margin:0 0 1mm;overflow-wrap:anywhere}h2 small{display:block;font-size:7pt;font-weight:normal;margin-top:1mm}h3{font-size:8pt;background:#e8eee8;padding:1.4mm;margin:0;overflow-wrap:anywhere}header{margin-bottom:3mm}.v421-empresa-cab{display:flex;align-items:center;gap:4mm}.v421-empresa-cab img{max-width:45mm!important;max-height:22mm!important;object-fit:contain}.v421-empresa-bloco{min-width:0;overflow-wrap:anywhere}.v421-empresa-bloco>strong{display:none}.v421-empresa-nome{font-size:14pt;font-weight:bold}.v421-empresa-linha,.v421-empresa-slogan{font-size:8pt;line-height:1.2}.trip-route{display:flex;flex-wrap:wrap;gap:1.5mm 5mm;border:1px solid #a8b5aa;padding:2mm;overflow-wrap:anywhere}.trip-total{display:flex;justify-content:space-between;gap:3mm;background:#e8eee8;padding:2mm;margin-top:2mm}.trip-physical-totals{display:flex;flex-wrap:wrap;justify-content:space-between;gap:1mm 3mm;padding:1.5mm 2mm;margin-top:1mm;border:1px solid #b9c7bc;font-size:8pt}.trip-columns{column-count:2;column-gap:5mm;column-fill:balance}.trip-column{display:contents}.trip-print-group{margin:0 0 3mm;break-inside:avoid}table{border-collapse:collapse;width:100%;table-layout:fixed}th,td{padding:1mm .7mm;border-bottom:1px solid #b9c7bc;text-align:right;font-size:8pt;overflow-wrap:anywhere}th{background:#17472b;color:white;font-size:7pt}td:first-child,th:first-child{text-align:left}thead{display:table-header-group}tr{break-inside:avoid}tfoot{font-weight:bold;background:#e8eee8}.trip-page{break-after:page;page-break-after:always;break-inside:avoid;page-break-inside:avoid}.trip-page:last-child{break-after:auto;page-break-after:auto}.trip-page-footer{margin-top:2mm;text-align:right;font-size:7pt;color:#586d5e}.trip-page-note{font-size:7pt;margin:2mm 0;color:#586d5e}@media screen{body{max-width:210mm;margin:0 auto;padding:8mm;background:white}.trip-page{margin-bottom:10mm}}';
 return '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Romaneio da viagem</title><style>'+styles+'</style></he'+'ad><body>'+pages.map((columns,index)=>'<main class="trip-page">'+header+'<div class="trip-columns">'+columns.map(column=>'<div class="trip-column">'+column.map(renderGroup).join('')+'</div>').join('')+'</div><p class="trip-page-note">Romaneio físico da viagem. Documentos individuais permanecem separados por cliente.</p><footer class="trip-page-footer">Página '+(index+1)+' de '+pages.length+'</footer></main>').join('')+'</bo'+'dy></ht'+'ml>';
}
