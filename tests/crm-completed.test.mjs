import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {crmCompletedV963,crmReduce} from '../public/crm.mjs';
import {mutateCrm,readCrm,crmCollection,syncCrmDocument} from '../Netlify/Funtions/lib/crm.mjs';
import {fakeCrmDb,fixtureCrmSeed} from './fixtures/crm-db.mjs';
const now=Date.UTC(2026,11,11,12),owner={uid:'owner',emailVerified:true};
async function fixture(delivered=true){
 const s=fakeCrmDb(fixtureCrmSeed()),id=randomUUID(),path=crmCollection('tenant')+'/'+id,orderPath='empresas/tenant/dados/sm2_orcamentos_guardados/registros/a';
 const command=(type,extra={})=>({id:randomUUID(),opportunityId:id,expectedRevision:s.records.get(path)?.revision||0,type,...extra});
 const send=cmd=>mutateCrm(s.db,owner,{companyId:'tenant',command:cmd},{now});
 await send(command('create',{fields:{name:'Cliente teste',phone:'49999991234',interest:'Madeira',estimatedCents:0,assigneeUid:'owner',nextAction:'Responder',nextDate:'2026-12-12'}}));
 const order={cliente:'Cliente teste',telefone:'49999991234',status:delivered?'entregue':'pendente',entregueEm:delivered?now:0,itens:[{madeira:'Garapeira',tipoMedida:'m3',quantidade:3,volume:.3,valor:150}],desconto:0};
 s.records.set(orderPath,order);
 const link=command('link',{documentId:'a'});await send(link);
 return {...s,id,path,orderPath,command,send,link};
}
test('completed opportunities reject every CRM mutation, retaining document, archive, history and idempotent retries',async()=>{
 const s=await fixture(),current=s.records.get(s.path);assert(crmCompletedV963(current));
 const before=JSON.stringify([...s.records]);
 for(const type of ['edit','unlink','lost','move','sent','start','reopen','link']){
  await assert.rejects(s.send(s.command(type,{reason:'desistencia',documentId:'a'})),/finalizado/);
  assert.equal(JSON.stringify([...s.records]),before);
 }
 assert.equal((await s.send(s.link)).duplicate,true);
 const history=await readCrm(s.db,owner,{companyId:'tenant',action:'history',opportunityId:s.id},{now});assert(history.rows.length>=2);
 const archive=current.proposalArchiveV953;
 const copy=await readCrm(s.db,owner,{companyId:'tenant',action:'proposal',opportunityId:s.id,archiveId:archive.id},{now});assert.equal(copy.proposal.snapshot.totalCents,15000);
});
test('stale open card cannot unlink or edit a document delivered since its last sync; regular document sync remains valid',async()=>{
 const s=await fixture(false);s.records.set(s.orderPath,{...s.records.get(s.orderPath),status:'entregue',entregueEm:now});
 const before=JSON.stringify([...s.records]);
 await assert.rejects(s.send(s.command('unlink')),/finalizado/);assert.equal(JSON.stringify([...s.records]),before);
 const result=await syncCrmDocument(s.db,owner,{companyId:'tenant',opportunityId:s.id},{now});assert(crmCompletedV963(result.row));assert.equal(result.row.status,'concluida');
});
test('local reducer rejects all completed forms before creating an offline alteration',()=>{
 for(const extra of [{status:'concluida'},{stage:'entregue'},{document:{status:'entregue'}}]){
  const current={companyId:'tenant',status:'aberta',stage:'enviado',...extra},before=JSON.stringify(current);
  assert.throws(()=>crmReduce(current,{type:'unlink'},{companyId:'tenant',actor:owner}),/finalizado/);assert.equal(JSON.stringify(current),before);
 }
});
test('real card action renderer keeps only history and document on a completed card, while active cards retain editing',()=>{
 const source=readFileSync(new URL('../ui/crm.js',import.meta.url),'utf8'),a=source.indexOf("    const actions=add(card,'div',null,'crm-actions');"),b=source.indexOf('  board.scrollTop=cardScrollV957.list',a);
 assert(a>=0&&b>a);const block=source.slice(a,b);
 const render=row=>{
  const labels=[],c={rows:[row],card:{},hasConflict:false,writable:true,crmCompletedV963,core:{canReadOrders:()=>true},add:()=>({}),button:(parent,label)=>{labels.push(label);return {};},history(){},editor(){},field:()=>({add(){}}),CRM_STAGES:{novo:'Novo',enviado:'Enviado'},Option:class{},movement(){}};
  vm.runInNewContext('for(const row of rows){'+block,c);return labels;
 };
 assert.deepEqual(render({status:'concluida',stage:'entregue',document:{status:'entregue'}}),['Histórico','Ver documento']);
 const active=render({status:'aberta',stage:'enviado'});assert(active.includes('Editar'));assert(active.includes('Vincular documento'));assert(active.includes('Marcar perdida'));
});
