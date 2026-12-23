import {resolveCompanyMemberRole} from './company-session.mjs';
import {billingAccessRef,billingAccessState} from './billing-access.mjs';
import {PlatformError} from './platform.mjs';
import {employeeCan} from '../../../public/employee-permissions.mjs';
import {verifiedSharedDocument} from './verified-shared-document.mjs';

const summaryAreas={orcamento:'budgets',carga:'loads',estoque1:'stock',estoque2:'stock',transferencia:'stock',plaina:'stock'};
const text=(value,max)=>typeof value==='string'?value.trim().slice(0,max):'';

export function normalizeSharedDocument(input){
  if(!input||!['resumo','orcamento','orcamento-salvo','pedido'].includes(input.tipo))throw new PlatformError(400,'Documento inválido.');
  const nome=text(input.nome,150),cliente=text(input.cliente,150),entrega=text(input.entrega,40);
  if(!Array.isArray(input.itens)||!input.itens.length||input.itens.length>500||!Array.isArray(input.totais)||input.totais.length>10)
    throw new PlatformError(400,'Confira os itens antes de compartilhar.');
  const itens=input.itens.map(row=>{
    const produto=text(row?.produto,180),quantidade=text(row?.quantidade,40),medidas=text(row?.medidas,100);
    const volume=text(row?.volume,60),valor=input.tipo==='resumo'?'':text(row?.valor,60);
    if(!produto||!volume)throw new PlatformError(400,'Há um item sem produto ou medida.');
    return {produto,quantidade,pacotes:text(row?.pacotes,40),medidas,volume,valor,servicos:input.tipo==='resumo'?'':text(row?.servicos,100),
      valorComServicos:input.tipo==='resumo'?'':text(row?.valorComServicos,60)};
  });
  const totais=input.totais.map(row=>({rotulo:text(row?.rotulo,70),valor:text(row?.valor,100)})).filter(row=>row.rotulo&&row.valor);
  const productInput=input.totaisProdutos===undefined?[]:input.totaisProdutos;
  if(!Array.isArray(productInput)||productInput.length>500)throw new PlatformError(400,'Totais por produto inválidos.');
  const totaisProdutos=productInput.map(row=>{
    const produto=text(row?.produto,180),volume=text(row?.volume,60);
    if(!produto||!volume)throw new PlatformError(400,'Confira os totais por produto.');
    return {produto,volume,quantidade:text(row?.quantidade,40),pacotes:text(row?.pacotes,40)};
  });
  return {tipo:input.tipo,nome,cliente,entrega,itens,totais,totaisProdutos,...(input.clienteDetalhes?{clienteDetalhes:text(input.clienteDetalhes,1200)}:{}),...(input.acrescimoDescricao?{acrescimoDescricao:text(input.acrescimoDescricao,300)}:{})};
}

export async function authorizeSharedDocument(db,identity,input,read=ref=>ref.get()){
  if(!input||!['resumo','orcamento','orcamento-salvo','pedido'].includes(input.tipo))throw new PlatformError(400,'Documento inválido.');
  const member=(await read(db.doc('membros/'+identity.uid))).data();
  if(member?.ativo!==true||!/^[-\w]{1,120}$/.test(member.empresaId||''))throw new PlatformError(403,'Conta sem empresa ativa.');
  const empresaId=member.empresaId;
  const [company,policy]=await Promise.all([read(db.doc('empresas/'+empresaId)),read(billingAccessRef(db,empresaId))]);
  const role=resolveCompanyMemberRole(member,company.data(),identity).member;
  const summaryArea=Object.hasOwn(summaryAreas,input.destino)?summaryAreas[input.destino]:null;
  const allowed=input.tipo==='resumo'
    ?employeeCan(role,'calculator',true)&&!!summaryArea&&employeeCan(role,summaryArea,true)&&(summaryArea!=='loads'||role.papel==='admin')
    :employeeCan(role,'orders',true);
  const access=billingAccessState(policy.data());
  if(!allowed||!access.read||!access.write)throw new PlatformError(403,'Sem permissão de alteração para compartilhar este documento.');
  return {empresaId};
}

export async function prepareSharedDocument(db,identity,input,read=ref=>ref.get()){
 const {empresaId}=await authorizeSharedDocument(db,identity,input,read);
 const document=normalizeSharedDocument(await verifiedSharedDocument(db,empresaId,input,read));
 return {empresaId,document};
}

