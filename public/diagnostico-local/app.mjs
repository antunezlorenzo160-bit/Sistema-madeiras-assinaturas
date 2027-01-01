import {listLocalExportScopesV1055,readLocalExportDiskV1055,readLocalExportMemoryV1055,makeLocalExportReportV1055,validExportScopeV1055} from '../local-pending-export.mjs';
const el=id=>document.getElementById(id),status=el('status');
if(location.hostname!=='madeiras-ensaio-auth-20261227.netlify.app'){
 status.textContent='Diagnóstico disponível somente no site de teste autorizado.';
 for(const node of document.querySelectorAll('button,select'))node.disabled=true;
}else{
 // LOCAL_EXPORT_VISIBLE_JSON_V1056 — display/copy/download the same read-only snapshot.
 let busy=false,reportText='';
 status.textContent='Pronto para consulta local de leitura.';el('inspect').disabled=false;el('scope').disabled=false;
 function memoryContext(){try{const opener=window.opener;if(!opener||opener.closed||opener.location.origin!==location.origin)return null;const frame=opener.document.querySelector('#holder iframe')?.contentWindow;if(!frame?.__v456Local||!validExportScopeV1055(frame.__v456StoragePrefix))return null;return {prefix:frame.__v456StoragePrefix,getItem:key=>frame.__v456Local.getItem(key),title:opener.document.title};}catch{return null;}}
 function clearReport(){reportText='';el('result').hidden=true;el('json-panel').hidden=true;el('json-text').value='';el('file-status').textContent='';el('operations').replaceChildren();for(const id of ['show-json','copy-json','download-json'])el(id).disabled=true;}
 function lock(value){busy=value;el('inspect').disabled=value;el('scope').disabled=value;el('export').disabled=value||!validExportScopeV1055(el('scope').value);}
 el('scope').onchange=()=>{clearReport();el('export').disabled=busy||!validExportScopeV1055(el('scope').value);};
 el('inspect').onclick=async()=>{
  if(busy)return;lock(true);clearReport();status.textContent='Consultando somente os identificadores de sessões locais…';
  try{const inventory=await listLocalExportScopesV1055(window.indexedDB),scopes=new Set(inventory.status==='read'?inventory.value:[]),memory=memoryContext();if(memory)scopes.add(memory.prefix);el('scope').replaceChildren(new Option('Selecione a sessão desejada',''));for(const scope of scopes)el('scope').add(new Option(scope,scope));status.textContent=inventory.status==='read'?scopes.size+' sessão(ões) encontrada(s). Selecione a sessão da empresa de teste.':inventory.reason;if(!scopes.size)status.textContent+=' Nenhuma fila foi declarada vazia: dados de outro navegador ou ambiente não são acessíveis aqui.';}
  catch(error){status.textContent=String(error.message||error);}finally{lock(false);}
 };
 el('export').onclick=async()=>{
  const scope=el('scope').value;if(busy||!validExportScopeV1055(scope))return;lock(true);clearReport();status.textContent='Lendo fila e carregamentos, sem alterar os registros…';
  try{
   const context=memoryContext(),memory=readLocalExportMemoryV1055(context,scope),disk=await readLocalExportDiskV1055(window.indexedDB,scope),report=makeLocalExportReportV1055({scope,memory,disk,appTitle:context?.title||null});
   for(const [label,data]of [['Memória',report.memory],['IndexedDB',report.indexedDB]])for(const op of data.queue?.operations||[]){const row=document.createElement('tr');for(const value of [label,op.nome,op.id,op.modo,op.revisao]){const cell=document.createElement('td');cell.textContent=String(value??'não informado');row.append(cell);}el('operations').append(row);}
   const describe=(label,data)=>label+': '+(data.status!=='read'?data.reason:'fila '+data.queue.status+' ('+(data.queue.count??'quantidade desconhecida')+'); carregamentos '+data.loads.status+' ('+(data.loads.count??'quantidade desconhecida')+')');
   el('summary').textContent=[describe('Memória',report.memory),describe('IndexedDB',report.indexedDB),'Reconciliações na memória: '+(report.reconciliation.memory.operations?.length??'não foi possível conferir'),'Reconciliações no IndexedDB: '+(report.reconciliation.indexedDB.operations?.length??'não foi possível conferir'),'Comparação exata: '+report.comparison.map(x=>x.key+' = '+(x.bytesEqual===null?'indisponível':x.bytesEqual?'iguais':'diferentes')).join('; '),'Campos sensíveis omitidos: '+report.redactions.length,...report.limitations].join('\n');
   reportText=JSON.stringify(report,null,2)+'\n';el('json-text').value=reportText;el('result').hidden=false;for(const id of ['show-json','copy-json','download-json'])el(id).disabled=false;
   status.textContent='Consulta concluída. Exiba, copie ou baixe o mesmo JSON. Não recarregue nem reenvie apenas com base neste arquivo.';
  }catch(error){status.textContent='Não foi possível concluir a leitura: '+String(error.message||error);}finally{lock(false);}
 };
 el('show-json').onclick=()=>{if(reportText){el('json-panel').hidden=false;el('file-status').textContent='JSON exibido em campo somente de leitura.';}};
 el('copy-json').onclick=async()=>{if(!reportText)return;el('json-panel').hidden=false;try{if(!navigator.clipboard?.writeText)throw Error();await navigator.clipboard.writeText(reportText);el('file-status').textContent='JSON copiado. Nenhum dado do sistema foi alterado.';}catch{el('json-text').focus();el('json-text').select();el('file-status').textContent='Cópia automática indisponível. O JSON foi selecionado para copiar manualmente.';}};
 el('download-json').onclick=()=>{if(!reportText)return;try{const blob=new Blob([reportText],{type:'application/json'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='pendencias-locais-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);el('file-status').textContent='Download solicitado. Se o navegador não entregar o arquivo, use Exibir JSON completo ou Copiar JSON.';}catch{el('json-panel').hidden=false;el('file-status').textContent='Download indisponível. Use o JSON exibido para copiar.';}};
}
