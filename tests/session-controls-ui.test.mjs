import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createRequire} from 'node:module';
import {runSessionControl} from '../public/session-controls.mjs';
const storage=()=>{const rows=new Map();return {rows,getItem:k=>rows.get(k)||null,setItem:(k,v)=>rows.set(k,v),removeItem:k=>rows.delete(k)};};
test('pending/lost response keeps same operation reference and complete removes it before next explicit action',async()=>{
 const saved=storage(),ids=[];let mode='lost';const options={storage:saved,actorUid:'owner',targetUid:'worker',action:'sessions.revoke',request:async input=>{ids.push(input.operationId);if(mode==='lost')throw Error('network');return {uid:input.uid,operationId:input.operationId,status:mode};}};
 await assert.rejects(runSessionControl(options),/network/);mode='auth-pending';await runSessionControl(options);assert.equal(saved.rows.size,1);mode='complete';await runSessionControl(options);assert.equal(saved.rows.size,0);assert.equal(new Set(ids).size,1);await runSessionControl(options);assert.notEqual(ids.at(-1),ids[0]);
});
test('identity switch, response mismatch and unavailable persistence never clear an uncertain operation',async()=>{
 const saved=storage(),options={storage:saved,actorUid:'owner',targetUid:'worker',action:'sessions.revoke',request:async input=>({uid:input.uid,operationId:input.operationId,status:'complete'})};
 await assert.rejects(runSessionControl({...options,getActorUid:()=> 'other'}),/sessão mudou/);assert.equal(saved.rows.size,1);await assert.rejects(runSessionControl({...options,request:async()=>({uid:'foreign',status:'complete'})}),/sessão mudou/);assert.equal(saved.rows.size,1);
 let calls=0;await assert.rejects(runSessionControl({...options,storage:{getItem(){throw Error();}},request:()=>calls++}),/armazenamento/);assert.equal(calls,0);
});
const require=createRequire(import.meta.url),JSDOM=process.env.SM_SELECT_JSDOM?require(process.env.SM_SELECT_JSDOM).JSDOM:null;
test('platform panel starts hidden, requires explicit enable/confirmation and renders literal UI',{skip:!JSDOM},async()=>{
 const dom=new JSDOM('<section id="host"></section>',{url:'https://test.invalid',runScripts:'outside-only'}),w=dom.window;w.eval(readFileSync(new URL('../public/session-controls.mjs',import.meta.url),'utf8').replaceAll('export ',''));let calls=0;w.confirm=()=>false;
 const show=w.mountPlatformSessionControls({host:w.document.getElementById('host'),actor:()=> 'owner',request:async input=>{calls++;return {uid:input.uid,operationId:input.operationId,status:'complete'};},status:()=>{}}),panel=w.document.getElementById('session-controls-v1030');assert(panel.hidden);show(true);assert(!panel.hidden);panel.querySelector('input').value='worker';await panel.querySelector('button').onclick();assert.equal(calls,0);w.confirm=()=>true;await panel.querySelector('button').onclick();assert.equal(calls,1);show(false);assert(panel.hidden);dom.window.close();
});
