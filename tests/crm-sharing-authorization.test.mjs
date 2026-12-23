import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {fakeCrmDb,fixtureCrmSeed} from './fixtures/crm-db.mjs';
import {prepareSharedDocument} from '../Netlify/Funtions/lib/document-share.mjs';
import {persistentDocumentV979} from '../Netlify/Funtions/lib/persistent-document.mjs';
import {readCrm,syncCrmDocument,crmCollection} from '../Netlify/Funtions/lib/crm.mjs';
const now=Date.now(),owner={uid:'owner',emailVerified:true},reader={uid:'reader',emailVerified:true};
const orderPath='empresas/tenant/dados/sm2_orcamentos_guardados/registros/sale';
const stockPath='empresas/tenant/dados/sm2_estoque1/registros/piece';
function fixture(){
 const s=fakeCrmDb(fixtureCrmSeed());s.records.get('empresas/tenant').nome='Empresa de teste';
 s.records.set('empresas/tenant/dados/sm2_empresas_perfis_dev/registros/tenant',{nome:'Empresa gravada'});
 s.records.set(orderPath,{status:'pendente',cliente:'Cliente gravado',desconto:0,dataEntrega:'2026-12-30',itens:[{madeira:'Garapeira',tipoMedida:'m3',quantidade:1,espessura:5,largura:12,comprimento:6,volume:.036,valor:90,endireitamento:true,precoEndireitamento:10,aplainamento:true,precoAplainamento:10}],creditIntentV978:{amountCents:2700}});
 s.records.set(stockPath,{madeira:'Garapeira',quantidade:2,volume:.04,espessura:5,largura:10,comprimento:4});
 return s;
}
const request={tipo:'orcamento-salvo',source:{orderId:'sale',revision:0},nome:'EMPRESA FORJADA',cliente:'CLIENTE FORJADO',itens:[{produto:'ITEM FORJADO',volume:'999 m³',valor:'R$ 0,01'}],totais:[{rotulo:'Total',valor:'R$ 0,01'}]};
test('sharing reconstructs company, customer, measurements, services, totals and exchange credit from stored order',async()=>{
 const s=fixture(),{document}=await prepareSharedDocument(s.db,owner,request);
 assert.equal(document.nome,'Empresa gravada');assert.equal(document.cliente,'Cliente gravado');assert.match(document.itens[0].medidas,/5 × 12 cm/);assert.match(document.itens[0].servicos,/Aplainamento/);
 assert.match(document.totais.find(r=>r.rotulo==='Total').valor,/108,00/);assert.match(document.totais.at(-2).valor,/27,00/);assert.match(document.totais.at(-1).valor,/81,00/);
 assert.doesNotMatch(JSON.stringify(document),/FORJAD|999 m³|0,01/);assert.equal(s.writes.length,0);
});
test('read-only permission and consultation-only plan cannot publish even otherwise valid sources',async()=>{
 const s=fixture();s.records.set('membros/reader',{empresaId:'tenant',ativo:true,papel:'employee',permissionsVersion:2,permissoes:{orders:{read:true,write:false}}});
 await assert.rejects(prepareSharedDocument(s.db,reader,request),{status:403});
 const day=86400000,end=Date.now()-6*day;s.records.set('empresas/tenant/acesso/plano',{enabled:true,endsAt:end,graceEndsAt:end+5*day,consultEndsAt:end+35*day});
 await assert.rejects(prepareSharedDocument(s.db,owner,request),{status:403});assert.equal(s.writes.length,0);
});
test('missing, deleted, cross-company or path-injection sources cannot publish; no raw snapshot fallback',async()=>{
 const s=fixture();for(const source of [undefined,{orderId:'missing'},{orderId:'../foreign'},{orderId:'sale',companyId:'other'}])await assert.rejects(prepareSharedDocument(s.db,owner,{...request,source}),{status:409});
 s.records.get(orderPath).empresaId='other';await assert.rejects(prepareSharedDocument(s.db,owner,request),{status:409});s.records.get(orderPath).empresaId='tenant';s.records.get(orderPath).excluido=true;await assert.rejects(prepareSharedDocument(s.db,owner,request),{status:409});
 await assert.rejects(prepareSharedDocument(s.db,{uid:'foreign',emailVerified:true},request),{status:409});assert.equal(s.writes.length,0);
});
test('unsynchronized or stale saved order revision cannot silently publish a different version',async()=>{
 const s=fixture();s.records.get(orderPath).atualizadoEm=12;
 await assert.rejects(prepareSharedDocument(s.db,owner,request),{status:409});
 assert.equal((await prepareSharedDocument(s.db,owner,{...request,source:{orderId:'sale',revision:12}})).document.cliente,'Cliente gravado');assert.equal(s.writes.length,0);
});
test('summary is built from existing company rows; unknown destinations, duplicates and transfers without a real inbound movement rejected',async()=>{
 const s=fixture(),input={tipo:'resumo',destino:'estoque1',source:{ids:['piece']},nome:'forged',itens:[{produto:'forged',volume:'999'}]};
 const {document}=await prepareSharedDocument(s.db,owner,input);assert.equal(document.itens[0].quantidade,'2 pç');assert.equal(document.itens[0].valor,'');assert.doesNotMatch(JSON.stringify(document),/forged|999/);
 for(const patch of [{destino:'arbitrary'},{source:{ids:['piece','piece']}},{source:{ids:['missing']}},{source:{ids:['../piece']}}])await assert.rejects(prepareSharedDocument(s.db,owner,{...input,...patch}));
 const transfer={...input,destino:'transferencia',source:{ids:['move']}};s.records.set('empresas/tenant/dados/sm2_movimentos/registros/move',{...s.records.get(stockPath),transferencia:true,tipo:'saida'});await assert.rejects(prepareSharedDocument(s.db,owner,transfer),{status:409});
});
test('writer with correct area can publish but cannot use another area',async()=>{
 const s=fixture();s.records.set('membros/writer',{empresaId:'tenant',ativo:true,papel:'employee',permissionsVersion:2,permissoes:{orders:{read:true,write:true}}});
 assert.equal((await prepareSharedDocument(s.db,{uid:'writer'},request)).empresaId,'tenant');
 await assert.rejects(prepareSharedDocument(s.db,{uid:'writer'},{tipo:'resumo',destino:'estoque1',source:{ids:['piece']}}),{status:403});
 s.records.get('membros/writer').permissoes={budgets:{read:true,write:true}};
 await assert.rejects(prepareSharedDocument(s.db,{uid:'writer'},{...request,tipo:'orcamento'}),{status:403});
});
test('saved unit, m2 packets, linear services, bulk, closed volume and lastro use established server calculations',async()=>{
 const s=fixture(),items=[
  {tipoMedida:'unidade',quantidade:2,volume:2,valor:100,produto:'Porta',bitolaUnidadeV910:'80x210'},
  {tipoMedida:'m2',quantidade:6,volume:3,valor:100,purchasePacketsV755:2,purchasePiecesPerPacketV755:3,largura:10,comprimento:5},
  {tipoMedida:'linear',quantidade:2,volume:10,valor:120,largura:10,comprimento:5,encaixe:true,encaixePercentual:10,friso:true,frisoPercentual:10},
  {tipoMedida:'granel',quantidade:0,volume:2,valor:100},
  {tipoMedida:'m3',quantidade:0,volume:2,valor:100,vendaFechadaM3:true},
  {tipoMedida:'m3',quantidade:0,volume:2,valor:100,lastroM3V825:true,lastrosV826:2}
 ];
 s.records.set(orderPath,{status:'pendente',cliente:'Teste',itens:items});const before=JSON.stringify([...s.records]);
 const {document}=await prepareSharedDocument(s.db,owner,request);
 assert.equal(document.itens.length,6);assert.equal(document.itens[0].volume,'2 un.');assert.equal(document.itens[1].pacotes,'2 pk');assert.match(document.itens[2].servicos,/Encaixe/);assert.match(document.itens[2].valorComServicos,/120,00/);assert.equal(document.itens[3].quantidade,'');assert.equal(document.itens[5].quantidade,'2 Lstr');assert.match(document.totais.find(r=>r.rotulo==='Total').valor,/620,00/);
 assert.equal(JSON.stringify([...s.records]),before);assert.equal(s.writes.length,0);
});
test('persistent reuse and disable also reject read-only users and never write on rejection',async()=>{
 const s=fixture();s.records.set('membros/reader',{empresaId:'tenant',ativo:true,papel:'employee',permissionsVersion:2,permissoes:{stock:{read:true},calculator:{read:true}}});
 for(const action of ['reuse','update','disable'])await assert.rejects(persistentDocumentV979(s.db,reader,{action,revision:1,companyId:'tenant',sourceKey:'transferencia:test',document:{tipo:'resumo',destino:'transferencia'}}),{status:403});assert.equal(s.writes.length,0);
});
test('CRM source sync requires CRM write, orders read and writable plan without side effects on rejection',async()=>{
 const s=fixture(),op=randomUUID();s.records.set(crmCollection('tenant')+'/'+op,{id:op,companyId:'tenant',stage:'preparacao',status:'aberta',revision:1,updatedAt:now,document:{id:'sale'}});
 for(const identity of [reader,{uid:'foreign'}]){const before=JSON.stringify([...s.records]);await assert.rejects(syncCrmDocument(s.db,identity,{companyId:'tenant',opportunityId:op}),{status:403});assert.equal(JSON.stringify([...s.records]),before);}
 s.records.get('membros/reader').permissoes={crm:{read:true,write:true}};await assert.rejects(syncCrmDocument(s.db,reader,{companyId:'tenant',opportunityId:op}),{status:403});
 const day=86400000,end=Date.now()-6*day;s.records.set('empresas/tenant/acesso/plano',{enabled:true,endsAt:end,graceEndsAt:end+5*day,consultEndsAt:end+35*day});await assert.rejects(syncCrmDocument(s.db,owner,{companyId:'tenant',opportunityId:op}),{status:403});assert.equal(s.writes.length,0);
});
test('CRM list/history strip stored order projections and proposal references without orders.read',async()=>{
 const s=fixture(),op=randomUUID(),path=crmCollection('tenant')+'/'+op;
 s.records.set(path,{id:op,companyId:'tenant',stage:'preparacao',document:{id:'sale',phone:'SECRET'},quoteSource:{id:'sale'},proposalArchiveV953:{id:'ARCHIVE'},documentSignature:'SECRET'});
 s.records.set(path+'/historico/event',{companyId:'tenant',documentId:'sale',previousDocumentId:'sale',quoteSourceId:'sale',proposalArchiveV953:{id:'ARCHIVE'},changes:[{field:'document.phone',after:'SECRET'},{field:'nextAction',after:'Retornar'}]});
 for(const action of ['list','history']){const result=await readCrm(s.db,reader,{companyId:'tenant',opportunityId:op,action});assert.doesNotMatch(JSON.stringify(result),/SECRET|ARCHIVE|quoteSource|documentId|documentSignature/);}
 assert.equal(s.writes.length,0);assert.equal((await readCrm(s.db,owner,{companyId:'tenant',action:'list'})).rows[0].document.id,'sale');
});
