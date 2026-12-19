import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import vm from 'node:vm';
import {selectChoicesV1016,filterSelectChoicesV1016,applySelectChoicesV1016,installSearchSelectV1016} from '../public/search-select.mjs';
function option(value,label,extra={}){return {value,label,textContent:label,selected:false,parentElement:{tagName:'SELECT'},...extra};}
function select(options,extra={}){const events=[];return {options,events,isConnected:true,multiple:false,matches:()=>false,dispatchEvent:e=>events.push(e.type),...extra};}
test('search preserves IDs, ignores accents and phone punctuation and keeps option groups',()=>{
 const s=select([option('id1','Ántunez',{selected:true}),option('id2','Antunez'),option('wood','Garapeira',{parentElement:{tagName:'OPTGROUP',label:'Madeiras'}})]),rows=selectChoicesV1016(s,o=>o.value==='id1'?{title:'Ántunez',detail:'Telefone: +54 9 3751 56 1819\nCPF/CNPJ: 067.332.599-74'}:null);
 assert.equal(filterSelectChoicesV1016(rows,'antunez').length,2);assert.equal(filterSelectChoicesV1016(rows,'3751561819')[0].value,'id1');assert.equal(filterSelectChoicesV1016(rows,'06733259974')[0].value,'id1');assert.equal(filterSelectChoicesV1016(rows,'madeiras')[0].value,'wood');assert.equal(rows[0].selected,true);
});
test('selection emits exactly one input/change with original identity; cancel/unchanged/disabled/stale cannot write',()=>{
 const s=select([option('placeholder','Escolha',{selected:true,disabled:true}),option('stock2','Estoque 2')]);assert.equal(applySelectChoicesV1016(s,[1]),true);assert.deepEqual(s.events,['input','change']);assert.equal(s.options[1].value,'stock2');assert.equal(applySelectChoicesV1016(s,[1]),false);assert.equal(applySelectChoicesV1016(s,[0]),false);assert.equal(applySelectChoicesV1016(s,[8]),false);s.isConnected=false;assert.equal(applySelectChoicesV1016(s,[0]),false);assert.equal(s.events.length,2);
});
test('multiple selection preserves disabled options and never grants an option from a disabled group',()=>{
 const locked=option('locked','Fixo',{disabled:true,selected:true}),s=select([locked,option('a','A'),option('b','B',{parentElement:{tagName:'OPTGROUP',disabled:true}})],{multiple:true});assert.equal(applySelectChoicesV1016(s,[0,1]),true);assert.equal(applySelectChoicesV1016(s,[1]),false);assert.equal(applySelectChoicesV1016(s,[0,2]),false);assert.deepEqual(s.events,['input','change']);
});
test('employee picker controls delegate to the original selector and deny a disabled or removed source',()=>{
 const source=readFileSync(new URL('../ui/employee-frame.js',import.meta.url),'utf8'),begin=source.indexOf('function employeeActionAllowed('),end=source.indexOf("document.addEventListener('click'",begin);const c={parent:{__smEmployeeMember:()=>({papel:'employee'})}};vm.createContext(c);vm.runInContext(source.slice(begin,end),c);
 const native={isConnected:true,matches:()=>false,closest:()=>null},picker={__smSelectSourceV1016:native},button={textContent:'Nome do cliente',closest:selector=>selector==='[data-sm-select-picker]'?picker:null};assert.equal(c.employeeActionAllowed({closest:()=>button}),true);native.matches=()=>true;assert.equal(c.employeeActionAllowed({closest:()=>button}),false);native.isConnected=false;assert.equal(c.employeeActionAllowed({closest:()=>button}),false);
});
// Optional full DOM checks: SM_SELECT_JSDOM=/absolute/path/to/jsdom/lib/api.js node tests/search-select.test.mjs
const JSDOM=process.env.SM_SELECT_JSDOM?(await import(process.env.SM_SELECT_JSDOM)).JSDOM:null;
function dom(markup='<label>Cliente cadastrado<select><option value="">Escolher</option><option value="a">Ántunez · 49999 · 067</option><option value="b">Beatriz</option></select></label>'){
 const d=new JSDOM(markup,{pretendToBeVisual:true});d.window.HTMLDialogElement.prototype.showModal=function(){this.__before=this.ownerDocument.activeElement;this.open=true;};d.window.HTMLDialogElement.prototype.close=function(){if(!this.open)return;this.open=false;this.__before?.focus();this.dispatchEvent(new d.window.Event('close'));};
 const document=d.window.document,records=[],install=installSearchSelectV1016(document,{describeOptions:()=>o=>o.value==='a'?{title:'Ántunez',detail:'Telefone: 49999\nCPF/CNPJ: 067'}:null});const source=document.querySelector('select');source.addEventListener('input',()=>records.push(['input',source.value]));source.addEventListener('change',()=>records.push(['change',source.value]));return {d,document,source,records,install};
}
function withEvents(s,fn){const previous=globalThis.Event;globalThis.Event=s.d.window.Event;try{return fn();}finally{globalThis.Event=previous;s.d.window.close();}}
test('DOM: pointer interception, client layout, search, selection, cancellation and focusin option loading',{skip:!JSDOM},()=>{
 const s=dom();withEvents(s,()=>{s.source.addEventListener('focusin',()=>{const o=s.document.createElement('option');o.value='late';o.textContent='Tardio';if(![...s.source.options].some(row=>row.value==='late'))s.source.add(o);});
 const event=new s.d.window.MouseEvent('pointerdown',{bubbles:true,cancelable:true});s.source.dispatchEvent(event);assert(event.defaultPrevented);assert.equal(s.document.querySelector('dialog'),null);s.source.dispatchEvent(new s.d.window.MouseEvent('click',{bubbles:true,cancelable:true}));const dialog=s.document.querySelector('dialog'),search=dialog.querySelector('input'),list=dialog.querySelector('[role=listbox]');assert.equal(list.querySelectorAll('button').length,4);assert.equal(list.querySelectorAll('strong')[1].textContent,'Ántunez');assert.match(list.querySelector('small').textContent,/Telefone/);
 search.value='49999';search.dispatchEvent(new s.d.window.Event('input'));assert.equal(list.querySelectorAll('button').length,1);list.querySelector('button').click();assert.equal(s.source.value,'a');assert.deepEqual(s.records,[['input','a'],['change','a']]);assert.equal(s.document.querySelector('dialog'),null);
 s.install.open(s.source);s.document.querySelector('.sm-select-close').click();assert.equal(s.records.length,2);assert.equal(installSearchSelectV1016(s.document),s.install);
 });
});
test('DOM: new selectors in dialogs are covered, disabled remains blocked, IDs distinguish duplicate labels',{skip:!JSDOM},()=>{
 const s=dom();withEvents(s,()=>{const later=s.document.createElement('select');later.innerHTML='<option value="c1">Mesmo nome</option><option value="c2">Mesmo nome</option>';s.document.body.append(later);later.dispatchEvent(new s.d.window.MouseEvent('click',{bubbles:true,cancelable:true}));s.document.querySelectorAll('.sm-select-option')[1].click();assert.equal(later.value,'c2');later.disabled=true;s.install.open(later);assert.equal(s.document.querySelector('dialog'),null);});
});
test('DOM: option updates and multi-select remain isolated until explicit Apply',{skip:!JSDOM},()=>{
 const s=dom('<select multiple><option value="a" selected>A</option><option value="b">B</option></select>');withEvents(s,()=>{s.install.open(s.source);s.document.querySelectorAll('.sm-select-option')[1].click();assert.equal(s.source.options[1].selected,false);s.document.querySelector('.sm-select-apply').click();assert(s.source.options[1].selected);assert.equal(s.records.length,2);});
});
test('DOM: ArrowDown and Enter work, context changes cannot apply an old selection, no-match is readable',{skip:!JSDOM},()=>{
 const s=dom();withEvents(s,()=>{s.install.open(s.source);const search=s.document.querySelector('dialog input');search.value='beatriz';search.dispatchEvent(new s.d.window.Event('input'));search.dispatchEvent(new s.d.window.KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));assert.equal(s.source.value,'b');s.install.open(s.source);const input=s.document.querySelector('dialog input');input.value='missing';input.dispatchEvent(new s.d.window.Event('input'));assert.match(s.document.querySelector('[role=listbox]').textContent,/Nenhuma opção encontrada/);s.install.close();});
 const other=dom();withEvents(other,()=>{let company='one';const document=other.d.window.document.implementation.createHTMLDocument();document.body.innerHTML='<select><option value="x">X</option><option value="y">Y</option></select>';Object.defineProperty(document,'defaultView',{value:other.d.window});const source=document.querySelector('select');const installed=installSearchSelectV1016(document,{context:()=>company});installed.open(source);company='two';document.querySelectorAll('.sm-select-option')[1].click();assert.equal(source.value,'x');});
});

test('DOM: long lists expand locally and option updates/permission revocation are reflected without a selection',{skip:!JSDOM},async()=>{
 const s=dom('<select>'+Array.from({length:125},(_,i)=>'<option value="'+i+'">Item '+i+'</option>').join('')+'</select>'),previous=globalThis.Event;globalThis.Event=s.d.window.Event;
 try{s.install.open(s.source);assert.equal(s.document.querySelectorAll('.sm-select-option').length,80);s.document.querySelector('.sm-select-more').click();assert.equal(s.document.querySelectorAll('.sm-select-option').length,125);const search=s.document.querySelector('dialog input');search.value='Nova opção';search.dispatchEvent(new s.d.window.Event('input'));assert.equal(s.document.querySelectorAll('.sm-select-option').length,0);const option=s.document.createElement('option');option.value='late';option.textContent='Nova opção';s.source.add(option);await Promise.resolve();assert.equal(s.document.querySelectorAll('.sm-select-option').length,1);s.source.disabled=true;await Promise.resolve();assert.equal(s.document.querySelector('dialog'),null);assert.equal(s.records.length,0);}finally{globalThis.Event=previous;s.d.window.close();}
});

test('DOM: a normal tap opens only on completed click; release cannot close or select under the opening finger',{skip:!JSDOM},()=>{
 const s=dom();withEvents(s,()=>{
  for(const type of ['pointerdown','mousedown','pointerup','mouseup']){const event=new s.d.window.MouseEvent(type,{bubbles:true,cancelable:true,clientX:200,clientY:500});s.source.dispatchEvent(event);assert.equal(s.document.querySelector('dialog'),null,type+' must not open before the click');}
  s.source.dispatchEvent(new s.d.window.MouseEvent('click',{bubbles:true,cancelable:true,clientX:200,clientY:500}));const dialog=s.document.querySelector('dialog');assert(dialog?.open);assert.equal(s.document.activeElement,dialog.querySelector('input'));assert.equal(s.records.length,0);assert.equal(s.source.value,'');
  dialog.querySelectorAll('.sm-select-option')[1].click();assert.equal(s.source.value,'a');assert.deepEqual(s.records,[['input','a'],['change','a']]);
 });
});
