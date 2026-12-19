import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';
import {promissoriaSheet} from '../public/promissoria-document.mjs';import {calcularParcelasPromissoria} from '../public/promissoria-parcelas.mjs';
const snapshot={origem:'pedido',cliente:{nome:'Cliente'},empresa:{nome:'Madeireira'},produtos:[{titulo:'Garapeira',quantidade:'1 pç',medidas:'5 × 12 cm × 6 m',volume:.036,centavos:10800,madeiraCentavos:9000,servicos:['Aplainamento +10%','Endireitamento +10%']}],calc:{subtotal:108,desconto:0,frete:0,outras:0},totalPedidos:0,total:10800};
test('promissory body and promise charge 81 after 27 real credit while gross order and service values remain 108',()=>{
 const before=JSON.stringify(snapshot),html=promissoriaSheet('79099',snapshot,'2026-12-20','','2026-12-14',null,null,2700,2700);
 assert.match(html,/TOTAL DO PEDIDO: R\$\s108,00/);assert.match(html,/CRÉDITO UTILIZADO[^<]*27,00/);assert.match(html,/<b>Valor<\/b> R\$\s81,00/);assert.match(html,/a quantia de R\$\s81,00/);assert(!html.includes('RECEBIDO NOS PEDIDOS'));assert(!html.includes('<strong>PAGO</strong>'));assert.equal(JSON.stringify(snapshot),before);
 assert.throws(()=>promissoriaSheet('n',snapshot,'','','',null,null,0,10801),/Confira/);
});
test('legacy signed face stays original when no issue-time credit snapshot exists; installment offsets apply only once',()=>{
 const old=promissoriaSheet('n',snapshot,'','','',null,null,2700);assert.match(old,/<b>Valor<\/b> R\$\s108,00/);
 const part=promissoriaSheet('n',snapshot,'','','',{numero:1,quantidade:2,centavos:5400,vencimento:'2026-12-20'},null,2700,2700);assert.match(part,/<b>Valor<\/b> R\$\s27,00/);
 const next=promissoriaSheet('n',snapshot,'','','',{numero:2,quantidade:2,centavos:5400,vencimento:'2026-12-21'},null,0,0);assert.match(next,/<b>Valor<\/b> R\$\s54,00/);
});
test('draft preview uses canonical incoming credit and allocates it across installments without duplication',()=>{
 const src=readFileSync(new URL('../ui/promissoria.js',import.meta.url),'utf8'),begin=src.indexOf('function promissoriaDraftCreditV1011('),end=src.indexOf('function promissoriaButton(',begin),c={calcularParcelasPromissoria};vm.createContext(c);vm.runInContext(src.slice(begin,end),c);
 const receipt={totalCents:10800,amountCents:0,appliedIncomingCents:2700},plan={input:[{percentual:50},{percentual:50}],selected:{numero:1}};
 assert.equal(c.promissoriaDraftCreditV1011(receipt,10800,null),2700);assert.equal(c.promissoriaDraftCreditV1011(receipt,10800,plan),2700);plan.selected.numero=2;assert.equal(c.promissoriaDraftCreditV1011(receipt,10800,plan),0);assert.equal(c.promissoriaDraftCreditV1011(receipt,9999,null),0);
});
