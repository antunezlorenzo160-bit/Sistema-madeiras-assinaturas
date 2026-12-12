import test from 'node:test';
import assert from 'node:assert/strict';
import {crmAgenda} from '../public/crm-agenda.mjs';
import {crmToday,crmReduce} from '../public/crm.mjs';

const options={companyId:'company',uid:'alice',today:'2026-12-10'};
const row=(id,extra={})=>({id,companyId:'company',assigneeUid:'alice',contact:{name:id},status:'aberta',stage:'enviado',nextAction:'Retornar sobre a proposta',nextDate:'2026-12-10',revision:1,...extra});

test('agenda isolates companies, assignees and open actions, with deterministic dates',()=>{
 const rows=[row('late',{nextDate:'2026-12-09'}),row('today'),row('future',{nextDate:'2026-12-11'}),row('other-user',{assigneeUid:'bob'}),row('other-company',{companyId:'elsewhere'}),row('done',{status:'concluida'}),row('lost',{status:'perdida'}),row('delivered',{stage:'entregue'}),row('empty',{nextAction:''}),row('invalid',{nextDate:'2026-02-30'})];
 const before=JSON.stringify(rows),groups=crmAgenda(rows,options);
 assert.deepEqual(Object.values(groups).map(list=>list.map(r=>r.id)),[['late'],['today'],['future']]);
 assert.equal(JSON.stringify(rows),before);
 const all=crmAgenda(rows,{...options,all:true});assert.deepEqual(all.today.map(r=>r.id),['other-user','today']);
 assert.equal(Object.values(crmAgenda(rows,{...options,uid:''})).flat().length,0);
});
test('editing the real CRM action replaces the reminder, with no duplicate history copy',()=>{
 const original=row('a',{nextDate:'2026-12-09'});
 const command={id:'11111111-1111-4111-8111-111111111111',opportunityId:'a',type:'move',stage:'preparacao',nextAction:'Confirmar retorno',nextDate:'2026-12-12'};
 // Projection reflects an updated CRM record rather than storing another agenda event.
 const edited=crmReduce(original,command,{companyId:'company',actor:{uid:'alice',name:'Alice'},now:Date.parse('2026-12-10T15:00:00Z')}).row;
 const groups=crmAgenda([original,edited],options);
 assert.equal(groups.overdue.length,0);assert.equal(groups.upcoming.length,1);assert.equal(groups.upcoming[0].nextAction,'Confirmar retorno');
 const lost=crmReduce(edited,{id:'loss',type:'lost',reason:'desistencia'},{companyId:'company',actor:{uid:'alice',name:'Alice'}}).row;
 assert.equal(crmAgenda([lost],options).upcoming.length,0);
});
test('calendar rolls over at Brasilia midnight without treating today as late',()=>{
 const now=Date.parse('2026-12-11T02:59:00Z');
 assert.equal(crmAgenda([row('a')],{companyId:'company',uid:'alice',today:crmToday(now)}).today.length,1);
 assert.equal(crmAgenda([row('a')],{companyId:'company',uid:'alice',today:'2026-12-11'}).overdue.length,1);
});

import vm from 'node:vm';
import {readFileSync} from 'node:fs';
test('real agenda UI opens a client, updates edited dates, and hides itself after access loss',()=>{
 const source=readFileSync(new URL('../ui/crm-agenda.js',import.meta.url),'utf8');
 class Element{
  constructor(tag){this.tagName=tag;this.children=[];this.dataset={};this.attrs={};this.listeners={};this.value='';this.style={setProperty(){}};this.classList={toggle(){}};}
  append(n){this.children.push(n);}
  add(n){this.append(n);if(!this.value)this.value=n.value;}
  setAttribute(k,v){this.attrs[k]=v;}
  replaceChildren(){this.children=[];}
  addEventListener(k,fn){this.listeners[k]=fn;}
  showModal(){this.open=true;}
  close(){this.open=false;this.listeners.close?.();}
  remove(){this.removed=true;}
  focus(){}
 }
 const header=new Element('header'),body=new Element('body'),menu=new Element('nav'),opened=[];
 let session={companyId:'company',uid:'alice',read:true},rows=[row('late',{nextDate:'2026-12-09',contact:{name:'Cliente teste'}})];
 const timers=[];
 const context={console,Date,crmAgenda:(items,opts)=>crmAgenda(items,{...opts,today:'2026-12-10'}),CRM_STAGES:{enviado:'Orçamento enviado'},Option:class{constructor(text,value){this.textContent=text;this.value=value;}},navigator:{onLine:false},window:{__smCrmCoreV913:{identity:()=>session},__smCRM:{getStore:()=>({snapshot:()=>({rows,pending:[]})}),openOpportunity:id=>opened.push(id)},addEventListener(){}},document:{hidden:false,body,getElementById:()=>menu,createElement:tag=>new Element(tag),querySelector:()=>header,addEventListener(){}},setTimeout:fn=>(timers.push(fn),1),setInterval(){}};
 vm.runInNewContext(source,context);timers.shift()();
 const walk=n=>[n,...(n.children||[]).flatMap(walk)];
 const entry=body.children[0],badge=entry.children[0];assert.equal(badge.textContent,'1');assert.equal(badge.hidden,false);assert.equal(menu.children[0].children[0].textContent,'Agenda e lembretes');
 entry.onclick();let dialog=body.children.at(-1);
 assert.equal(dialog.open,true);assert(walk(dialog).some(n=>n.textContent==='Cliente teste'));
 assert(walk(dialog).some(n=>n.textContent==='Retornar sobre a proposta'));
 walk(dialog).find(n=>n.textContent==='Abrir atendimento').onclick();
 assert.deepEqual(opened,['late']);assert.equal(dialog.open,false);
 rows=[{...rows[0],nextDate:'2026-12-12',nextAction:'Confirmar medidas'}];context.window.__smCrmAgendaV960.render();
 assert.equal(badge.hidden,true);
 menu.children[0].onclick();dialog=body.children.at(-1);assert(walk(dialog).some(n=>n.textContent==='Confirmar medidas'));
 session={...session,read:false};context.window.__smCrmAgendaV960.render();assert.equal(entry.hidden,true);assert.equal(menu.children[0].hidden,true);assert.equal(dialog.open,false);
});
