function mountMaterialReturnsV970(){
 const panel=document.getElementById('materialReturnsV970');if(!panel)return;
 const el=id=>document.getElementById(id),core=window.__smCrmCoreV913,money=cents=>Number(cents/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
 const add=(host,tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;host.append(n);return n;};
 const button=(host,text,fn,primary=false)=>{const n=add(host,'button',text,'btn btn-'+(primary?'primary':'secondary'));n.type='button';n.onclick=fn;return n;};
 const status=text=>el('returnStatusV970').textContent=text;
 let bound='',origins=[],cursor=null,listKind='order',selected=null,state=null,loading=false,generation=0,pending=null;
 const session=()=>{const user=authV456.currentUser;return {uid:user?.uid||'',companyId:empresaV456,owner:parent.__smEmployeeMember?.()?.papel==='admin'};};
 const stamp=s=>JSON.stringify([s.uid,s.companyId,s.owner]);
 const calculator=createReturnCalculatorV973({
  guard(){if(bound!==stamp(session())||!session().owner)throw Error('A sessão ou empresa mudou. Reabra as devoluções.');},
  hasPending:()=>Boolean(pending),
  openDocument,
  showReceipt:renderReceipt,
  resume(){if(pending)activate();else if(selected)renderSource();},
  async confirm({entry,entries,all,stock,reason,date,refundProcessingV992,destinationV993}){
   if(pending)throw Error('Confira a confirmação anterior.');
   const input={id:crypto.randomUUID(),kind:selected.kind,sourceId:selected.id,signature:selected.signature,revision:state.revision,...(selected.financial?.signature?{financialSignature:selected.financial.signature}:{}),date,reason,stock,...(destinationV993?{destinationV993:true}:{}),refundServices:false,...(refundProcessingV992?{refundProcessingV992:true,processingSignature:selected.processingSignature}:{}),pickupCents:0,lines:entries||[entry],acknowledged:true,calculator:true,...(all?{all:true}:{})};
   materialReturnV970(selected,state,input);
   savePending(input);pending=input;
   try{const result=await request({action:'confirm',...input});clearPending();return result;}
   catch(error){if(error.returnRejected)clearPending();throw error;}
  },
  async recover(){
   if(!pending)return null;
   const result=await request({action:'receipt',id:pending.id});
   if(result.receipt)clearPending();
   return result.receipt?result:null;
  },
  async retry(){
   if(!pending)throw Error('Não há confirmação pendente.');
   const result=await request({action:'confirm',...pending});clearPending();return result;
  }
 });
 window.__smReturnCalcV973=calculator;
 function openDocument(source=selected){
  if(bound!==stamp(session())||!session().owner)throw Error('A sessão mudou. Reabra as devoluções.');
  return openReturnDocumentV974(source);
 }

 const pendingKey=()=>{const s=session();return 'return_pending_v970_'+s.companyId+'_'+s.uid;};
 function savePending(input){try{window.sessionStorage?.setItem(pendingKey(),JSON.stringify(input));}catch{throw Error('Não foi possível guardar a confirmação neste aparelho. Libere espaço antes de confirmar.');}}
 function clearPending(){try{window.sessionStorage?.removeItem(pendingKey());}catch{}pending=null;}
 async function consultPending(input,host){
  try{
   const result=await request({action:'receipt',id:input.id});
   if(result.receipt){renderReceipt(result.receipt);status('Confirmação localizada.');return;}
   button(host,'Repetir a mesma confirmação',async()=>{try{const result=await request({action:'confirm',...input});renderReceipt(result.receipt);status('Devolução e crédito registrados.');}catch(error){status(error.message);}});
   status('Confirmação ainda não localizada. Você pode repetir os mesmos dados com a mesma referência.');
  }catch(error){status(error.message);}
 }
 function activate(){
  if(bound!==stamp(session()))reset();
  if(!session().owner){status('Área exclusiva do responsável autorizado pela empresa.');return;}
  try{const saved=JSON.parse(window.sessionStorage?.getItem(pendingKey())||'null');if(saved?.id){pending=saved;const host=el('returnDetailV970');host.replaceChildren();const card=add(host,'div',undefined,'card');add(card,'h3','Conferir confirmação anterior');add(card,'p','Há uma confirmação cujo resultado precisa ser consultado antes de iniciar outra devolução.');button(card,'Consultar resultado desta confirmação',()=>consultPending(saved,card));status('Confira o resultado da confirmação anterior.');return;}}catch{}
  status('Escolha Pedido ou Carregamento e consulte as entregas.');
 }
 function reset(){
  document.getElementById('returnDocumentV974')?.close?.();calculator.stop(true);
  generation++;origins=[];cursor=null;selected=null;state=null;pending=null;loading=false;bound=stamp(session());
  el('returnOriginsV970').replaceChildren();el('returnOriginsV970').hidden=false;el('returnDetailV970').replaceChildren();el('returnMoreV970').hidden=true;
 }
 async function request(input){
  const s=session();if(!s.uid||!s.owner)throw Error('Esta área é exclusiva do responsável autorizado pela empresa.');
  if(!navigator.onLine)throw Error('Conecte-se à internet para consultar ou confirmar uma devolução.');
  if(stamp(s)!==bound)reset();
  const user=authV456.currentUser;let response,result;
  try{response=await fetch('/.netlify/functions/company-material-returns',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+await user.getIdToken()},body:JSON.stringify({...input,companyId:s.companyId}),signal:AbortSignal.timeout(30000)});result=await response.json();}
  catch(error){throw Error(['TimeoutError','AbortError'].includes(error.name)?'A confirmação demorou para responder. Consulte o resultado antes de repetir.':'Não foi possível conectar ao servidor. Consulte o resultado antes de repetir uma confirmação.');}
if(stamp(session())!==stamp(s)){reset();throw Error('A sessão mudou. Reabra o módulo.');}
  if(!response.ok){if([401,403].includes(response.status))reset();const error=Error(result.error||'Não foi possível concluir a operação.');error.returnRejected=[400,401,403,404,409].includes(response.status);throw error;}
  if(result.companyId!==s.companyId)throw Error('Resposta de outra empresa descartada.');return result;
 }
 function showOrigins(){
  const host=el('returnOriginsV970');host.replaceChildren();const search=el('returnSearchV970').value.trim().toLocaleLowerCase('pt-BR');
  const rows=origins.filter(row=>[row.customer,row.reference,row.id,row.at?new Date(row.at).toLocaleDateString('pt-BR'):''].join(' ').toLocaleLowerCase('pt-BR').includes(search));
  for(const row of rows){const box=add(host,'div',undefined,'return-origin-v970');add(box,'strong',row.customer);add(box,'p',(listKind==='order'?'Pedido ':'Carregamento ')+row.reference+(row.at?' · '+new Date(row.at).toLocaleDateString('pt-BR'):''));button(box,'Selecionar entrega',()=>openSource(listKind,row.id));}
  if(!rows.length)add(host,'p',cursor?'Nenhum resultado nesta página. Consulte mais entregas.':'Nenhuma entrega encontrada nos registros consultados.');
  host.hidden=Boolean(selected);el('returnMoreV970').hidden=Boolean(selected)||!cursor;
 }
 async function find(more=false){
  if(pending){status('Consulte o resultado da confirmação anterior antes de iniciar outra devolução.');return;}if(loading)return;if(bound!==stamp(session()))reset();const token=++generation;loading=true;status('Consultando até 100 registros por página…');
  try{
   if(!more){calculator.stop();origins=[];cursor=null;listKind=el('returnKindV970').value;el('returnDetailV970').replaceChildren();selected=null;}
   const result=await request({action:'origins',kind:listKind,cursor:more?cursor:null});if(token!==generation)return;
   const map=new Map(origins.map(row=>[row.id,row]));for(const row of result.rows)map.set(row.id,row);origins=[...map.values()];cursor=result.nextCursor;showOrigins();status('Consulta concluída. '+origins.length+' entrega(s) encontrada(s).'+(cursor?' Há mais registros para consultar.':''));
  }catch(error){status(error.message);}finally{loading=false;}
 }
 function backToOrigins(){
  if(pending){status('Consulte o resultado da confirmação anterior.');return;}
  calculator.stop();selected=null;state=null;el('returnDetailV970').replaceChildren();showOrigins();
  status('Escolha outra entrega nos resultados já consultados.');
  el('returnOriginsV970').scrollIntoView?.({block:'start',behavior:'smooth'});
 }
 function revealDetail(){el('returnOriginsV970').hidden=true;el('returnMoreV970').hidden=true;el('returnDetailV970').scrollIntoView?.({block:'start',behavior:'smooth'});}
 async function openSource(kind,id){
  if(pending){status('Consulte o resultado da confirmação anterior.');return;}if(loading)return;loading=true;status('Conferindo entrega e devoluções anteriores…');
  try{calculator.stop();const result=await request({action:'source',kind,sourceId:id});selected=result.source;state=result.state;pending=null;renderSource();revealDetail();status('Entrega conferida. Informe apenas os materiais que estão voltando.');}
  catch(error){status(error.message);}finally{loading=false;}
 }
 function renderReceipt(receipt){
  clearPending();
  const host=el('returnDetailV970');host.replaceChildren();const box=add(host,'div',undefined,'card');add(box,'h3',receipt.fullReturn?'Comprovante de devolução total':'Comprovante de devolução');
  add(box,'p',receipt.customer.name+' · '+receipt.date.split('-').reverse().join('/'));add(box,'p',(receipt.kind==='order'?'Pedido: ':'Carregamento: ')+receipt.sourceId);add(box,'p','Referência: '+receipt.id);
  add(box,'p','Motivo: '+receipt.reason);
  for(const line of receipt.lines){const row=add(box,'div',undefined,'return-line-v970');add(row,'strong',line.description+(line.acabamentoV992==='aplainado'?' · Aplainado':''));add(row,'p',Number(line.quantity).toLocaleString('pt-BR',{maximumFractionDigits:6})+' '+line.unit+' · '+({available:'Estoque disponível',inspection:'Em avaliação, fora do estoque disponível',damaged:'Danificado, fora do estoque disponível'})[line.condition]);for(const piece of line.pieces||[])add(row,'p',piece.quantidade+' pç · '+piece.espessura+' × '+piece.largura+' cm × '+piece.comprimento+' m');if(line.stock)add(row,'p','Estoque de retorno: '+(line.stock==='estoque2'?'Estoque 2':'Estoque 1'));if(line.closed)add(row,'p','Volume fechado · largura conforme a venda original');if(line.debtReductionCents)add(row,'p','Abatimento da dívida: '+money(line.debtReductionCents));if(line.servicesCents)add(row,'p','Serviços devolvidos: '+money(line.servicesCents));add(row,'p','Crédito do cliente: '+money(line.creditCents));}
  add(box,'strong','Crédito registrado: '+money(receipt.creditCents));add(box,'p','Material com o desconto da venda. Nos aplainados, os serviços são devolvidos somente quando selecionados pelo responsável. Frete e acréscimos ficam fora. A devolução abate o saldo em aberto e gera crédito apenas sobre o valor já pago. Os acertos financeiros confirmados aparecem abaixo.');
  if(receipt.servicesCents)add(box,'p','Aplainamento e endireitamento devolvidos: '+money(receipt.servicesCents));
  if(receipt.materialCents!=null)add(box,'p','Valor do material devolvido: '+money(receipt.materialCents));
  if(receipt.debtReductionCents)add(box,'p','Abatimento da dívida: '+money(receipt.debtReductionCents));
  if(receipt.pickupCents)add(box,'p','Custo de coleta informado: '+money(receipt.pickupCents)+' (registro separado, sem baixa no caixa).');
  add(box,'p','Materiais em avaliação ou danificados ficam registrados no comprovante, sem entrada no estoque disponível.');
  const proofV980=mountReturnProofV980(box,receipt,request);
  const receiptText=['COMPROVANTE DE DEVOLUÇÃO',receipt.customer.name,receipt.date.split('-').reverse().join('/'),(receipt.kind==='order'?'Pedido: ':'Carregamento: ')+receipt.sourceId,'Referência: '+receipt.id,'Motivo: '+receipt.reason,...receipt.lines.map(line=>line.description+' · '+Number(line.quantity).toLocaleString('pt-BR',{maximumFractionDigits:6})+' '+line.unit+' · '+({available:'Material aprovado',inspection:'Em avaliação',damaged:'Danificado'})[line.condition]+' · Crédito '+money(line.creditCents)+(line.pieces||[]).map(piece=>'\n  '+piece.quantidade+' pç · '+piece.espessura+' × '+piece.largura+' cm × '+piece.comprimento+' m').join('')),'Crédito registrado: '+money(receipt.creditCents),...(receipt.servicesCents?['Serviços devolvidos: '+money(receipt.servicesCents)]:[]),'Registro do material devolvido. Os acertos confirmados são informados separadamente.',...(receipt.debtReductionCents?['Abatimento da dívida: '+money(receipt.debtReductionCents)]:[]),...(receipt.pickupCents?['Coleta informada: '+money(receipt.pickupCents)+' · sem baixa no caixa']:[])].join('\n');
  const actions=add(box,'div',undefined,'return-actions-v970');button(actions,'Imprimir / salvar PDF',()=>{const win=window.open('about:blank','_blank');if(!win){status('Permita a abertura da janela para imprimir o comprovante.');return;}win.opener=null;win.document.title='Devolução '+receipt.id;const pre=win.document.createElement('pre');pre.textContent=returnReceiptPrintTextV981(receiptText,proofV980.lines);pre.style.cssText='white-space:pre-wrap;font:14px/1.5 sans-serif;margin:24px';win.document.body.append(pre);win.focus();win.print();});
  button(actions,'Compartilhar link',()=>proofV980.share());
  button(actions,'Voltar às entregas',backToOrigins);
 }
 function renderSource(){
  const host=el('returnDetailV970');host.replaceChildren();const box=add(host,'div',undefined,'card');
  button(box,'← Voltar às entregas',backToOrigins);add(box,'h3','Devolução');
  add(box,'strong',selected.customer.name);add(box,'p',(selected.kind==='order'?'Pedido: ':'Carregamento: ')+selected.id);
  add(box,'p','Confira o documento e clique em Devolver. Os materiais serão registrados pela calculadora original, usando o valor da venda com desconto.');
  button(box,'Abrir documento',()=>{try{openDocument();}catch(error){status(error.message);}});
  button(box,'Devolver',()=>{try{calculator.start(selected,state);}catch(error){status(error.message);}},true);
 }
 async function history(){
  if(pending){status('Consulte o resultado da confirmação anterior.');return;}if(loading)return;loading=true;status('Consultando devoluções…');
  try{const result=await request({action:'list'}),host=el('returnDetailV970');host.replaceChildren();const card=add(host,'div',undefined,'card');add(card,'h3','Histórico de devoluções');
   const rows=[...result.rows];let nextCursor=result.nextCursor;
   const show=()=>{card.replaceChildren();add(card,'h3','Histórico de devoluções');for(const receipt of rows){const row=add(card,'div',undefined,'return-origin-v970');add(row,'strong',receipt.customer.name);add(row,'p',receipt.date.split('-').reverse().join('/')+' · Crédito '+money(receipt.creditCents));button(row,'Ver comprovante',()=>renderReceipt(receipt));}if(!rows.length)add(card,'p','Nenhuma devolução registrada.');
    if(nextCursor)button(card,'Carregar mais devoluções',async()=>{try{const next=await request({action:'list',cursor:nextCursor});rows.push(...next.rows);nextCursor=next.nextCursor;show();status('Histórico consultado.');}catch(error){status(error.message);}});
   };show();
   status('Histórico consultado.');
  }catch(error){status(error.message);}finally{loading=false;}
 }
 window.__smMaterialReturnsV982={async openReceipt(id){const result=await request({action:'receipt',id});if(!result.receipt)throw Error('Comprovante não encontrado.');abrirInicioDestinoV492('materialReturnsV970');renderReceipt(result.receipt);revealDetail();}};
 el('returnFindV970').onclick=()=>find();el('returnMoreV970').onclick=()=>find(true);el('returnSearchV970').oninput=()=>{if(selected&&!pending){calculator.stop();selected=null;state=null;el('returnDetailV970').replaceChildren();}showOrigins();};el('returnKindV970').onchange=()=>{if(pending){el('returnKindV970').value=listKind;status('Consulte o resultado da confirmação anterior.');return;}calculator.stop();origins=[];cursor=null;selected=null;state=null;showOrigins();el('returnDetailV970').replaceChildren();};
 el('returnHistoryV970').onclick=history;
 new MutationObserver(()=>{if(panel.classList.contains('active'))activate();}).observe(panel,{attributes:true,attributeFilter:['class']});
 window.addEventListener('focus',()=>{if(bound!==stamp(session())){reset();if(panel.classList.contains('active'))activate();}});
 reset();if(panel.classList.contains('active'))activate();
}
setTimeout(mountMaterialReturnsV970,0);
