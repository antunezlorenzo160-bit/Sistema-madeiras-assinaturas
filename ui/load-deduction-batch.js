// V833: validate every line against private virtual stock, then durably commit the load once.
async function commitLoadBatchV833(grupoId,itens,agora,quem){
 employeeRequireLoadAdmin();
 if(window.__smLoadRecoveryNeedsReload||window.__smLoadDeductionJournal.busy)throw Error('Aguarde a gravação ou reabra o sistema para recuperar a baixa interrompida.');
 if(await window.__smLoadDeductionJournal.recover()){window.__smLoadRecoveryNeedsReload=true;throw Error('Reabra o sistema para carregar a baixa recuperada.');}
 await window.__v456Local.flush?.();
 const company=empresaV456,actor=employeeLoadActor().uid;
 const snapshot=()=>[estoque1Lancamentos,estoque2Lancamentos,carregamentos,lancamentos,movimentos].map(rows=>JSON.stringify(rows));
 const baseline=snapshot();
 const state={
  stock1:estoque1Lancamentos,
  stock2:estoque2Lancamentos,
  archivedIds:new Set(carregamentos.filter(row=>row.cargaArquivadaInconsistenteEm).map(row=>String(row.id))),
  completedIds:new Set(carregamentos.filter(row=>row.cargaBaixadaEm).map(row=>String(row.id)))
 };
 const operations=[],updatedRows=new Map(),movementGroups=[];
 const controls=[...(document.querySelectorAll?.('#calculadora input,#calculadora select,#calculadora button,[onclick*="conferirEDarBaixaCargaV388"]')||[])].map(el=>({el,disabled:el.disabled,text:el.textContent,busy:el.getAttribute?.('aria-busy')}));
 try{
  for(const {el}of controls){el.disabled=true;if(el.getAttribute?.('onclick')?.includes(String(grupoId))){el.textContent='Baixando…';el.setAttribute?.('aria-busy','true');}}
  await new Promise(resolve=>requestAnimationFrame(()=>resolve()));
  let sliceStarted=performance.now();
  for(const original of itens){
   const concluido={...original,cargaStatus:'concluido',cargaBaixadaEm:agora,cargaConferidaPor:quem,cargaConferidaPorUid:actor,atualizadoEm:agora};
   const plan=planLoadLineV833(state,concluido,concluido.estoqueOrigem||'estoque1','Carga');
   if(!plan)continue;
   state.stock1=plan.stock1;state.stock2=plan.stock2;
   const id=String(plan.row.id);
   state.completedIds.add(id);updatedRows.set(id,plan.row);
   movementGroups.push(plan.moves);operations.push(...plan.operations);
   if(performance.now()-sliceStarted>=12){
    await new Promise(resolve=>setTimeout(resolve,0));
    sliceStarted=performance.now();
   }
  }
  if(company!==empresaV456||actor!==employeeLoadActor().uid||snapshot().some((value,index)=>value!==baseline[index]))throw Error('Os dados mudaram durante a conferência. Nenhuma baixa desta tentativa foi gravada. Reabra a carga para conferir novamente.');
  const unique=new Map();
  for(const row of carregamentos)if(!updatedRows.has(String(row.id)))unique.set(String(row.id),row);
  for(const [id,row] of updatedRows)unique.set(id,row);
  state.loads=[...unique.values()].map(row=>String(row.grupoCargaId||'')===String(grupoId)&&row.cargaFluxoV388===true?{...row,cargaStatus:'concluido',cargaBaixadaEm:row.cargaBaixadaEm||agora,cargaConferidaPor:row.cargaConferidaPor||quem,atualizadoEm:Math.max(Number(row.atualizadoEm||0),agora)}:row);
  state.summary=lancamentos.filter(row=>!updatedRows.has(String(row.id))&&String(row.grupoCargaId||'')!==String(grupoId));
  state.moves=movementGroups.reverse().flat().concat(movimentos);
  const queue=window.__smMergeLoadDeductionQueue(offlineOps(),operations,Date.now(),()=>crypto.randomUUID());
  employeeRequireLoadAdmin();exigirEscritaPlano();
  try{
   await window.__smLoadDeductionJournal.commit([
    ['estoque1_lancamentos_v1',JSON.stringify(state.stock1)],['estoque2_lancamentos_v1',JSON.stringify(state.stock2)],
    ['carregamentos_lancamentos_v1',JSON.stringify(state.loads)],[STORAGE.lancamentos,JSON.stringify(state.summary)],
    [STORAGE.movimentos,JSON.stringify(state.moves)],[OFFLINE_OPS_KEY,JSON.stringify(queue)]
   ]);
   estoque1Lancamentos=state.stock1;estoque2Lancamentos=state.stock2;carregamentos=state.loads;lancamentos=state.summary;movimentos=state.moves;
   await window.__v456Local.flush?.();
  }catch(error){window.__smLoadRecoveryNeedsReload=true;throw error;}
 }finally{
  for(const {el,disabled,text,busy}of controls){if(el.isConnected===false)continue;el.disabled=disabled;if(el.getAttribute?.('aria-busy')==='true'){el.textContent=text;if(busy===null||busy===undefined)el.removeAttribute?.('aria-busy');else el.setAttribute?.('aria-busy',busy);}}
 }
}
