function mountMaterialReturnsV970(){
 const panel=document.getElementById('materialReturnsV970');if(!panel)return;
 const el=id=>document.getElementById(id),core=window.__smCrmCoreV913,money=cents=>Number(cents/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
 const add=(host,tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;host.append(n);return n;};
 const button=(host,text,fn,primary=false)=>{const n=add(host,'button',text,'btn btn-'+(primary?'primary':'secondary'));n.type='button';n.onclick=fn;return n;};
 const status=text=>el('returnStatusV970').textContent=text;
 let bound='',origins=[],cursor=null,listKind='order',selected=null,state=null,loading=false,generation=0,pending=null;
 const session=()=>{const user=authV456.currentUser;return {uid:user?.uid||'',companyId:empresaV456,owner:parent.__smEmployeeMember?.()?.papel==='admin'};};
 const stamp=s=>JSON.stringify([s.uid,s.companyId,s.owner]);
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
  if(!response.ok){if([401,403].includes(response.status))reset();throw Error(result.error||'Não foi possível concluir a operação.');}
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
   if(!more){origins=[];cursor=null;listKind=el('returnKindV970').value;el('returnDetailV970').replaceChildren();selected=null;}
   const result=await request({action:'origins',kind:listKind,cursor:more?cursor:null});if(token!==generation)return;
   const map=new Map(origins.map(row=>[row.id,row]));for(const row of result.rows)map.set(row.id,row);origins=[...map.values()];cursor=result.nextCursor;showOrigins();status('Consulta concluída. '+origins.length+' entrega(s) encontrada(s).'+(cursor?' Há mais registros para consultar.':''));
  }catch(error){status(error.message);}finally{loading=false;}
 }
 function backToOrigins(){
  if(pending){status('Consulte o resultado da confirmação anterior.');return;}
  selected=null;state=null;el('returnDetailV970').replaceChildren();showOrigins();
  status('Escolha outra entrega nos resultados já consultados.');
  el('returnOriginsV970').scrollIntoView?.({block:'start',behavior:'smooth'});
 }
 function revealDetail(){el('returnOriginsV970').hidden=true;el('returnMoreV970').hidden=true;el('returnDetailV970').scrollIntoView?.({block:'start',behavior:'smooth'});}
 async function openSource(kind,id){
  if(pending){status('Consulte o resultado da confirmação anterior.');return;}if(loading)return;loading=true;status('Conferindo entrega e devoluções anteriores…');
  try{const result=await request({action:'source',kind,sourceId:id});selected=result.source;state=result.state;pending=null;renderSource();revealDetail();status('Entrega conferida. Informe apenas os materiais que estão voltando.');}
  catch(error){status(error.message);}finally{loading=false;}
 }
 function renderReceipt(receipt){
  clearPending();
  const host=el('returnDetailV970');host.replaceChildren();const box=add(host,'div',undefined,'card');add(box,'h3','Comprovante de devolução');
  add(box,'p',receipt.customer.name+' · '+receipt.date.split('-').reverse().join('/'));add(box,'p',(receipt.kind==='order'?'Pedido: ':'Carregamento: ')+receipt.sourceId);add(box,'p','Referência: '+receipt.id);
  add(box,'p','Motivo: '+receipt.reason);
  for(const line of receipt.lines){const row=add(box,'div',undefined,'return-line-v970');add(row,'strong',line.description);add(row,'p',Number(line.quantity).toLocaleString('pt-BR',{maximumFractionDigits:6})+' '+line.unit+' · '+({available:'Estoque disponível',inspection:'Em avaliação, fora do estoque disponível',damaged:'Danificado, fora do estoque disponível'})[line.condition]);for(const piece of line.pieces||[])add(row,'p',piece.quantidade+' pç · '+piece.espessura+' × '+piece.largura+' cm × '+piece.comprimento+' m');add(row,'p','Crédito do material: '+money(line.creditCents));}
  add(box,'strong','Crédito registrado: '+money(receipt.creditCents));add(box,'p','Somente material com o desconto da venda. Serviços, frete e acréscimos não foram creditados. Não houve reembolso, baixa no caixa ou abatimento automático da dívida.');
  if(receipt.pickupCents)add(box,'p','Custo de coleta informado: '+money(receipt.pickupCents)+' (registro separado, sem baixa no caixa).');
  add(box,'p','Materiais em avaliação ou danificados ficam registrados no comprovante, sem entrada no estoque disponível.');
  const receiptText=['COMPROVANTE DE DEVOLUÇÃO',receipt.customer.name,receipt.date.split('-').reverse().join('/'),(receipt.kind==='order'?'Pedido: ':'Carregamento: ')+receipt.sourceId,'Referência: '+receipt.id,'Motivo: '+receipt.reason,...receipt.lines.map(line=>line.description+' · '+Number(line.quantity).toLocaleString('pt-BR',{maximumFractionDigits:6})+' '+line.unit+' · '+({available:'Estoque disponível',inspection:'Em avaliação',damaged:'Danificado'})[line.condition]+' · Crédito '+money(line.creditCents)+(line.pieces||[]).map(piece=>'\n  '+piece.quantidade+' pç · '+piece.espessura+' × '+piece.largura+' cm × '+piece.comprimento+' m').join('')),'Crédito registrado: '+money(receipt.creditCents),'Somente material com desconto; sem reembolso ou abatimento automático.',...(receipt.pickupCents?['Coleta informada: '+money(receipt.pickupCents)+' · sem baixa no caixa']:[])].join('\n');
  const actions=add(box,'div',undefined,'return-actions-v970');button(actions,'Imprimir / salvar PDF',()=>{const win=window.open('about:blank','_blank');if(!win){status('Permita a abertura da janela para imprimir o comprovante.');return;}win.opener=null;win.document.title='Devolução '+receipt.id;const pre=win.document.createElement('pre');pre.textContent=receiptText;pre.style.cssText='white-space:pre-wrap;font:14px/1.5 sans-serif;margin:24px';win.document.body.append(pre);win.focus();win.print();});
  button(actions,'Copiar comprovante',async()=>{try{await navigator.clipboard.writeText(receiptText);status('Comprovante copiado.');}catch{status('Não foi possível copiar automaticamente. Selecione o texto do comprovante.');}});
  button(actions,'Voltar às entregas',backToOrigins);
 }
 function renderSource(){
  const host=el('returnDetailV970');host.replaceChildren();const box=add(host,'div',undefined,'card');button(box,'← Voltar às entregas',backToOrigins);add(box,'h3','Nova devolução');
  add(box,'strong',selected.customer.name);add(box,'p',(selected.kind==='order'?'Pedido: ':'Carregamento: ')+selected.id);
  button(box,'Abrir documento',()=>{
   try{
    if(selected.kind==='order')core.openDocument(selected.id);
    else{
     if(typeof window.abrirCarregamentoV408!=='function')throw Error('O carregamento não está disponível neste aparelho. Sincronize os carregamentos.');
     abrirInicioDestinoV492('carregamentos');window.abrirCarregamentoV408(selected.id);
    }
    status('Documento aberto para conferência. Volte a Trocas e devoluções para continuar; os campos preenchidos foram mantidos.');
   }catch(error){status(error.message);}
  });
  add(box,'p','Confira o documento original antes de lançar. Os itens abaixo seguem a mesma ordem da entrega.');
  add(box,'p','Crédito somente do material com desconto. Serviços, frete e acréscimos ficam fora do cálculo. O crédito fica registrado para acerto posterior; não altera recebimentos ou dívida automaticamente.');
  const form=add(box,'form'),inputs=[];
  for(const line of selected.lines){
   const remaining=(line.soldUnits-(state.returned[line.key]||0))/line.scale,row=add(form,'div',undefined,'return-line-v970');add(row,'strong','Item '+(Number(line.key)+1)+' · '+line.description);add(row,'p','Disponível para devolver: '+Number(remaining).toLocaleString('pt-BR',{maximumFractionDigits:6})+' '+line.unit);
   const grid=add(row,'div',undefined,'return-line-grid-v970'),qLabel=add(grid,'label','Quantidade devolvida ('+line.unit+')'),quantity=add(qLabel,'input');quantity.inputMode=line.scale===1?'numeric':'decimal';quantity.placeholder='0';quantity.disabled=remaining<=0;
   const conditionLabel=add(grid,'label','Condição / destino'),condition=add(conditionLabel,'select');for(const [value,text]of [['inspection','Em avaliação'],['available','Aprovado para estoque'],['damaged','Danificado']])condition.add(new Option(text,value));
   const entry={line,quantity,condition,pieces:[]};inputs.push(entry);
   if((line.physical.tipoMedida||line.physical.tipoCadastro||'m3')==='m3'){
    const calculator=add(row,'div',undefined,'return-calculator-v971');calculator.hidden=true;
    button(row,'Registrar peças',()=>{calculator.hidden=!calculator.hidden;});
    add(calculator,'strong','Calculadora de peças devolvidas');
    add(calculator,'p','Informe as medidas das peças que estão voltando. O crédito usa a venda original com desconto.');
    const fields=add(calculator,'div',undefined,'return-line-grid-v970'),dimensions={};
    for(const [key,label]of [['espessura','Bitola (cm)'],['largura','Largura (cm)'],['comprimento','Comprimento (m)'],['quantidade','Quantidade (peças)']]){
     const input=add(add(fields,'label',label),'input');input.inputMode=key==='quantidade'?'numeric':'decimal';input.value=key==='quantidade'?'1':String(line.physical[key]||'');dimensions[key]=input;
    }
    const calculated=add(calculator,'div'),message=add(calculator,'p');message.setAttribute('role','status');
    const refresh=()=>{
     calculated.replaceChildren();
     entry.pieces.forEach((piece,index)=>{
      const detail=add(calculated,'div',undefined,'return-piece-v971');
      add(detail,'p',piece.quantidade+' pç · '+piece.espessura+' × '+piece.largura+' cm × '+piece.comprimento+' m');
      button(detail,'Remover medida',()=>{entry.pieces.splice(index,1);refresh();});
     });
     const result=entry.pieces.length?returnPiecesV971(line,entry.pieces):null;
     quantity.readOnly=Boolean(result);quantity.value=result?String(result.quantity):'';
     quantity.oninput?.();output.replaceChildren();
     message.textContent=result?'Total calculado: '+result.quantity.toLocaleString('pt-BR',{maximumFractionDigits:6})+' '+line.unit:'';
    };
    button(calculator,'Lançar peças',()=>{
     try{
      const piece=Object.fromEntries(Object.entries(dimensions).map(([key,input])=>[key,input.value]));
      const result=returnPiecesV971(line,[...entry.pieces,piece]);
      if(result.units>line.soldUnits-(state.returned[line.key]||0))throw Error('As peças ultrapassam o saldo disponível para devolver.');
      entry.pieces=result.rows;refresh();dimensions.quantidade.value='1';
     }catch(error){message.textContent=error.message;}
    });
   }
  }
  const reasonLabel=add(form,'label','Motivo da devolução'),reason=add(reasonLabel,'textarea');reason.required=true;reason.maxLength=1000;
  const stockLabel=add(form,'label','Estoque para materiais aprovados'),stock=add(stockLabel,'select');stock.add(new Option('Estoque 1','estoque1'));stock.add(new Option('Estoque 2','estoque2'));
  const dateLabel=add(form,'label','Data da devolução'),date=add(dateLabel,'input');date.type='date';date.required=true;date.value=crmToday();date.min=selected.date;date.max=crmToday();
  const costLabel=add(form,'label','Custo de coleta informado (R$, opcional, sem baixa automática no caixa)'),cost=add(costLabel,'input');cost.inputMode='decimal';cost.placeholder='0,00';
  const output=add(form,'div',undefined,'return-summary-v970');output.setAttribute('role','status');
  const review=button(form,'Conferir devolução',()=>{} ,true);review.type='submit';
  let frozen=false;
  form.onsubmit=async event=>{
   event.preventDefault();if(frozen)return;
   try{
    const costText=cost.value.trim().replace(',','.'),pickupCents=costText?Math.round(Number(costText)*100):0;
    if(costText&&!/^\d+(?:\.\d{1,2})?$/.test(costText)||!Number.isSafeInteger(pickupCents)||pickupCents<0)throw Error('Confira o custo da coleta, com até duas casas decimais.');
    const lines=inputs.filter(row=>row.quantity.value.trim()&&Number(row.quantity.value.replace(',','.'))!==0).map(row=>({key:row.line.key,quantity:row.quantity.value,condition:row.condition.value,...(row.pieces.length?{pieces:row.pieces}:{} )}));
    const input={id:crypto.randomUUID(),kind:selected.kind,sourceId:selected.id,signature:selected.signature,revision:state.revision,date:date.value,reason:reason.value,stock:stock.value,refundServices:false,pickupCents,lines,acknowledged:true};
    if(!crmDate(input.date)||input.date<selected.date||input.date>crmToday())throw Error('Confira a data da devolução.');
    const summary=materialReturnV970(selected,state,input);output.replaceChildren();add(output,'strong','Crédito a registrar: '+money(summary.creditCents));for(const line of summary.lines){add(output,'p',line.description+' · '+line.quantity+' '+line.unit+' · '+({available:'Estoque disponível',inspection:'Em avaliação',damaged:'Danificado'})[line.condition]+' · '+money(line.creditCents));for(const piece of line.pieces||[])add(output,'p',piece.quantidade+' pç · '+piece.espessura+' × '+piece.largura+' cm × '+piece.comprimento+' m');}add(output,'p','Confira quantidades, condições e estoque. A entrega original e os outros clientes permanecem preservados.');
    const confirm=button(output,'Confirmar devolução e registrar crédito',async()=>{
     if(pending)return;try{savePending(input);}catch(error){status(error.message);return;}pending=input;frozen=true;for(const node of form.querySelectorAll('input,select,textarea,button'))node.disabled=true;status('Confirmando devolução…');
     try{const result=await request({action:'confirm',...input});renderReceipt(result.receipt);status('Devolução e crédito registrados.');}
     catch(error){
      status(error.message+' Consulte o resultado antes de iniciar outra confirmação.');
      const actions=add(box,'div',undefined,'return-actions-v970');
      button(actions,'Consultar resultado desta confirmação',()=>consultPending(input,actions));
     }
    },true);
    const invalidate=()=>{output.replaceChildren();};for(const node of form.querySelectorAll('input,select,textarea')){node.oninput=invalidate;node.onchange=invalidate;}
   }catch(error){output.textContent=error.message;}
  };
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
 el('returnFindV970').onclick=()=>find();el('returnMoreV970').onclick=()=>find(true);el('returnSearchV970').oninput=()=>{if(selected&&!pending){selected=null;state=null;el('returnDetailV970').replaceChildren();}showOrigins();};el('returnKindV970').onchange=()=>{if(pending){el('returnKindV970').value=listKind;status('Consulte o resultado da confirmação anterior.');return;}origins=[];cursor=null;selected=null;state=null;showOrigins();el('returnDetailV970').replaceChildren();};
 el('returnHistoryV970').onclick=history;
 new MutationObserver(()=>{if(panel.classList.contains('active'))activate();}).observe(panel,{attributes:true,attributeFilter:['class']});
 window.addEventListener('focus',()=>{if(bound!==stamp(session())){reset();if(panel.classList.contains('active'))activate();}});
 reset();if(panel.classList.contains('active'))activate();
}
setTimeout(mountMaterialReturnsV970,0);
