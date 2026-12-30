// Server transaction core for compatible offline physical-conference commands.
import {createHash} from 'node:crypto';
import {financeOwnerContext} from './finance-access.mjs';
import {PlatformError} from './platform.mjs';
import {stockCostKey,purchasePhysicalQuantityV755,purchaseVolumeUnits} from '../../../public/stock-purchase.mjs';
import {isClosedM3StockV1046,closedStockOriginV1046} from '../../../public/linear-total.mjs';
const validId=value=>typeof value==='string'&&/^[-\w]{1,120}$/.test(value);
const root=(company,collection)=>`empresas/${company}/dados/${collection}/registros`;
const fail=(status,message)=>{throw new PlatformError(status,message);};
const close=(a,b)=>Math.abs(a-b)<=Math.max(1e-9,Math.abs(b)*1e-8);
function physical(row){
 if((row.tipoMedida||row.tipoCadastro||'m3')!=='m3'||row.lastroM3V825||row.vendaFechadaM3||row.linearTotalV744||row.returnClosedVolumeV973||row.closedVolumeM3V1046)fail(409,'Esta modalidade ainda não está habilitada na reconciliação.');
 if(!validId(row.madeiraId)||!Number.isSafeInteger(row.quantidade)||row.quantidade<=0||row.quantidade>1000000)fail(409,'Confira as peças e a identificação da madeira.');
 for(const field of ['espessura','largura','comprimento'])if(typeof row[field]!=='number'||!Number.isFinite(row[field])||row[field]<=0)fail(409,'Medidas inválidas na reconciliação.');
 const volume=purchasePhysicalQuantityV755(row);
 if(!Number.isFinite(volume)||volume<=0||typeof row.volume!=='number'||!close(row.volume,volume))fail(409,'O volume não corresponde às peças e medidas.');
 if(closedStockOriginV1046(row.estoqueOrigem)){let units;try{units=purchaseVolumeUnits(volume);}catch{fail(409,'Volume das peças fora do limite do saldo fechado.');}if(!units)fail(409,'Volume das peças abaixo da precisão do saldo fechado.');}
 return {key:stockCostKey(row),volume,unitVolume:volume/row.quantidade,finish:row.acabamentoV992||'normal',closedOrigin:closedStockOriginV1046(row.estoqueOrigem)};
}
function normalize(input){
 if(!input||!validId(input.operationId)||!validId(input.companyId)||!validId(input.loadId)||!['estoque1','estoque2'].includes(input.source)||input.physicallyConfirmed!==true)fail(400,'Confirme as peças físicas e a identificação da operação.');
 if(!Array.isArray(input.lines)||!input.lines.length||input.lines.length>20)fail(400,'Confira os itens da operação.');
 const lines=input.lines.map(line=>{
  if(!line||!validId(line.id)||!Number.isSafeInteger(line.quantity)||line.quantity<=0||line.quantity>1000000||typeof line.volume!=='number'||!Number.isFinite(line.volume)||line.volume<=0||typeof line.materialKey!=='string'||line.materialKey.length>500||typeof line.finish!=='string'||line.finish.length>50)fail(400,'Item inválido na reconciliação.');
  return {id:line.id,quantity:line.quantity,volume:line.volume,materialKey:line.materialKey,finish:line.finish};
 }).sort((a,b)=>a.id.localeCompare(b.id));
 if(new Set(lines.map(line=>line.id)).size!==lines.length)fail(400,'Item repetido na operação.');
 return {operationId:input.operationId,companyId:input.companyId,loadId:input.loadId,source:input.source,physicallyConfirmed:true,lines};
}
export async function reconcileOfflinePiecesV1024(db,identity,input,now=Date.now()){
 const command=normalize(input);
 if(!Number.isSafeInteger(now)||now<=1)fail(400,'Data do servidor inválida.');
 const digest=createHash('sha256').update(JSON.stringify(command)).digest('hex');
 return db.runTransaction(async tx=>{
  const context=await financeOwnerContext(db,identity,ref=>tx.get(ref),true,now),company=context.empresaId;
  if(company!==command.companyId)fail(403,'A operação pertence a outra empresa.');
  const stockCollection=command.source==='estoque1'?'sm2_estoque1':'sm2_estoque2';
  const operationRef=db.doc(`empresas/${company}/reconciliacoesEstoque/${command.operationId}`),operation=await tx.get(operationRef);
  if(operation.exists){const saved=operation.data();if(saved.digest!==digest)fail(409,'Este identificador já pertence a outra operação.');return {...saved.result,alreadyApplied:true};}
  const metaRef=db.doc(`empresas/${company}/controleEstoque/offline-reconciliation`),meta=await tx.get(metaRef);
  const previous=meta.exists?meta.data().lastCommittedAt:0;
  if(previous!==undefined&&(!Number.isSafeInteger(previous)||previous<0))fail(409,'Confira a sequência das operações de estoque.');
  const startedAt=Math.max(now,(previous||0)+1),lastAt=startedAt+command.lines.length*2;
  if(!Number.isSafeInteger(lastAt))fail(409,'Limite de data atingido.');
  const group=await tx.get(db.collection(root(company,'sm2_carregamentos')).where('grupoCargaId','==',command.loadId).limit(21));
  const groupIds=group.docs.map(doc=>doc.id).sort((a,b)=>a.localeCompare(b));
  if(groupIds.length!==command.lines.length||groupIds.some((id,index)=>id!==command.lines[index].id))fail(409,'Envie o carregamento inteiro em uma operação; preserve os itens pendentes.');
  const loads=[];
  for(const line of command.lines){
   const ref=db.doc(root(company,'sm2_carregamentos')+'/'+line.id),snap=await tx.get(ref),row=snap.exists?snap.data():null;
   if(!row||row.grupoCargaId!==command.loadId||row.cargaStatus!=='aguardando_conferencia'||row.cargaBaixadaEm||row.cargaArquivadaInconsistenteEm)fail(409,'O item não está disponível para esta baixa.');
   if((closedStockOriginV1046(row.estoqueOrigem)?.stock||row.estoqueOrigem||'estoque1')!==command.source)fail(409,'O estoque de origem do item mudou.');
   const model=physical(row);
   if(row.quantidade!==line.quantity||!close(model.volume,line.volume)||model.key!==line.materialKey||model.finish!==line.finish)fail(409,'As peças ou medidas do carregamento mudaram. Confira novamente.');
   loads.push({ref,row,model});
  }
  const stock=new Map();
  for(const wood of new Set(loads.map(load=>load.row.madeiraId))){
   const requests=[];
   if(loads.some(load=>load.row.madeiraId===wood&&!load.model.closedOrigin))requests.push(db.collection(root(company,stockCollection)).where('madeiraId','==',wood).where('quantidade','>',0).limit(301));
   if(loads.some(load=>load.row.madeiraId===wood&&load.model.closedOrigin))requests.push(db.collection(root(company,stockCollection)).where('madeiraId','==',wood).where('closedVolumeM3V1046','==',true).limit(301));
   for(const query of requests){
    const snapshot=await tx.get(query);
    if(snapshot.docs.length>300)fail(409,'Há muitos lançamentos desta madeira para uma única reconciliação.');
    for(const snap of snapshot.docs)stock.set(snap.id,{ref:snap.ref,row:snap.data(),changed:false});
   }
   if(stock.size>300)fail(409,'Há muitos lançamentos para reconciliar juntos. Preserve esta operação para conferência.');
  }
  const movements=[],loadUpdates=[];let adjustedPieces=0,withdrawnPieces=0;
  for(const [index,load] of loads.entries()){
   const {row,model}=load;let remaining=model.closedOrigin?purchaseVolumeUnits(model.volume):row.quantidade;
   const availableForModel=item=>item.row&&(model.closedOrigin?isClosedM3StockV1046(item.row)&&item.row.stockReconciliationProtectedV1025===true&&item.row.quantidade===0&&item.row.largura===0&&item.row.volume>0:item.row.quantidade>0&&!isClosedM3StockV1046(item.row))&&stockCostKey(item.row)===model.key&&(item.row.acabamentoV992||'normal')===model.finish;
   const candidates=[...stock].filter(([,item])=>availableForModel(item)).sort(([a],[b])=>a.localeCompare(b));
   for(const [,item]of candidates){
    if(model.closedOrigin){
     const old=item.row,available=purchaseVolumeUnits(old.volume),taken=Math.min(available,remaining);if(!taken)continue;
     remaining-=taken;item.changed=true;item.row={...old,quantidade:0,volume:(available-taken)/1e9,volumeReal:(available-taken)/1e9,atualizadoEm:startedAt+index*2+1};
     if(!remaining)break;continue;
    }
    const old=item.row,available=physical(old),taken=Math.min(old.quantidade,remaining);
    if(!taken)continue;
    remaining-=taken;item.changed=true;
    item.row={...old,stockReconciliationProtectedV1025:true,quantidade:old.quantidade-taken,volume:available.unitVolume*(old.quantidade-taken),...(typeof old.valor==='number'?{valor:old.valor*(old.quantidade-taken)/old.quantidade}:{}),atualizadoEm:startedAt+index*2+1};
    if(!remaining)break;
   }
   if(model.closedOrigin&&remaining)fail(409,'Saldo de m³ fechado insuficiente para estas peças. Nenhuma baixa foi gravada; confira madeira, espessura, comprimento, estado e estoque de origem.');
   const adjustmentAt=startedAt+index*2,withdrawalAt=adjustmentAt+1;
   const base={...(model.closedOrigin?{estoqueOrigem:row.estoqueOrigem,observacao:'Retirada por peças do saldo de m³ fechado.'}:{}),madeira:row.madeira||row.especie||'',madeiraId:row.madeiraId,tipoCadastro:'m3',tipoMedida:'m3',espessura:row.espessura,largura:row.largura,comprimento:row.comprimento,estadoMadeira:JSON.parse(model.key)[2],...(row.acabamentoV992?{acabamentoV992:row.acabamentoV992}:{}),grupoCargaId:command.loadId,offlineReconciliationIdV1024:command.operationId,conferidoPor:identity.uid,origem:command.source==='estoque1'?'Estoque 1':'Estoque 2'};
   const balance=[...stock.values()].filter(availableForModel).reduce((sum,item)=>sum+item.row.volume,0);
   const displayDate=at=>new Date(at).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'});
   if(remaining){adjustedPieces+=remaining;movements.push({...base,id:command.operationId+'-adjust-'+index,tipo:'ajuste',data:displayDate(adjustmentAt),saldo:balance+model.volume,ajusteConferenciaV391:true,quantidade:remaining,volume:remaining*model.unitVolume,observacao:'Ajuste automático de peças físicas conferidas offline; não é uma nova compra.',costRecordedAtV728:adjustmentAt,atualizadoEm:adjustmentAt});}
   movements.push({...base,id:command.operationId+'-out-'+index,tipo:'saida',data:displayDate(withdrawalAt),saldo:balance,quantidade:row.quantidade,volume:model.volume,costRecordedAtV728:withdrawalAt,atualizadoEm:withdrawalAt});
   withdrawnPieces+=row.quantidade;
   loadUpdates.push({ref:load.ref,patch:{stockReconciliationProtectedV1025:true,cargaStatus:'concluido',cargaBaixadaEm:withdrawalAt,cargaConferidaPorUid:identity.uid,cargaConferidaPor:identity.email||identity.uid,offlineReconciliationIdV1024:command.operationId,atualizadoEm:withdrawalAt}});
  }
  const changed=[...stock.values()].filter(item=>item.changed);
  if(changed.length+movements.length+loadUpdates.length+2>400)fail(409,'A operação ultrapassa o limite de gravação conjunta.');
  const movementRefs=movements.map(row=>db.doc(root(company,'sm2_movimentos')+'/'+row.id));
  for(const ref of movementRefs)if((await tx.get(ref)).exists)fail(409,'Movimento existente sem confirmação correspondente. Preserve a operação para conferência.');
  // All reads/validation precede writes: stock, history, load and operation receipt commit together.
  for(const item of changed)tx.update(item.ref,item.row);
  for(const [index,row]of movements.entries())tx.create(movementRefs[index],row);
  for(const {ref,patch}of loadUpdates)tx.update(ref,patch);
  const result={operationId:command.operationId,companyId:company,loadId:command.loadId,confirmedAt:lastAt,adjustedPieces,withdrawnPieces,stockRecordIds:changed.map(item=>item.ref.path.split('/').at(-1))};
  tx.set(metaRef,{lastCommittedAt:lastAt});tx.create(operationRef,{digest,result,createdBy:identity.uid});
  return {...result,alreadyApplied:false};
 });
}
