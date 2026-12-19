import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mutateCrm,readCrm,syncCrmDocument,crmCollection} from '../Netlify/Funtions/lib/crm.mjs';
import {crmProcessChangesV940,crmProcessHistoryV940} from '../public/crm.mjs';
import {fakeCrmDb,fixtureCrmSeed} from './fixtures/crm-db.mjs';
const owner={uid:'owner',email:'owner@test',emailVerified:true},now=Date.UTC(2026,11,7,15);
async function setup(){
 const s=fakeCrmDb(fixtureCrmSeed()),id=randomUUID();
 const fields={clientId:'client1',name:'Cliente já cadastrado',phone:'49999991234',interest:'Madeira',estimatedCents:10000,assigneeUid:'owner',nextAction:'Retornar ao cliente',nextDate:'2026-12-08',notes:''};
 const cmd=(type,revision,extra={})=>({id:randomUUID(),opportunityId:id,type,expectedRevision:revision,...extra});
 const send=c=>mutateCrm(s.db,owner,{companyId:'tenant',command:c},{now});
 await send(cmd('create',0,{fields}));
 return {...s,id,fields,cmd,send,history:()=>readCrm(s.db,owner,{companyId:'tenant',action:'history',opportunityId:id})};
}
test('saving unchanged data advances the offline command revision without adding process history, and retries stay idempotent',async()=>{
 const s=await setup(),initial=(await s.history()).rows[0],command=s.cmd('edit',1,{fields:s.fields});
 const before=s.records.get(crmCollection('tenant')+'/'+s.id),result=await s.send(command);
 assert.equal(result.row.revision,2);assert.deepEqual(result.row.lastActivity,before.lastActivity);assert.equal((await s.history()).rows.length,1);
 assert(s.records.has(crmCollection('tenant')+'/'+s.id+'/operacoes/'+command.id));
 const count=s.writes.length;assert.equal((await s.send(command)).duplicate,true);assert.equal(s.writes.length,count);
 await assert.rejects(s.send({...command,fields:{...s.fields,notes:'Outra operação'}}),/já utilizado/);
 const changed=await s.send(s.cmd('edit',2,{fields:{...s.fields,notes:'Cliente pediu entrega amanhã'}}));
 assert.equal(changed.row.revision,3);const events=(await s.history()).rows;assert.equal(events.length,2);
 const edit=events.find(e=>e.type==='edit');assert.deepEqual(edit.changes,[{field:'notes',label:'Observações',before:'',after:'Cliente pediu entrega amanhã'}]);assert(!edit.changes.some(c=>c.field==='stage'));assert(initial.type==='create');
});
test('a repeated movement without changed stage or next action does not add another history entry',async()=>{
 const s=await setup();await s.send(s.cmd('move',1,{stage:'preparacao',nextAction:'Preparar peças',nextDate:'2026-12-09'}));
 const real=(await s.history()).rows.find(e=>e.type==='move');assert(real.changes.some(c=>c.field==='stage'&&c.before==='novo'&&c.after==='preparacao'));
 await s.send(s.cmd('move',2,{stage:'preparacao',nextAction:'Preparar peças',nextDate:'2026-12-09'}));assert.equal((await s.history()).rows.length,2);
});
test('source sync and history reads without business changes add no history; first signature reconciliation is silent',async()=>{
 const s=await setup(),path='empresas/tenant/dados/sm2_orcamentos_guardados/registros/quote';
 const quote={cliente:'Cliente já cadastrado',telefone:'49999991234',status:'pendente',itens:[{tipoMedida:'unidade',quantidade:1,valor:100}],desconto:0,atualizadoEm:now};
 s.records.set(path,quote);await s.send(s.cmd('link',1,{documentId:'quote'}));
 const ref=crmCollection('tenant')+'/'+s.id,old=s.records.get(ref);s.records.set(ref,{...old,documentSignature:null});
 await syncCrmDocument(s.db,owner,{companyId:'tenant',opportunityId:s.id},{now:now+100});assert.equal((await s.history()).rows.length,2);
 assert.equal(s.records.get(ref).revision,old.revision);assert.deepEqual(s.records.get(ref).lastActivity,old.lastActivity);
 const count=s.writes.length;
 for(let i=0;i<3;i++){await s.history();await syncCrmDocument(s.db,owner,{companyId:'tenant',opportunityId:s.id},{now:now+200+i});}
 assert.equal(s.writes.length,count);
 s.records.set(path,{...quote,status:'confirmado',confirmadoEm:now+300});
 await syncCrmDocument(s.db,owner,{companyId:'tenant',opportunityId:s.id},{now:now+300});
 const events=(await s.history()).rows;assert.equal(events.length,3);const sync=events.find(e=>e.type==='document-sync');
 assert(sync.changes.some(c=>c.field==='stage'&&c.after==='confirmado'));assert(sync.changes.some(c=>c.field==='document.confirmedAt'));assert.deepEqual(s.records.get(path),{...quote,status:'confirmado',confirmadoEm:now+300});
});
test('process comparison ignores technical fields, shows only changed facts and preserves legacy audit entries',()=>{
 const before={stage:'novo',nextAction:'Responder',assigneeUid:'one',assigneeName:'Ana',document:{id:'doc',updatedAt:100},revision:1,updatedAt:100};
 const same={...before,revision:2,updatedAt:200,document:{...before.document,updatedAt:200}};assert.deepEqual(crmProcessChangesV940(before,same),[]);
 assert.deepEqual(crmProcessChangesV940(before,{...same,assigneeUid:'two',assigneeName:'Bruno'}),[{field:'assigneeUid',label:'Responsável',before:'Ana',after:'Bruno'}]);
 const events=[{id:'create',type:'create',changes:[]},{id:'noop',type:'edit',changes:[]},{id:'real',type:'edit',changes:[{field:'notes'}]},{id:'legacy',type:'edit'}];
 assert.deepEqual(crmProcessHistoryV940(events).map(e=>e.id),['create','real','legacy']);
});
test('history UI shows only changed fields, omits repeated stage/responsible and hides explicit no-op events',async()=>{
 const {readFileSync}=await import('node:fs'),{default:vm}=await import('node:vm');
 const source=readFileSync(new URL('../ui/crm.js',import.meta.url),'utf8'),start=source.indexOf(' async function history(id){'),end=source.indexOf(' async function conflict(id){',start),texts=[];
 const {CRM_ACTIVITY_LABELS,CRM_STAGES,CRM_LOSSES}=await import('../public/crm.mjs');
 const context={Date,String,Array,CRM_ACTIVITY_LABELS,CRM_STAGES,CRM_LOSSES,crmProcessHistoryV940,money:n=>'R$ '+(n/100).toFixed(2),modal:()=>({dialog:{open:true},message:{}}),cancel(){},add:(parent,tag,text)=>{if(text!=null)texts.push(text);return {};},core:{canReadOrders:()=>false},ensure:()=>({history:async()=>({rows:[
  {type:'edit',at:now,actorName:'Vendedor',from:'novo',to:'novo',assigneeName:'Responsável igual',changes:[{field:'notes',label:'Observações',before:'Antes',after:'Depois'}]},
  {type:'move',at:now,actorName:'Vendedor',from:'novo',to:'novo',changes:[]}
 ]})})};
 vm.createContext(context);vm.runInContext(source.slice(start,end)+'\nthis.run=history;',context);await context.run('id');
 assert(texts.includes('Observações: Antes → Depois'));assert(!texts.some(t=>t.includes('Novo atendimento → Novo atendimento')));assert(!texts.some(t=>t.includes('Responsável igual')));assert(!texts.includes('Etapa alterada'));
});
test('offline no-op followed by a real edit flushes in order even when the first acknowledgement is lost',async()=>{
 const s=await setup(),{createCrmStore}=await import('../public/crm-store.mjs'),cache=new Map();let drop=false;
 const store=createCrmStore({storage:{getItem:k=>cache.get(k)||null,setItem:(k,v)=>cache.set(k,v)},identity:()=>({companyId:'tenant',uid:'owner',name:'Responsável',read:true,write:true}),request:async input=>{
  if(input.action==='mutate'){const result=await mutateCrm(s.db,owner,input,{now});if(drop){drop=false;throw Error('Resposta perdida');}return result;}
  if(input.action==='sync')return syncCrmDocument(s.db,owner,input,{now});
  return readCrm(s.db,owner,input,{now});
 }});
 await store.refresh();store.enqueue('edit',s.id,{fields:s.fields});store.enqueue('edit',s.id,{fields:{...s.fields,notes:'Alteração real depois de salvar igual'}});
 drop=true;await store.flush();assert.equal(store.snapshot().pending.length,2);await store.flush();
 assert.equal(store.snapshot().pending.length,0);assert.equal(store.snapshot().rows[0].revision,3);assert.equal(store.snapshot().rows[0].notes,'Alteração real depois de salvar igual');assert.equal((await s.history()).rows.length,2);
});

test('history treats the original document zero timestamp as absent while preserving zero currency changes',async()=>{
 const {readFileSync}=await import('node:fs'),{default:vm}=await import('node:vm');
 const {crmDocumentProjection,CRM_ACTIVITY_LABELS,CRM_STAGES,CRM_LOSSES}=await import('../public/crm.mjs');
 const base={status:'confirmado',itens:[{valor:100}]},previous=crmDocumentProjection('quote',base),delivered=crmDocumentProjection('quote',{...base,status:'entregue',entregueEm:now});
 assert.equal(previous.deliveredAt,0);
 const changes=crmProcessChangesV940({document:previous,estimatedCents:100},{document:delivered,estimatedCents:0});
 changes.push({field:'document.confirmedAt',label:'Confirmação do pedido',before:'0',after:now});
 const rows=[{id:'real-delivery',type:'document-sync',at:now,actorName:'Sistema',changes}],original=JSON.stringify(rows),texts=[];
 const source=readFileSync(new URL('../ui/crm.js',import.meta.url),'utf8'),start=source.indexOf(' async function history(id){'),end=source.indexOf(' async function conflict(id){',start);
 const ctx={Date,String,Number,Array,CRM_ACTIVITY_LABELS,CRM_STAGES,CRM_LOSSES,crmProcessHistoryV940,money:n=>'R$ '+n,modal:()=>({dialog:{open:true},message:{}}),cancel(){},add:(parent,tag,text)=>{if(text!=null)texts.push(text);return {};},core:{canReadOrders:()=>false},ensure:()=>({history:async()=>({rows})})};
 vm.createContext(ctx);vm.runInContext(source.slice(start,end)+'\nthis.run=history;',ctx);await ctx.run('id');
 const delivery=texts.find(t=>t.startsWith('Entrega registrada:'));assert(delivery);assert(!delivery.includes('Não informado'));assert(!delivery.includes('→'));assert(!delivery.includes('1970'));
 const confirmation=texts.find(t=>t.startsWith('Confirmação do pedido:'));assert(confirmation&&!confirmation.includes('→'));
 assert(texts.includes('Valor estimado: R$ 100 → R$ 0'));assert.equal(JSON.stringify(rows),original);
});
