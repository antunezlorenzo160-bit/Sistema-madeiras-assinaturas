import {closedVolumeDisplayV986} from '../public/closed-volume-display.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import {randomUUID} from 'node:crypto';import {readFileSync} from 'node:fs';import vm from 'node:vm';
import {mutateCrm,readCrm,syncCrmDocument,crmCollection} from '../Netlify/Funtions/lib/crm.mjs';
import {fakeCrmDb,fixtureCrmSeed} from './fixtures/crm-db.mjs';
const now=Date.UTC(2026,11,8,12),owner={uid:'owner',emailVerified:true};
const order=(total=150)=>({cliente:'Cliente teste',telefone:'49999991234',status:'pendente',itens:[{madeira:'Garapeira',tipoMedida:'m3',quantidade:12,espessura:5,largura:20,comprimento:3,volume:.36,valor:total,privateCost:999,signatureImage:'private-image'}],desconto:0});
async function setup(){const s=fakeCrmDb(fixtureCrmSeed());s.op=randomUUID();s.path=crmCollection('tenant')+'/'+s.op;s.orderPath=id=>'empresas/tenant/dados/sm2_orcamentos_guardados/registros/'+id;s.send=async(type,extra={})=>mutateCrm(s.db,owner,{companyId:'tenant',command:{id:randomUUID(),opportunityId:s.op,expectedRevision:s.records.get(s.path)?.revision||0,type,...extra}},{now});s.copy=id=>readCrm(s.db,owner,{companyId:'tenant',action:'proposal',opportunityId:s.op,archiveId:id},{now});await s.send('create',{fields:{name:'Cliente teste',phone:'49999991234',interest:'Garapeira',estimatedCents:0,assigneeUid:'owner',nextAction:'Responder',nextDate:'2026-12-09'}});return s;}
test('lost proposal preserves exact pieces and value independently of physical deletion of its original',async()=>{
 const s=await setup(),original=order();s.records.set(s.orderPath('a'),original);const linked=await s.send('link',{documentId:'a'}),pointer=linked.row.proposalArchiveV953;assert(pointer);assert(!JSON.stringify(linked.row.document).includes('items'));assert.equal(s.records.get(s.path).document.proposalV953,undefined);assert.deepEqual(s.records.get(s.orderPath('a')),original);
 const lost=await s.send('lost',{reason:'preco'});assert.equal(lost.row.status,'perdida');s.records.delete(s.orderPath('a'));const result=await s.copy(pointer.id);assert.equal(result.proposal.snapshot.totalCents,15000);assert.equal(result.proposal.snapshot.items[0].quantidade,12);assert.equal(result.proposal.snapshot.items[0].largura,20);assert(!JSON.stringify(result).includes('privateCost'));assert(!JSON.stringify(result).includes('private-image'));
 const history=await readCrm(s.db,owner,{companyId:'tenant',action:'history',opportunityId:s.op},{now});assert(history.rows.some(e=>e.type==='lost'&&e.proposalArchiveV953.id===pointer.id));assert(!JSON.stringify(history).includes('items'));
});
test('unlink retains the last amount; linking another replaces the card but both historical copies remain immutable',async()=>{
 const s=await setup();s.records.set(s.orderPath('a'),order(150));const a=await s.send('link',{documentId:'a'}),unlinked=await s.send('unlink');assert.equal(unlinked.row.estimatedCents,15000);assert.equal(unlinked.row.document,null);
 s.records.set(s.orderPath('b'),order(500));const b=await s.send('link',{documentId:'b'});assert.equal(b.row.estimatedCents,50000);assert.notEqual(a.row.proposalArchiveV953.id,b.row.proposalArchiveV953.id);
 s.records.delete(s.orderPath('a'));s.records.delete(s.orderPath('b'));assert.equal((await s.copy(a.row.proposalArchiveV953.id)).proposal.snapshot.totalCents,15000);assert.equal((await s.copy(b.row.proposalArchiveV953.id)).proposal.snapshot.totalCents,50000);
 const events=(await readCrm(s.db,owner,{companyId:'tenant',action:'history',opportunityId:s.op},{now})).rows;assert(events.some(e=>e.type==='unlink'&&e.proposalArchiveV953.id===a.row.proposalArchiveV953.id));
});
test('piece changes with the same total capture a new version once; old copies never follow source edits',async()=>{
 const s=await setup();s.records.set(s.orderPath('a'),order());const first=await s.send('link',{documentId:'a'});const old=first.row.proposalArchiveV953.id;s.records.get(s.orderPath('a')).itens[0].quantidade=15;
 const fresh=await syncCrmDocument(s.db,owner,{companyId:'tenant',opportunityId:s.op},{now:now+100}),newId=fresh.row.proposalArchiveV953.id;assert.notEqual(newId,old);assert.equal((await s.copy(old)).proposal.snapshot.items[0].quantidade,12);assert.equal((await s.copy(newId)).proposal.snapshot.items[0].quantidade,15);
 const writes=s.writes.length;await syncCrmDocument(s.db,owner,{companyId:'tenant',opportunityId:s.op},{now:now+200});assert.equal(s.writes.length,writes);assert(s.records.get(s.path).lastActivity.type==='document-sync');
});
test('copies require current CRM and order read permissions and cannot cross companies or opportunities',async()=>{
 const s=await setup();s.records.set(s.orderPath('a'),order());const linked=await s.send('link',{documentId:'a'}),id=linked.row.proposalArchiveV953.id,input={companyId:'tenant',action:'proposal',opportunityId:s.op,archiveId:id};
 s.records.get('membros/seller').permissoes.orders.read=false;await assert.rejects(readCrm(s.db,{uid:'seller'},input,{now}),/permissão/);await assert.rejects(readCrm(s.db,{uid:'foreign'},input,{now}));await assert.rejects(readCrm(s.db,owner,{...input,opportunityId:randomUUID()},{now}));await assert.rejects(readCrm(s.db,owner,{...input,archiveId:'../other'},{now}));
 s.records.get(s.path+'/propostas/'+id).companyId='other';await assert.rejects(s.copy(id));
});
test('legacy value cleared by the previous release is recovered from its exact unlink audit without a write on read',async()=>{
 const s=await setup();s.records.set(s.orderPath('a'),order(1547.4));const linked=await s.send('link',{documentId:'a'}),unlinked=await s.send('unlink');s.records.set(s.path,{...unlinked.row,estimatedCents:0});const writes=s.writes.length;
 const list=await readCrm(s.db,owner,{companyId:'tenant',action:'list'},{now});assert.equal(list.rows.find(r=>r.id===s.op).estimatedCents,154740);assert.equal(s.writes.length,writes);assert.equal(s.records.get(s.path).estimatedCents,0);
 const next=await s.send('start',{nextAction:'Preparar orçamento',nextDate:'2026-12-09'});assert.equal(next.row.estimatedCents,154740);assert.equal(linked.row.estimatedCents,154740);
});
test('a failed archive transaction creates neither a partial copy nor a document binding',async()=>{
 const s=await setup();s.records.set(s.orderPath('a'),order());const original=JSON.stringify([...s.records]);s.db.failWrite=true;await assert.rejects(s.send('link',{documentId:'a'}));assert.equal(JSON.stringify([...s.records]),original);
});
test('preserved proposal viewer renders text and measurements without reopening the source document',async()=>{
 const source=readFileSync(new URL('../ui/crm.js',import.meta.url),'utf8'),a=source.indexOf(' async function preservedProposalV953('),b=source.indexOf(' async function history(id){',a),texts=[],archive={capturedAt:now,snapshot:{customer:'Cliente teste',totalCents:15000,items:order().itens}};
 const ctx={closedVolumeDisplayV986,Date,Number,modal:()=>({dialog:{open:true},message:{}}),cancel(){},ensure:()=>({proposal:async()=>archive}),money:n=>'R$ '+(n/100).toFixed(2),add:(parent,tag,text)=>{if(text!=null)texts.push(text);return {};}};vm.createContext(ctx);vm.runInContext(source.slice(a,b)+'\nthis.run=preservedProposalV953;',ctx);await ctx.run('op',{id:'copy'});assert(texts.includes('Valor total da proposta: R$ 150.00'));assert(texts.includes('Quantidade: 12 pç'));assert(texts.some(t=>t.includes('Largura: 20 cm')));assert(!texts.some(t=>t.includes('privateCost')));
});

test('closed-volume preserved proposals display cubic quantity once, keep physical pieces untouched and never rewrite the archive',async()=>{
 const source=readFileSync(new URL('../ui/crm.js',import.meta.url),'utf8'),a=source.indexOf(' async function preservedProposalV953('),b=source.indexOf(' async function history(id){',a);
 for(const sample of [{volume:5,volumeFechado:5,expected:'5 m³'},{volume:0,volumeFechado:5,expected:'5 m³'},{volume:0,volumeFechado:0,expected:'Volume a conferir'}]){
  const texts=[],item={madeira:'Garapeira',produto:'Prancha',tipoMedida:'m3',vendaFechadaM3:true,quantidade:1,espessura:4,largura:0,comprimento:5,volume:sample.volume,volumeFechado:sample.volumeFechado,valor:12500},archive={capturedAt:now,snapshot:{customer:'Lorenzo',totalCents:1250000,items:[item]}},before=JSON.stringify(archive);let reads=0;
  const ctx={closedVolumeDisplayV986,Date,Number,modal:()=>({dialog:{open:true},message:{}}),cancel(){},ensure:()=>({proposal:async()=>{reads++;return archive;}}),money:n=>'R$ '+(n/100).toFixed(2),add:(parent,tag,text)=>{if(text!=null)texts.push(text);return {};}};
  vm.createContext(ctx);vm.runInContext(source.slice(a,b)+'\nthis.run=preservedProposalV953;',ctx);await ctx.run('op',{id:'copy'});
  assert(texts.includes('Quantidade: '+sample.expected));assert(!texts.some(text=>text.includes('1 pç')));assert(!texts.some(text=>text.startsWith('Medida total registrada:')));assert(texts.includes('Volume fechado'));assert(texts.includes('Espessura: 4 cm · Comprimento: 5 m'));assert(texts.includes('Valor registrado da linha: R$ 12500.00'));assert.equal(reads,1);assert.equal(JSON.stringify(archive),before);assert.equal(item.quantidade,1);
 }
});
