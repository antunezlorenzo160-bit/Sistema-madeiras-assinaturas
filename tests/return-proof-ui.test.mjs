import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';
class Element{constructor(tag){this.tag=tag;this.children=[];this.isConnected=true;this.style={};this.textContent='';}append(n){this.children.push(n);}replaceChildren(){this.children=[];}setAttribute(){}get text(){return this.textContent+this.children.map(n=>n.text).join(' ');}}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const source=readFileSync(new URL('../ui/return-proof.js',import.meta.url),'utf8');
test('receipt updates after successful payout event and print lines keep real dates and remaining credit',async()=>{
 const listeners={},host=new Element('div');let summary={status:'Crédito disponível',availableCents:250000,refundCents:0,appliedCents:0,events:[]};
 const ctx={document:{createElement:t=>new Element(t)},window:{addEventListener:(n,f)=>listeners[n]=f}};vm.createContext(ctx);vm.runInContext(source,ctx);
 const proof=ctx.mountReturnProofV980(host,{id:'return',kind:'order'},async()=>({summary}));await tick();assert.match(host.text,/Crédito disponível/);
 summary={status:'Acerto concluído',availableCents:0,refundCents:250000,appliedCents:0,events:[{type:'refund',amountCents:250000,date:'2026-12-12',method:'pix'}]};listeners['sm-credit-settled-v980']();await tick();assert.match(host.text,/Acerto concluído/);assert.match(host.text,/Dinheiro já devolvido: R\$\s2.500,00/);assert.match(host.text,/12\/12\/2026 · Pix/);assert.match(proof.lines.join('\n'),/Crédito ainda disponível: R\$\s0,00/);
});
test('failed query is a conferir and receipt uses sharing button with no false assertion about lack of refund',async()=>{
 const host=new Element('div'),ctx={document:{createElement:t=>new Element(t)},window:{addEventListener(){}}};vm.createContext(ctx);vm.runInContext(source,ctx);const proof=ctx.mountReturnProofV980(host,{id:'r',kind:'order'},async()=>{throw Error('Sem conexão');});await tick();assert.match(host.text,/Acerto a conferir/);assert(!host.text.includes('Acerto concluído'));assert.match(proof.lines[0],/conferir/);
 const receipt=readFileSync(new URL('../ui/material-returns.js',import.meta.url),'utf8');assert.match(receipt,/button\(actions,'Compartilhar link'/);assert(!receipt.includes("button(actions,'Copiar comprovante'"));assert(!receipt.includes('Não houve reembolso ou movimentação de dinheiro.'));
});

test('PDF puts configured company first and uses public wording while the internal return view keeps its stock',()=>{
 const ctx={window:{addEventListener(){}},lerEmpresaDocumentoV421:()=>({nome:'Madeireira Exemplo'})};vm.createContext(ctx);vm.runInContext(source,ctx);const text=ctx.returnReceiptPrintTextV981('COMPROVANTE DE DEVOLUÇÃO\nMaterial aprovado',['Acerto concluído']);assert(text.startsWith('Madeireira Exemplo\nCOMPROVANTE DE DEVOLUÇÃO'));assert.match(text,/Acerto concluído/);
 const receipt=readFileSync(new URL('../ui/material-returns.js',import.meta.url),'utf8');assert.match(receipt,/pre.textContent=returnReceiptPrintTextV981/);const printText=receipt.slice(receipt.indexOf('const receiptText='),receipt.indexOf('const actions=',receipt.indexOf('const receiptText=')));assert(!printText.includes('Estoque disponível'));assert(!printText.includes('Estoque 1'));assert.match(receipt,/Estoque de retorno/);
});

test('unpaid presentation note is available before PDF output and never describes service reimbursement',async()=>{
 const host=new Element('div'),presentation={unpaid:true,note:'Documento em aberto: não havia pagamento registrado na data da devolução.',lines:[],servicesCreditCents:0},ctx={document:{createElement:t=>new Element(t)},window:{addEventListener(){}}};vm.createContext(ctx);vm.runInContext(source,ctx);
 const proof=ctx.mountReturnProofV980(host,{id:'return',kind:'order'},async()=>({presentation,summary:{status:'Sem crédito disponível',availableCents:0,refundCents:0,appliedCents:0,events:[]}}));await proof.ready;assert.equal(proof.presentation,presentation);assert.match(host.text,/Documento em aberto/);assert(!host.text.includes('Serviços devolvidos'));assert.match(proof.lines.join('\n'),/Dinheiro já devolvido: R\$\s0,00/);
});

test('check link shows progress and explicit active or disabled result beside its button, preserving the snapshot',async()=>{
 class Node extends Element{
  constructor(tag){super(tag);this.listeners={};this.value='';}
  append(n){this.children=this.children.filter(child=>child!==n);super.append(n);}
  addEventListener(name,fn){this.listeners[name]=fn;}
  showModal(){this.open=true;}
  close(){this.open=false;this.listeners.close?.();}
  remove(){this.isConnected=false;}
 }
 const body=new Node('body'),host=new Node('div'),walk=n=>[n,...n.children.flatMap(walk)],requests=[];let finish,disabled=false;
 const ctx={URL,Date,lerEmpresaDocumentoV421:()=>({nome:'Empresa'}),document:{body,baseURI:'https://example.test/',getElementById:id=>walk(body).find(n=>n.id===id&&n.isConnected),createElement:tag=>new Node(tag)},window:{addEventListener(){}}};vm.createContext(ctx);vm.runInContext(source,ctx);
 const request=async input=>{requests.push(input);if(input.action==='settlement')return {summary:{status:'Crédito disponível',availableCents:2700,refundCents:0,appliedCents:0,events:[]}};if(requests.filter(r=>r.action==='proof-link').length>1)await new Promise(resolve=>finish=resolve);return {token:'same-token',revision:1,updatedAt:1,disabled};};
 const proof=ctx.mountReturnProofV980(host,{id:'return',kind:'order'},request);await proof.ready;await proof.share();
 const dialog=walk(body).find(n=>n.tag==='dialog'),check=walk(dialog).find(n=>n.tag==='button'&&n.textContent==='Conferir link'),options=walk(dialog).find(n=>n.tag==='details'),field=walk(dialog).find(n=>n.tag==='input');
 const first=field.value,pending=check.onclick();assert.equal(check.disabled,true);assert.match(options.text,/Conferindo link/);await check.onclick();finish();await pending;
 assert.equal(check.disabled,false);assert.match(options.text,/Link conferido: ativo/);assert.equal(field.value,first);assert.equal(requests.filter(r=>r.action==='proof-link').length,2);assert(requests.filter(r=>r.action==='proof-link').every(r=>r.mode==='reuse'&&!('revision' in r)));
 disabled=true;const next=check.onclick();finish();await next;assert.match(options.text,/Link conferido: está desativado/);assert.equal(check.disabled,false);
});

test('check link failure remains visible inside expanded link options and can be checked again',async()=>{
 class Node extends Element{constructor(tag){super(tag);this.listeners={};}addEventListener(k,f){this.listeners[k]=f;}showModal(){}remove(){}}
 const body=new Node('body'),walk=n=>[n,...n.children.flatMap(walk)];let fail=false;
 const ctx={URL,Date,lerEmpresaDocumentoV421:()=>({nome:'Empresa'}),document:{body,baseURI:'https://example.test/',getElementById:()=>null,createElement:t=>new Node(t)},window:{addEventListener(){}}};vm.createContext(ctx);vm.runInContext(source,ctx);
 const proof=ctx.mountReturnProofV980(new Node('div'),{id:'r',kind:'order'},async input=>{if(input.action==='settlement')return {summary:{status:'ok',availableCents:0,refundCents:0,appliedCents:0,events:[]}};if(fail)throw Error('Sem conexão');return {token:'same',revision:1,updatedAt:1,disabled:false};});await proof.ready;await proof.share();fail=true;
 const check=walk(body).find(n=>n.textContent==='Conferir link');await check.onclick();const options=walk(body).find(n=>n.tag==='details');assert.match(options.text,/Sem conexão/);assert.equal(check.disabled,false);
});

test('refresh keeps existing settlement content while waiting, ignores obsolete replies and does not collapse on error',async()=>{
 const host=new Element('div');let handler=async()=>({summary:{status:'Crédito disponível',availableCents:2700,refundCents:0,appliedCents:0,events:[]}});
 const ctx={document:{createElement:t=>new Element(t)},window:{addEventListener(){}}};vm.createContext(ctx);vm.runInContext(source,ctx);
 const proof=ctx.mountReturnProofV980(host,{id:'r',kind:'order'},()=>handler());await proof.ready;const box=host.children[0],before=[...box.children];
 let resolve;handler=()=>new Promise(r=>resolve=r);const pending=ctx.window.__smReturnProofRefreshV980();assert.deepEqual(box.children,before);assert.match(host.text,/Crédito disponível/);
 handler=async()=>{throw Error('Sem conexão');};await ctx.window.__smReturnProofRefreshV980();assert.match(host.text,/Crédito disponível/);assert.match(host.text,/Acerto a conferir: Sem conexão/);assert(box.children.includes(before[0]));
 resolve({summary:{status:'Resposta antiga',availableCents:0,refundCents:0,appliedCents:0,events:[]}});await pending;assert(!host.text.includes('Resposta antiga'));
 handler=async()=>({summary:{status:'Acerto concluído',availableCents:0,refundCents:2700,appliedCents:0,events:[]}});await ctx.window.__smReturnProofRefreshV980();assert.match(host.text,/Acerto concluído/);assert(!host.text.includes('Sem conexão'));assert(!host.text.includes('Crédito disponível'));
});
