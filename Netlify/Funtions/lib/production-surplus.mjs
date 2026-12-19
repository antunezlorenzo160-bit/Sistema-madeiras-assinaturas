import {createHash} from 'node:crypto';
import {PlatformError} from './platform.mjs';
import {resolveCompanyMemberRole} from './company-session.mjs';
import {billingAccessRef,billingAccessState} from './billing-access.mjs';
import {employeeCan} from '../../../public/employee-permissions.mjs';
import {baixaCalculadaMaterial,productionSurplusFingerprint} from '../../../public/production-surplus.mjs';

const hash=value=>createHash('sha256').update(value).digest('hex');
const sameMeasure=(row,line)=>['quantidade','espessura','largura','comprimento'].every(key=>Math.abs(Number(row[key])-line[key])<1e-8);
const validId=value=>typeof value==='string'&&/^[-\w]{1,180}$/.test(value);

export async function settleProductionSurplus(db,identity,input,now=Date.now()){
  if(!validId(input?.orderId)||!Number.isSafeInteger(input.itemIndex)||input.itemIndex<0||
    !Number.isSafeInteger(input.surplusIndex)||input.surplusIndex<0||
    !['ignore','stock'].includes(input.action)||input.action==='stock'&&!['estoque1','estoque2'].includes(input.stock))
    throw new PlatformError(400,'Confira a sobra e o destino.');
  return db.runTransaction(async tx=>{
    const member=(await tx.get(db.doc('membros/'+identity.uid))).data();
    if(member?.ativo!==true||!validId(member.empresaId)||member.empresaId!==input.companyId)throw new PlatformError(403,'A empresa mudou. Abra o pedido novamente.');
    const companyId=member.empresaId,base=`empresas/${companyId}/dados/`;
    const [company,policy]=await Promise.all([tx.get(db.doc('empresas/'+companyId)),tx.get(billingAccessRef(db,companyId))]);
    const {member:access}=resolveCompanyMemberRole(member,company.data(),identity);
    if(!employeeCan(access,'production',true)||input.action==='stock'&&!employeeCan(access,'stock',true)||!billingAccessState(policy.data(),now).write)
      throw new PlatformError(403,'Você não tem permissão para registrar esta sobra.');

    const orderRef=db.doc(base+'sm2_orcamentos_guardados/registros/'+input.orderId);
    const order=(await tx.get(orderRef)).data();
    const items=[order?.itens,order?.linhas,order?.pecas,order?.resumo].find(Array.isArray);
    const item=items?.[input.itemIndex];
    if(!order||order.excluido||!['confirmado','entregue'].includes(order.status)||!item||(item.tipoMedida||item.tipoCadastro||'m3')!=='m3')
      throw new PlatformError(404,'Linha de produção não encontrada.');
    const itemId=String(item.id||item.uid||item.key||'');
    const materialKey=itemId||`${item.especie||item.madeira||''}|${item.espessura||''}|${item.largura||''}|${item.comprimento||item.comp||''}|${item.quantidade||item.qtd||item.pecas||''}|${input.itemIndex}`;
    const calc=baixaCalculadaMaterial(item,order.materiaisUsadosProducao?.[materialKey]);
    const fingerprint=productionSurplusFingerprint(calc),surplus=calc.sobras[input.surplusIndex];
    if(!surplus||calc.erros.length||fingerprint!==input.fingerprint)
      throw new PlatformError(409,'O material usado mudou. Atualize a planilha antes de decidir sobre a sobra.');
    const itemKey=hash(itemId?'id:'+itemId:'idx:'+input.itemIndex);
    const decisionRef=db.doc(orderRef.path+'/sobrasProducao/'+itemKey);
    const decision=(await tx.get(decisionRef)).data();
    if(decision&&decision.fingerprint!==fingerprint)
      throw new PlatformError(409,'Já há uma decisão registrada para as sobras desta linha. Confira o material usado.');
    const existing=decision?.rows?.[input.surplusIndex];
    if(existing)return {empresaId:companyId,itemIndex:input.itemIndex,entry:decision};

    let stockRow,movement,stockRef,moveRef;
    if(input.action==='stock'){
      const used=await tx.get(db.collection(base+'sm2_carregamentos/registros').where('producaoPendenteV388.pedidoId','==',input.orderId).limit(401));
      if(used.docs.length>400)throw new PlatformError(409,'Há muitas baixas para conferir neste pedido.');
      const sources=used.docs.map(doc=>doc.data()).filter(row=>row.cargaBaixadaEm&&row.cargaStatus==='concluido'&&!row.excluido&&!row.cargaArquivadaInconsistenteEm&&
        row.producaoPendenteV388?.itemIndex===input.itemIndex);
      const sourceIndexes=surplus.tipo==='excedente'?calc.specs.map((_,index)=>index):[surplus.origem];
      const candidates=sourceIndexes.map(index=>sources.filter(row=>row.producaoPendenteV388.linhaIndex===index&&sameMeasure(row,calc.linhas[index])));
      if(candidates.some(rows=>rows.length!==1))throw new PlatformError(409,'Conclua e sincronize a baixa do material usado antes de lançar a sobra.');
      const material=candidates.flat(),source=material[0],green=source.estadoMadeira==='verde';
      if(!validId(source.madeiraId)||material.some(row=>row.madeiraId!==source.madeiraId||(row.estadoMadeira==='verde')!==green))
        throw new PlatformError(409,'Confira a espécie e o estado da madeira usada para esta sobra.');
      const volume=surplus.quantidade*surplus.espessura*surplus.largura*surplus.comprimento/10000;
      if(!Number.isFinite(volume)||volume<=0)throw new PlatformError(409,'A sobra tem volume inválido.');
      const id='sobra-'+hash(input.orderId+':'+itemKey+':'+input.surplusIndex);
      stockRef=db.doc(base+'sm2_'+input.stock+'/registros/'+id);
      moveRef=db.doc(base+'sm2_movimentos/registros/'+id);
      const {tipo,origem,...measures}=surplus;
      const preco=Number(source.preco||0);
      const data=new Date(now).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'});
      stockRow={...measures,id,madeira:source.madeira||item.madeira||item.especie||'',madeiraId:source.madeiraId,
        especie:source.especie||item.especie||'',produto:source.produto||'',qualidade:source.qualidade||'',tipoMedida:'m3',destino:input.stock,
        ...(source.acabamentoV992==='aplainado'?{acabamentoV992:'aplainado',endireitadoV992:source.endireitadoV992===true}:{}),estadoMadeira:green?'verde':'seca',volume,preco,valor:volume*preco,data,atualizadoEm:now,sobraProducao:{pedidoId:input.orderId,itemIndex:input.itemIndex}};
      movement={...measures,id,data,madeira:stockRow.madeira,madeiraId:stockRow.madeiraId,especie:stockRow.especie,produto:stockRow.produto,
        qualidade:stockRow.qualidade,...(stockRow.acabamentoV992?{acabamentoV992:stockRow.acabamentoV992,endireitadoV992:stockRow.endireitadoV992}:{}),tipo:'entrada',origem:input.stock==='estoque1'?'Estoque 1':'Estoque 2',origemMovimentacao:'Sobra de produção',tipoCadastro:'m3',volume,atualizadoEm:now,sobraProducao:stockRow.sobraProducao};
    }
    const entry={fingerprint,rows:{...decision?.rows,[input.surplusIndex]:{action:input.action,...(stockRow?{stock:input.stock}:{}),at:now,by:identity.uid}}};
    if(stockRow){tx.create(stockRef,stockRow);tx.create(moveRef,movement);}
    tx.set(decisionRef,entry);
    tx.update(orderRef,{[`sobrasProducaoDecisoes.${input.itemIndex}`]:entry,atualizadoEm:now});
    return {empresaId:companyId,itemIndex:input.itemIndex,entry};
  });
}

