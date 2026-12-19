import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';
const raw=readFileSync(new URL('../public/index.html',import.meta.url),'utf8'),app=JSON.parse(raw.match(/const TEMPLATE\s*=\s*("(?:\\.|[^"\\])*")/)[1]);
test('credit lookup failure stays inside share dialog and never reaches snapshot creation or global error',async()=>{
 const nodes=new Map(),body={append(){}};let snapshots=0,requests=0;
 const dialog={open:false,style:{},setAttribute(){},addEventListener(){},showModal(){this.open=true;},querySelector(selector){if(!nodes.has(selector))nodes.set(selector,{textContent:''});return nodes.get(selector);}};
 const c={document:{querySelector:()=>null,createElement:()=>dialog,body},lotePacotesEmCurso:false,navigator:{onLine:true},authV456:{currentUser:{uid:'owner'}},empresaV456:'tenant',creditPrepareSharedDocumentV1003:async()=>{throw Error('Não foi possível conferir o crédito. Use Atualizar saldo antes de compartilhar.');},flushLaunchPaintV831(){},documentoCompartilhadoDados(){snapshots++;},fetch(){requests++;}};
 vm.createContext(c);const start=app.indexOf('async function abrirCompartilhamentoDocumento(button){'),end=app.indexOf("\ndocument.addEventListener('click',event=>{",start);vm.runInContext(app.slice(start,end),c);
 await assert.doesNotReject(c.abrirCompartilhamentoDocumento({dataset:{shareDocument:'orcamento'}}));assert.equal(dialog.open,true);assert.match(nodes.get('[role="status"]').textContent,/Atualizar saldo/);assert.equal(snapshots,0);assert.equal(requests,0);
});
test('generated local autosaves use nonvalidating snapshots; explicit save and sharing keep validation',()=>{
 const open=app.slice(app.indexOf('async function abrirOrcamentoGuardado('),app.indexOf('function pedirDataEntrega('));assert.match(open,/budgetExtraSnapshotV950\(false\)/);
 assert(!app.includes('...budgetExtraSnapshotV950(),cliente:'));assert.match(app,/extrasV950=budgetExtraSnapshotV950\(\)/);assert.match(app,/const extras=saved\?order:budgetExtraSnapshotV950\(\)/);assert.match(app,/await creditPrepareSharedDocumentV1003\(button\)/);
});
