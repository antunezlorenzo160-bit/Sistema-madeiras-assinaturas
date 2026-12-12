import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

test('CRM reserves the actual viewport space below controls and responds to changes',()=>{
 const source=readFileSync(new URL('../ui/crm-layout.js',import.meta.url),'utf8');
 const classes=()=>{const values=new Set();return {contains:k=>values.has(k),toggle(k,on){on?values.add(k):values.delete(k);}};};
 const properties=new Map(),boardProperties=new Map(),observers=[],frames=[],events={};
 let boardTop=260,active=true;
 const controls={},hint={},header={getBoundingClientRect:()=>({bottom:56})};
 const board={getBoundingClientRect:()=>({top:boardTop}),style:{setProperty:(k,v,p)=>boardProperties.set(k,{v,p})}};
 const panel={classList:{contains:()=>active},closest:()=>({scrollTop:0}),querySelector:()=>controls};
 const root={classList:classes(),style:{setProperty:(k,v)=>properties.set(k,v)}},body={classList:classes()};
 const viewport={height:800,offsetTop:0,addEventListener:(k,f)=>events['viewport:'+k]=f};
 const context={document:{body,documentElement:root,getElementById:id=>({crmV913:panel,crmBoardV913:board,crmSearchHintV913:hint}[id]),querySelector:s=>s.includes('header')?header:null},window:{scrollTo(){},visualViewport:viewport,addEventListener:(k,f)=>events[k]=f},innerWidth:1280,innerHeight:800,getComputedStyle:()=>({display:'none'}),requestAnimationFrame:f=>(frames.push(f),frames.length),setTimeout:f=>f(),MutationObserver:class{constructor(fn){this.fn=fn;}observe(node,options){observers.push({node,options,fn:this.fn});}},ResizeObserver:class{constructor(fn){this.fn=fn;}observe(node){observers.push({node,fn:this.fn});}}};
 vm.runInNewContext(source,context);
 const flush=()=>{while(frames.length)frames.shift()();};flush();
 assert.equal(boardProperties.get('height').v,'532px');
 assert.equal(boardProperties.get('height').p,'important');
 assert.equal(properties.get('--crm-height-v957'),'728px');
 // Expanded controls reduce the card space, without hiding cards.
 boardTop=370;observers.find(x=>x.node===controls).fn();flush();
 assert.equal(boardProperties.get('height').v,'422px');
 // Resizing the window and replacing a selected card both remeasure.
 viewport.height=650;events['viewport:resize']();flush();
 assert.equal(boardProperties.get('height').v,'272px');
 boardTop=240;observers.find(x=>x.node===board).fn();flush();
 assert.equal(boardProperties.get('height').v,'402px');
 active=false;observers.find(x=>x.node===panel).fn();flush();
 assert.equal(body.classList.contains('crm-fixed-v955'),false);
});
