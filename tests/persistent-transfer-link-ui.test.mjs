import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';import {randomUUID} from 'node:crypto';
class Element{constructor(tag){this.tag=tag;this.style={};this.children=[];this.value='';this.disabled=false;this.hidden=false;this.textContent='';this.listeners={};}append(...nodes){this.children.push(...nodes);}setAttribute(){}addEventListener(type,fn){this.listeners[type]=fn;}showModal(){this.open=true;}close(){this.open=false;this.listeners.close?.();}remove(){this.removed=true;}focus(){}select(){}}
const walk=n=>[n,...n.children.flatMap(walk)];
const source=readFileSync(new URL('../ui/persistent-transfer-link.js',import.meta.url),'utf8');
function setup(){const storage=new Map(),calls=[],body=new Element('body');let rows=[{id:'one'},{id:'two'}],revision=1,disabled=false,allow=true;
 const c={Date,JSON,URL,AbortSignal,crypto:{randomUUID},empresaV456:'tenant',authV456:{currentUser:{uid:'owner',getIdToken:async()=> 'token'}},window:{__v456Local:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)}},document:{body,baseURI:'https://example.test',createElement:tag=>new Element(tag),querySelector:()=>body.children.find(n=>!n.removed&&n.className==='share-document-dialog')},fonteResumoAtual:()=>rows,destinoSelecionado:()=> 'transferencia',documentoCompartilhadoDados:()=>({tipo:'resumo',destino:'transferencia',itens:rows}),flushLaunchPaintV831(){},lotePacotesEmCurso:false,navigator:{onLine:true,clipboard:{writeText:async()=>{}}},confirm:()=>allow,fetch:async(url,options)=>{const input=JSON.parse(options.body);calls.push(input);if(input.action==='update')revision++;if(input.action==='disable'){revision++;disabled=true;}return {ok:true,json:async()=>({empresaId:'tenant',token:'a'.repeat(43),revision,disabled,updatedAt:Date.UTC(2026,11,12)})};}};
 Object.defineProperty(c,'movimentos',{get:()=>rows.map(row=>({...row,id:'movement-'+row.id,transferencia:true,tipo:'entrada'}))});
 const share=readFileSync(new URL('../ui/document-share.js',import.meta.url),'utf8');
 vm.createContext(c);vm.runInContext(share.slice(share.indexOf('function documentoCompartilhadoFonte('),share.indexOf('async function abrirCompartilhamentoDocumento(')),c);vm.runInContext(source,c);return {c,storage,calls,body,setRows:r=>rows=r,setConfirm:v=>allow=v,button:text=>walk(body).find(n=>n.tag==='button'&&n.textContent===text)};
}
test('reopening transfer launches only reuse; explicit update and disable are separate confirmations',async()=>{
 const s=setup();await s.c.abrirCopiaTransferenciaV979({});assert.equal(s.calls.length,1);assert.equal(s.calls[0].action,'reuse');assert.equal(s.calls[0].sourceKey,'transferencia:one');
 assert.deepEqual(s.calls[0].document.source.ids,['movement-one','movement-two']);
 s.setConfirm(false);await s.button('Atualizar cópia').onclick();assert.equal(s.calls.length,1);
 s.setConfirm(true);await s.button('Atualizar cópia').onclick();assert.equal(s.calls[1].action,'update');assert.equal(s.calls[1].revision,1);
 await s.button('Desativar link').onclick();assert.equal(s.calls[2].action,'disable');assert.equal(s.button('Atualizar cópia').disabled,true);
});
test('persisted scope survives removing initial row and appending pieces; disjoint new transfer gets separate identity',()=>{
 const s=setup();assert.equal(s.c.transferLinkScopeV979().sourceKey,'transferencia:one');s.setRows([{id:'two'},{id:'three'}]);assert.equal(s.c.transferLinkScopeV979().sourceKey,'transferencia:one');s.setRows([{id:'new'}]);assert.equal(s.c.transferLinkScopeV979().sourceKey,'transferencia:new');
});
test('company switch and changed transfer cannot update a different document; other sharing retains existing flow',async()=>{
 const s=setup();await s.c.abrirCopiaTransferenciaV979({});s.c.empresaV456='other';await s.button('Atualizar cópia').onclick();assert.equal(s.calls.length,1);
 const share=readFileSync(new URL('../ui/document-share.js',import.meta.url),'utf8');assert.match(share,/shareDocument==='resumo'&&destinoSelecionado\(\)==='transferencia'/);assert.match(share,/action:'create',document:snapshot/);
});
