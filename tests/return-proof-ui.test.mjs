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
