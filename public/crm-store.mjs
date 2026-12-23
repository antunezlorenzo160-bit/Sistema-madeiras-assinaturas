import {crmReduce,crmApplyDocument,crmToday,crmId} from './crm.mjs';
export function createCrmStore({storage,identity,request,newId=()=>crypto.randomUUID(),now=()=>Date.now(),canSend=()=>true,onChange=()=>{}}){
 const initial={...identity()};if(!initial?.companyId||!initial.uid||!initial.read)throw Error('Sem acesso ao CRM.');
 const key='crm_v913_'+initial.companyId+'_'+initial.uid;let state={companyId:initial.companyId,uid:initial.uid,rows:[],pending:[],clients:[],assignees:[],draft:null,histories:{}},busy=false,lastError='',waiters=[];
 try{const saved=JSON.parse(storage.getItem(key)||'null');if(saved?.companyId===initial.companyId&&saved.uid===initial.uid&&Array.isArray(saved.rows)&&Array.isArray(saved.pending))state={...state,...saved};}catch{}
 const active=()=>{const current=identity();if(!current?.read||current.companyId!==initial.companyId||current.uid!==initial.uid)throw Error('A sessão ou empresa mudou. Reabra o CRM.');return current;};
 const notify=()=>onChange();
 const persist=next=>{active();storage.setItem(key,JSON.stringify(next));state=next;notify();};
 function projection(){
  const rows=new Map(state.rows.filter(row=>row.companyId===initial.companyId).map(row=>[row.id,row]));
  for(const entry of state.pending){
   try{const row=rows.get(entry.command.opportunityId),result=crmReduce(row,entry.command,{companyId:initial.companyId,actor:{uid:initial.uid,name:initial.name},assignee:entry.assignee,client:entry.client,document:entry.document,now:entry.at});rows.set(result.row.id,result.row);}catch{if(entry.localRow?.companyId===initial.companyId)rows.set(entry.localRow.id,entry.localRow);}
  }
  return [...rows.values()];
 }
 function enqueue(type,opportunityId,extra={}){
  const member=active();if(!member.write)throw Error('Sem permissão de alterar o CRM.');
  const id=opportunityId||newId();if(state.pending.some(entry=>entry.command.opportunityId===id&&entry.blocked))throw Error('Revise o conflito deste atendimento antes de alterar novamente.');const current=projection().find(row=>row.id===id),command={id:newId(),opportunityId:id,expectedRevision:current?.revision||0,type,...extra};
  const assigneeUid=command.fields?.assigneeUid||current?.assigneeUid,assignee=state.assignees.find(row=>row.uid===assigneeUid)||{uid:member.uid,name:member.name};
  if(assignee.uid!==assigneeUid)throw Error('Escolha um responsável da empresa ativa.');
  const clientId=command.fields?command.fields.clientId:current?.contact?.clientId,found=state.clients.find(row=>row.id===clientId),client=found?{id:found.id,nome:found.name,telefone:found.phone}:null;
  const document=extra.localDocument||current?.document||null;delete command.localDocument;
  const result=crmReduce(current,command,{companyId:initial.companyId,actor:{uid:member.uid,name:member.name},assignee,client,document,now:now()});
  persist({...state,pending:[...state.pending,{command,assignee,client,document,at:now(),localRow:result.row,event:result.event,error:'',blocked:false}]});return result.row;
 }
 async function call(body){const session=active(),result=await request({...body,companyId:session.companyId});active();if(result.companyId!==initial.companyId)throw Error('Resposta de outra empresa descartada.');return result;}
 async function flush(){
  if(busy){await new Promise(resolve=>waiters.push(resolve));return;}active();busy=true;
  try{
   await storage.flush?.();active();const attempted=new Set();
   while(state.pending.length){
    const entry=state.pending.find((item,index)=>!item.blocked&&!attempted.has(item.command.id)&&!state.pending.slice(0,index).some(prior=>prior.command.opportunityId===item.command.opportunityId)&&canSend(item.command));if(!entry)break;
    let result;
    try{result=await call({action:'mutate',command:entry.command});}
    catch(error){
     active();const blocked=error.status>=400&&error.status<500&&![401,404,429].includes(error.status);lastError=error.message;
     persist({...state,pending:state.pending.map(row=>row.command.id===entry.command.id?{...row,error:error.message,blocked}:row)});attempted.add(entry.command.id);if(!error.status||[401,429].includes(error.status))break;continue;
    }
    if(result.row?.companyId!==initial.companyId||result.row.id!==entry.command.opportunityId||!Number.isSafeInteger(result.row.revision))throw Error('Resposta inválida do CRM.');
    const rows=new Map(state.rows.map(row=>[row.id,row]));rows.set(result.row.id,result.row);
    persist({...state,rows:[...rows.values()],pending:state.pending.filter(row=>row.command.id!==entry.command.id)});lastError='';
   }
  }finally{busy=false;for(const resolve of waiters.splice(0))resolve();notify();}
 }
 async function fetchAll(action,extra={}){
  let cursor=null;const rows=[];do{const result=await call({action,cursor,...extra});rows.push(...result.rows);cursor=result.nextCursor||null;}while(cursor);return rows;
 }
 async function refresh(){
  active();await flush();
  const context=await call({action:'context'}),rows=await fetchAll('list');let clients=state.clients;
  if(context.canReadClients)clients=await fetchAll('clients');
  persist({...state,rows:rows.filter(row=>row.companyId===initial.companyId),clients,assignees:context.assignees});
  // Synchronization writes CRM state and requires both permissions on the server.
  for(const row of state.rows.filter(row=>context.canWrite&&context.canReadOrders&&row.document)){
   if(state.pending.some(entry=>entry.command.opportunityId===row.id))continue;
   const result=await call({action:'sync',opportunityId:row.id});if(result.row?.companyId===initial.companyId)persist({...state,rows:state.rows.map(item=>item.id===row.id?result.row:item)});
  }
  lastError='';notify();
 }
 async function syncDocument(documentId){
  active();
  const context=await call({action:'context'});
  if(!context.canWrite||!context.canReadOrders)return;
  for(const row of state.rows.filter(row=>row.document?.id===documentId)){
   if(state.pending.some(entry=>entry.command.opportunityId===row.id))continue;
   const result=await call({action:'sync',opportunityId:row.id});if(result.row?.companyId===initial.companyId)persist({...state,rows:state.rows.map(item=>item.id===row.id?result.row:item)});
  }
 }
 return {
  snapshot(){active();return {...state,rows:projection(),serverRows:state.rows,busy,lastError};},enqueue,flush,refresh,syncDocument,
  setReferences({clients,assignees}){persist({...state,clients:clients||state.clients,assignees:assignees||state.assignees});},
  setDraft(id){if(id&&!projection().some(row=>row.id===id&&row.status==='aberta'))throw Error('Atendimento indisponível.');persist({...state,draft:id?{opportunityId:id,companyId:initial.companyId}:null});},
  async proposal(id,archiveId){return (await call({action:'proposal',opportunityId:id,archiveId})).proposal;},
  async history(id){let rows,offline=false,error='';try{rows=await fetchAll('history',{opportunityId:id});persist({...state,histories:{...state.histories,[id]:rows}});}catch(cause){active();rows=state.histories?.[id]||[];offline=true;error=cause.message;}return {rows:[...rows,...state.pending.filter(entry=>entry.command.opportunityId===id).map(entry=>({...entry.event,pending:true}))].sort((a,b)=>b.at-a.at),offline,error};},
  discardPending(id){persist({...state,pending:state.pending.filter(entry=>entry.command.opportunityId!==id)});},
  active,companyId:initial.companyId,uid:initial.uid
 };
}
