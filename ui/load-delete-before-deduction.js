function podeExcluirCargaSemBaixa(itens){
 return itens.length>0&&itens.every(row=>row.cargaFluxoV388===true&&
  !row.cargaBaixadaEm&&!row.cargaArquivadaInconsistenteEm&&
  ['montagem','aguardando_conferencia'].includes(window.statusEfetivoCargaV589(row)));
}

async function excluirCargaFechadaSemBaixa(gid,itens){
 const ids=new Set(itens.map(row=>String(row.id)));
 if(!conexaoOnline())throw Error('Conecte à internet para conferir se a carga ainda pode ser excluída.');
 if(offlineOps().some(op=>(op.nome===COL.cargas&&ids.has(String(op.id)))||(['reconcile-stock-v1025','refresh-stock-v1025'].includes(op.modo)&&op.obj?.loadId===String(gid))))throw Error('Aguarde a sincronização da carga antes de excluir.');
 if(ids.size>500)throw Error('Este carregamento excede o limite de linhas para exclusão em uma única operação.');
 const nota=await financeRequestV722({action:'owner-read',loadId:gid},null,'assinatura-promissoria');
 if(nota.document)throw Error('Esta carga tem uma promissória registrada. A exclusão foi bloqueada.');
 const refs=[...ids].map(id=>doc(db,COL.cargas,id));
 const sdk=parent.__v470Runtime().sdk;
 await sdk.runTransaction(db,async tx=>{
  const snapshots=await Promise.all(refs.map(ref=>tx.get(ref)));
  if(snapshots.some(snap=>!snap.exists()||String(snap.data().grupoCargaId)!==String(gid))||
     !podeExcluirCargaSemBaixa(snapshots.map(snap=>snap.data())))throw Error('A carga mudou em outro aparelho. Atualize a tela antes de tentar novamente.');
  for(const ref of refs)tx.delete(ref);
 });
}
