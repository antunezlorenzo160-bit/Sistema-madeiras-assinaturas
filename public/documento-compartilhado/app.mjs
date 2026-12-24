import {publicAccessFetch} from '../public-access-wait.mjs?v=1032';
import {returnMeasureDisplayV996} from '../return-measure-display.mjs';
// V909: catalog labels may already contain the product; keep each adjacent segment once.
function nomeProdutoSemRepeticaoV909(value){
 const parts=String(value||'').split(/\s+[—–·]\s+/),clean=[];
 const key=s=>s.trim().normalize('NFC').toLocaleLowerCase('pt-BR').replace(/\s+/g,' ');
 for(const part of parts){if(part.trim()&&key(part)!==key(clean[clean.length-1]||''))clean.push(part.trim());}
 return clean.join(' — ');
}

const status=document.querySelector('#status');
let requestVersion=0;
const append=(parent,tag,value,className)=>{
  const node=document.createElement(tag);
  if(value)node.textContent=value;
  if(className)node.className=className;
  parent.append(node);
  return node;
};
function show(data){
  const title={resumo:'Resumo dos lançamentos',orcamento:'Orçamento','orcamento-salvo':'Orçamento',pedido:'Pedido',devolucao:'Comprovante de devolução',troca:'Comprovante de troca'}[data.tipo];
  document.querySelector('#title').textContent=document.title=title;
  const info=document.querySelector('#info');
  if(data.nome&&!(data.tipo==='devolucao'&&data.nome==='Comprovante de devolução'))append(info,'p',data.nome);
  if(data.cliente)append(info,'p','Cliente: '+data.cliente);
  if(data.clienteDetalhes)append(info,'p',data.clienteDetalhes);
  if(data.acrescimoDescricao)append(info,'p','Descrição do acréscimo: '+data.acrescimoDescricao);
  if(!['devolucao','troca'].includes(data.tipo)&&(data.entrega||data.tipo!=='resumo'))append(info,'p','Entrega: '+(data.entrega||'a combinar'));
  const content=document.querySelector('#content');
  if(data.acertos){const section=append(content,'section');append(section,'h2','Acertos confirmados');append(section,'p',data.acertosNota);for(const e of data.acertos)append(section,'p',[e.descricao,e.valor,e.data,e.forma,'Ref.: '+e.referencia].filter(Boolean).join(' · '));}
  if(data.totais.length||data.totaisProdutos?.length){
    const totals=append(append(content,'section',null,'totals'),'dl');
    for(const row of data.totais){append(totals,'dt',row.rotulo);append(totals,'dd',row.valor);}
    const products=data.totaisProdutos||[];
    // A single product that equals the document volume adds no new information below the amounts.
    const volumeText=value=>String(value||'').trim().replace(/\s+/g,' ');
    const repeatedVolume=['orcamento','orcamento-salvo','pedido'].includes(data.tipo)&&products.length===1&&data.totais.some(row=>row.rotulo==='Volume total'&&volumeText(row.valor)===volumeText(products[0].volume));
    for(const row of repeatedVolume?[]:products){
      append(totals,'dt',nomeProdutoSemRepeticaoV909(row.produto));append(totals,'dd',row.volume);
    }
  }
  const section=append(content,'section',null,'items');
  append(section,'h2','Itens');
  const table=append(section,'table');
  const head=append(append(table,'thead'),'tr');
  const priced=data.tipo!=='resumo',packets=data.itens.some(item=>Boolean(item.pacotes));
  for(const title of ['Produto e medidas',...(packets?['Pk']:[]),'Qtd.',data.tipo==='devolucao'?'Condição':'Volume/área',...(priced?[data.tipo==='devolucao'?'Crédito registrado':'Valor da madeira']:[])])append(head,'th',title).scope='col';
  const body=append(table,'tbody');
  for(const item of data.itens){
    const row=append(body,'tr'),product=append(row,'td');
    append(product,'div',item.produto,'product');
    const medidas=data.tipo==='devolucao'?String(item.medidas||'').replace(/(?:Retorno|Origem|Destino):\s*Estoque\s*[12]\s*(?:[·•]\s*)?/gi,'').trim():item.medidas;
    const detail=data.tipo==='devolucao'?returnMeasureDisplayV996({...item,medidas}):medidas;
    if(detail)append(product,'div',detail);
    if(priced&&item.servicos)append(product,'small',item.servicos,'services');
    if(packets)append(row,'td',item.pacotes||'—','packet-count');
    append(row,'td',item.quantidade);
    append(row,'td',data.tipo==='devolucao'&&item.volume==='Estoque disponível'?'Material aprovado':item.volume);
    if(priced){
      const price=append(row,'td',null,'material-value');
      append(price,'div',item.valor);
      if(item.valorComServicos){
        append(price,'small','Com serviços','services');
        append(price,'strong',item.valorComServicos);
      }
    }
  }
}

async function load(){
  const version=++requestVersion,token=location.hash.slice(1);
  document.querySelector('#title').textContent=document.title='Documento compartilhado';
  document.querySelector('#info').replaceChildren();
  document.querySelector('#content').replaceChildren();
  status.hidden=false;
  status.textContent='Carregando documento…';
  try{
    if(!/^[A-Za-z0-9_-]{43}$/.test(token))throw new Error('Peça à empresa o link do documento.');
    const response=await publicAccessFetch('/.netlify/functions/compartilhar-documento',{
      method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',signal:AbortSignal.timeout(20000),
      body:JSON.stringify({action:'view',token})
    });
    const result=await response.json();
    if(!response.ok)throw new Error(result.error||'Não foi possível abrir o documento.');
    if(version!==requestVersion)return;
    show(result.document);
    if(result.transferCopy)document.querySelector('#title').textContent=document.title='Cópia da transferência';
    if(result.updatedAt)append(document.querySelector('#info'),'p','Cópia atualizada em '+new Date(result.updatedAt).toLocaleString('pt-BR'));
    status.hidden=true;
  }catch(error){
    if(version===requestVersion)status.textContent=error.message;
  }
}

window.addEventListener('hashchange',load);
load();

