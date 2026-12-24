import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';import {createRequire} from 'node:module';
import {createPublicAccessFetch} from '../public/public-access-wait.mjs';
import {safePaymentLinkUrlV1023} from '../public/payment-link-url.mjs';
import {promissoriaSheet} from '../public/promissoria-document.mjs';
import {returnMeasureDisplayV996} from '../public/return-measure-display.mjs';
const require=createRequire(import.meta.url),JSDOM=process.env.SM_SELECT_JSDOM?require(process.env.SM_SELECT_JSDOM).JSDOM:null;
const payload=`<img src=x onerror="window.__injected=1">' & </td><script>window.__injected=1</script>`;
test('payment URL rejects executable schemes, credentials, invalid addresses and oversized values',()=>{
 for(const url of [undefined,null,{},'javascript:alert(1)','data:text/html,<script>alert(1)</script>','http://pay.example/','//pay.example/','https://user:password@pay.example/','https://trusted.example@other.example/','https://localhost/','https://','https://pay.example/'+ 'a'.repeat(2048)])assert.equal(safePaymentLinkUrlV1023(url),'',String(url));
 assert.equal(safePaymentLinkUrlV1023(' https://pay.example/checkout?reference=a%26b '),'https://pay.example/checkout?reference=a%26b');
 assert.equal(safePaymentLinkUrlV1023('HTTPS://PAY.EXAMPLE/checkout'),'https://pay.example/checkout');
});
test('real public promissory renderer removes an invalid payment link and preserves a valid one',{skip:!JSDOM},()=>{
 const dom=new JSDOM('<div id="preview"></div><a id="pay"></a>',{url:'https://app.example',runScripts:'outside-only'}),w=dom.window,ctx=dom.getInternalVMContext();
 const source=readFileSync(new URL('../public/assinar-promissoria/app.mjs',import.meta.url),'utf8'),start=source.indexOf('function renderDocument(){'),end=source.indexOf('\nconst deliveryForm=',start);assert(start>=0&&end>start);
 const pay=w.document.getElementById('pay');Object.assign(w,{safePaymentLinkUrlV1023,preview:w.document.getElementById('preview'),pay,money:()=> 'R$ 81,00',promissoriaSheet:()=>'<div>Documento</div>',saved:{document:{numeroPedido:'1',snapshot:{},vencimento:'',local:'',emissao:''},paymentLink:{url:'https://pay.example/checkout',amountCents:8100}}});
 vm.runInContext(source.slice(start,end),ctx);w.renderDocument();assert.equal(pay.hidden,false);assert.equal(pay.href,'https://pay.example/checkout');
 for(const url of ['javascript:alert(1)','https://user:password@pay.example/','https://']){w.saved.paymentLink.url=url;w.renderDocument();assert.equal(pay.hidden,true);assert.equal(pay.hasAttribute('href'),false);}
 w.saved.paymentLink.url='https://pay.example/checkout';w.saved.payment={date:'2026-12-18'};w.renderDocument();assert.equal(pay.hidden,true);assert.equal(pay.hasAttribute('href'),false);dom.window.close();
});
test('public shared document treats customer, products, notes and totals as literal text',{skip:!JSDOM},async()=>{
 const dom=new JSDOM('<h1 id="title"></h1><p id="status"></p><div id="info"></div><div id="content"></div>',{url:'https://app.example/documento-compartilhado/#'+'A'.repeat(43),runScripts:'outside-only'}),w=dom.window;
 const doc={tipo:'pedido',acertosNota:payload,acertos:[{descricao:payload,valor:payload,data:payload,forma:payload,referencia:payload}],nome:payload,cliente:payload,clienteDetalhes:payload,acrescimoDescricao:payload,entrega:payload,totais:[{rotulo:payload,valor:payload}],totaisProdutos:[{produto:payload,volume:'1 m³'}],itens:[{produto:payload,medidas:payload,servicos:payload,quantidade:payload,volume:payload,valor:payload,valorComServicos:payload,pacotes:payload}]};
 let requests=0;Object.assign(w,{returnMeasureDisplayV996,AbortSignal,fetch:async()=>{requests++;return {ok:true,json:async()=>({document:doc})};}});
 w.publicAccessFetch=createPublicAccessFetch({request:(...args)=>w.fetch(...args),state:new Map()});
 const source=readFileSync(new URL('../public/documento-compartilhado/app.mjs',import.meta.url),'utf8').replace(/^import .*;\n/gm,'');w.eval(source);await new Promise(setImmediate);
 assert.equal(requests,1);assert.equal(w.document.getElementById('status').hidden,true);assert(w.document.getElementById('content').textContent.includes(payload));assert(w.document.getElementById('info').textContent.includes(payload));
 assert.equal(w.document.querySelector('img,script,iframe,[onerror]'),null);assert.equal(w.__injected,undefined);dom.window.close();
});
test('promissory HTML escapes stored text and rejects a logo containing markup',{skip:!JSDOM},()=>{
 const snapshot={origem:'pedido',cliente:{nome:payload,telefone:payload,logradouro:payload,numero:payload,cidade:payload,uf:payload},empresa:{nome:payload,cnpj:payload,logoDataUrl:'data:image/png;base64,AAA" onerror="window.__injected=1'},produtos:[{titulo:payload,quantidade:payload,medidas:payload,servicos:[payload],volume:payload,centavos:10800,madeiraCentavos:9000}],calc:{subtotal:108,desconto:0,frete:0,outras:0},total:10800,totalPedidos:0,transporte:payload};
 const before=JSON.stringify(snapshot),html=promissoriaSheet(payload,snapshot,'2026-12-20',payload,'2026-12-18');
 const dom=new JSDOM('<main></main>'),host=dom.window.document.querySelector('main');host.innerHTML=html;
 assert(host.textContent.includes(payload));assert.equal(host.querySelector('script,iframe,[onerror]'),null);assert.equal(host.querySelector('.promissoria-company img'),null);assert.equal(JSON.stringify(snapshot),before);dom.window.close();
});
