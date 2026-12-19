import {crmToday,crmDate} from './crm.mjs';
// Read-only projection. Reminders are the existing action/date, never copied records.
export function crmAgenda(rows,{companyId,uid,all=false,today=crmToday()}={}){
 const groups={overdue:[],today:[],upcoming:[]};
 if(!companyId||!uid||!crmDate(today))return groups;
 const unique=new Map();
 for(const row of rows||[]){
  if(row.companyId!==companyId||row.status!=='aberta'||row.stage==='entregue'||row.excluido||!row.nextAction?.trim()||!crmDate(row.nextDate)||(!all&&row.assigneeUid!==uid))continue;
  const previous=unique.get(row.id);
  if(!previous||Number(row.revision||0)>Number(previous.revision||0))unique.set(row.id,row);
 }
 for(const row of unique.values())groups[row.nextDate<today?'overdue':row.nextDate===today?'today':'upcoming'].push(row);
 for(const list of Object.values(groups))list.sort((a,b)=>a.nextDate.localeCompare(b.nextDate)||String(a.contact?.name||'').localeCompare(String(b.contact?.name||''),'pt-BR')||String(a.id).localeCompare(String(b.id)));
 return groups;
}
