import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import vm from 'node:vm';
import {applyHtmlTextSafetyV1020} from '../scripts/html-text-safety-build.mjs';
const require=createRequire(import.meta.url);
const JSDOM=process.env.SM_SELECT_JSDOM?require(process.env.SM_SELECT_JSDOM).JSDOM:null;
const source=readFileSync(new URL('../ui/html-text-safety.js',import.meta.url),'utf8');
const raw=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
const app=JSON.parse(raw.match(/const TEMPLATE\s*=\s*("(?:\\.|[^"\\])*")/)[1]);
const payloads=['<img src=x onerror="window.__injected=1">','</option><script>window.__injected=1</script>',`" autofocus onfocus="window.__injected=1`,'Lorenzo & filhos <Madeiras>','José “Venda”'];
function browser(){const dom=new JSDOM('<div id="history"></div><select id="users"></select><table><tbody id="tbUsuariosEmpresa"></tbody></table>',{runScripts:'outside-only'});dom.window.eval(source);return dom;}
test('build connects literal rendering at all three affected contexts and rejects a changed source',()=>{
 assert(app.includes('// HTML_TEXT_SAFETY_V1020'));
 assert.equal((app.match(/customerHistoryFallbackV1020\(corpo,o\)/g)||[]).length,2);
 assert(app.includes('localUserOptionsV1020(sel,us)'));
 assert(!app.includes('class="usuario-status ${u.status}"'));
 assert(!app.includes("'<strong>'+String(o.cliente||o.clienteBusca||'Cliente')+'</strong>'"));
 assert.equal(applyHtmlTextSafetyV1020(app),app);
 assert.throws(()=>applyHtmlTextSafetyV1020('<html></html>'),/anchor changed/);
});
for(const payload of payloads){
 test('customer fallback renders literal text: '+payload,{skip:!JSDOM},()=>{
  const dom=browser(),{window:w}=dom,host=w.document.getElementById('history');
  w.customerHistoryFallbackV1020(host,{cliente:payload});
  assert.equal(host.textContent,payload);assert.equal(host.children.length,1);assert.equal(host.firstElementChild.tagName,'STRONG');
  assert.equal(host.querySelector('img,script,input,iframe'),null);assert.equal(w.__injected,undefined);dom.window.close();
 });
 test('user label and identifier cannot create options or attributes: '+payload,{skip:!JSDOM},()=>{
  const dom=browser(),{window:w}=dom,select=w.document.getElementById('users');
  w.localUserOptionsV1020(select,[{id:payload,nome:payload,funcao:payload},{id:'normal',nome:'Normal',funcao:'Venda'}]);
  assert.equal(select.options.length,3);assert.equal(select.options[1].value,payload);assert.equal(select.options[1].textContent,payload+' — '+payload);
  select.value=payload;assert.equal(select.selectedIndex,1);
  assert.equal(select.querySelector('img,script,input,iframe'),null);assert.equal(select.querySelector('[onfocus],[onerror],[autofocus]'),null);
  w.localUserOptionsV1020(select,[]);assert.equal(select.options.length,1);assert.equal(select.value,'');dom.window.close();
 });
}
test('real user table renderer limits status classes and escapes stored names and ids',{skip:!JSDOM},()=>{
 const dom=browser(),w=dom.window,payload='ativo" onmouseover="window.__injected=1';
 const start=app.indexOf(" function render(){\n   const tb=$('tbUsuariosEmpresa')"),end=app.indexOf(" document.addEventListener('DOMContentLoaded'",start);
 assert(start>=0&&end>start);
 const ctx=dom.getInternalVMContext();Object.assign(w,{$:id=>w.document.getElementById(id),atualizarEmpresaAtual(){},empresa:()=>({id:'company'}),usuariosEmpresa:()=>[{id:payload,nome:payload,email:'a@example.test',funcao:payload,status:payload}],esc:value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))});
 vm.runInContext(app.slice(start,end)+'\nrender();',ctx);
 const table=w.document.getElementById('tbUsuariosEmpresa');assert.equal(table.querySelector('[onmouseover]'),null);assert.equal(table.querySelector('.usuario-status').className,'usuario-status bloqueado');
 assert.equal(table.querySelector('td').textContent,payload);assert.equal(table.querySelector('[data-id]').dataset.id,payload);dom.window.close();
});

test('all six stock PDF titles stay data when names contain apostrophes or markup',{skip:!JSDOM},()=>{
 const dom=browser(),w=dom.window,ctx=dom.getInternalVMContext();
 const titles=[...app.matchAll(/data-html-safe-pdf="[^"\n]*" onclick="gerarPdfBloco\(this\.closest\('\.planilha-especie'\),this\.dataset\.htmlSafePdf\)"/g)];
 assert.equal(titles.length,6);
 const payload=`Madeira d'água');window.__injected=1;// <img src=x onerror=alert(1)>`;
 Object.assign(w,{nomeEstoque:'Estoque 1',g:{nome:payload},especie:payload,tituloCompleto:payload,esp:payload,tituloProduto:payload,larguraAtiva:12,espAtiva:{espessura:5},numCm:v=>String(v),esc:value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))});
 for(const [attributes] of titles){
  vm.runInContext('globalThis.testMarkup=`<article class="planilha-especie"><button '+attributes+'>PDF</button></article>`;',ctx);
  const host=w.document.createElement('div');host.innerHTML=w.testMarkup;
  let received;w.gerarPdfBloco=(block,title)=>{received={block,title};};
  const button=host.querySelector('button');new w.Function('event',button.getAttribute('onclick')).call(button,new w.Event('click'));
  assert.equal(received.block,host.firstElementChild);assert(received.title.includes(payload));assert.equal(w.__injected,undefined);
  assert.equal(host.querySelector('img,script'),null);assert.equal(host.querySelector('[onerror]'),null);
 }
 dom.window.close();
});
