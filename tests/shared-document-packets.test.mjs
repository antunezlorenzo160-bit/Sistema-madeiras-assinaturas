import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';import {normalizeSharedDocument} from '../Netlify/Funtions/lib/document-share.mjs';import {purchasePacketCountV755} from '../public/stock-purchase.mjs';
const source=readFileSync(new URL('../ui/document-share.js',import.meta.url),'utf8').split('async function abrirCompartilhamentoDocumento(')[0];
function setup(rows){
 const key=x=>JSON.stringify([x.madeiraId,x.tipoMedida,x.largura,x.comprimento]),group=(rows,summary=false)=>{const groups=new Map();for(const r of rows){const k=key(r)+(summary?'|'+(r.purchasePiecesPerPacketV755||r.quantidade):'');if(!groups.has(k))groups.set(k,{...r,quantidade:0,volume:0,valor:0,pecasPacote:r.purchasePiecesPerPacketV755||r.quantidade});const g=groups.get(k);g.quantidade+=r.quantidade;g.volume+=r.volume;g.valor+=r.valor;}return [...groups.values()];};
 const fields={orcDesconto:{value:0},orcCliente:{value:'Cliente'}};
 const c={budgetExtraSnapshotV950:()=>({}),budgetContactLinesV950:()=>[],window:{},console,Map,Number,purchasePacketCountV755,chaveAgrupamentoItem:key,lerEmpresaDocumentoV421:()=>({nome:'Empresa'}),fonteResumoAtual:()=>rows,destinoSelecionado:()=> 'carga',organizarBlocosResumoV598:x=>x,agruparItensResumoCalculadora:r=>group(r,true),agruparItensMedida:r=>group(r),ordenarGruposPorEspecie:x=>x,aplicarCobrancaOrcamento:x=>x,totaisOrcItens:r=>({subtotal:r.reduce((n,x)=>n+x.valor,0),total:r.reduce((n,x)=>n+x.valor,0)}),orcamento:rows,orcamentosGuardados:[{id:'saved',status:'confirmado',itens:rows,desconto:0}],nomeClientePedido:()=> 'Cliente',dataEntregaBR:()=>'',pcItemNome:r=>r.madeira, nomeGranelV385:r=>r.madeira,isLinearTotalV744:r=>r.linearTotalV744===true,isLastroM3V825:r=>r.lastroM3V825===true,lastroLabelV826:()=> '1 Lstr',numCm:String,numCompOrc:String,num2:n=>n.toFixed(2),num4:n=>n.toFixed(4),moeda:n=>'R$ '+n.toFixed(2),$:id=>fields[id]};vm.createContext(c);vm.runInContext(source,c);return c;
}
const row=(id,madeiraId,q,volume,extra={})=>({id,madeiraId,madeira:madeiraId,tipoMedida:'m2',largura:10,comprimento:3,quantidade:q,volume,valor:volume*100,contadoComoPacote:true,...extra});
const button=type=>({dataset:{shareDocument:type},closest:()=>({id:'orcGuardado_saved'})});
test('summary, current budget and saved order links carry packet count and keep pieces/volume/prices',()=>{
 const rows=[...Array.from({length:14},(_,i)=>row('a'+i,'Eucalipto',6,1.08)),...Array.from({length:10},(_,i)=>row('b'+i,'Pinus',7,2.1))];const before=JSON.stringify(rows),c=setup(rows);
 for(const type of ['resumo','orcamento','pedido']){const d=c.documentoCompartilhadoDados(button(type));assert.deepEqual(Array.from(d.itens,x=>x.pacotes),['14 pk','10 pk']);assert.deepEqual(Array.from(d.itens,x=>x.quantidade),['84 pç','70 pç']);assert.equal(d.totais.find(x=>x.rotulo==='Pacotes registrados').valor,'24 pk');assert.equal(normalizeSharedDocument(JSON.parse(JSON.stringify(d))).itens[0].pacotes,'14 pk');}
 assert.equal(JSON.stringify(rows),before);
});
test('summary separates different pieces-per-packet without counting all packets in each row twice',()=>{
 const c=setup([row('a','Madeira',6,1),row('b','Madeira',7,2)]);const d=c.documentoCompartilhadoDados(button('resumo'));assert.deepEqual(Array.from(d.itens,x=>x.pacotes),['1 pk','1 pk']);assert.equal(d.totais.find(x=>x.rotulo==='Pacotes registrados').valor,'2 pk');
 const budget=c.documentoCompartilhadoDados(button('orcamento'));assert.equal(budget.itens.length,1);assert.equal(budget.itens[0].pacotes,'2 pk');assert.equal(budget.itens[0].quantidade,'13 pç');
});
test('multi-packet purchases, explicit legacy counts and mixed uncounted rows retain known counts only',()=>{
 const c=setup([row('a','A',12,2,{purchasePacketsV755:2,purchasePiecesPerPacketV755:6}),row('b','B',10,2,{pacotes:2}),row('c','C',8,1,{contadoComoPacote:false}),row('d','D',9,1,{purchasePacketsV755:2,purchasePiecesPerPacketV755:6}),row('e','E',5,1,{tipoMedida:'m3',pacotes:5})]);const d=c.documentoCompartilhadoDados(button('resumo'));assert.deepEqual(Array.from(d.itens,x=>x.pacotes),['2 pk','2 pk','','','']);assert.equal(d.totais.find(x=>x.rotulo==='Pacotes registrados').valor,'4 pk');
});
test('older documents and documents without packets remain readable without a fabricated count',()=>{
 const input={tipo:'resumo',nome:'Empresa',itens:[{produto:'Madeira',quantidade:'4 pç',volume:'1 m³'}],totais:[]};assert.equal(normalizeSharedDocument(input).itens[0].pacotes,'');const c=setup([row('a','A',6,1,{contadoComoPacote:false})]);const d=c.documentoCompartilhadoDados(button('resumo'));assert(!d.totais.some(x=>x.rotulo==='Pacotes registrados'));
});
test('the summary carries packets for every existing calculator destination without adding input work',()=>{
 const c=setup([row('a','A',6,1)]);for(const destination of ['carga','orcamento','estoque1','estoque2','transferencia','plaina']){c.destinoSelecionado=()=>destination;const d=c.documentoCompartilhadoDados(button('resumo'));assert.equal(d.destino,destination);assert.equal(d.itens[0].pacotes,'1 pk');}
 const events=[];c.document={addEventListener:(name,fn)=>events.push({name,fn})};vm.runInContext(readFileSync(new URL('../ui/document-share.js',import.meta.url),'utf8'),c);assert.deepEqual(events.map(x=>x.name),['click']);events[0].fn({target:{closest:()=>null}});
});

test('shared budget links allow undecided delivery and retain an explicit date without mutating the saved order',()=>{
 const c=setup([row('a','Madeira',2,1)]);c.window.__smCRM={budgetDeliveryDate(required){assert.notEqual(required,true);return '';}};
 assert.equal(c.documentoCompartilhadoDados(button('orcamento')).entrega,'a combinar');assert.equal(c.documentoCompartilhadoDados(button('pedido')).entrega,'a combinar');
 c.orcamentosGuardados[0].dataEntrega='2026-12-16';c.dataEntregaBR=value=>value==='2026-12-16'?'16/12/2026':'';assert.equal(c.documentoCompartilhadoDados(button('pedido')).entrega,'16/12/2026');assert.equal(c.orcamentosGuardados[0].dataEntrega,'2026-12-16');
 const shared=c.documentoCompartilhadoDados(button('orcamento'));assert.equal(normalizeSharedDocument(JSON.parse(JSON.stringify(shared))).entrega,'a combinar');
});
