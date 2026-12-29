import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {applyInterfacePolishV1041} from '../scripts/interface-polish-build.mjs';
import {sinksOf} from '../scripts/lib/html-security-audit.mjs';

const feedback=readFileSync(new URL('../ui/interface-feedback.js',import.meta.url),'utf8');
test('wheel blurs focused wood prices without cancelling page scrolling or emitting value changes',()=>{
 const s=setup();try{
  const doc=s.dom.window.document,section=doc.createElement('section');section.id='cadastro';doc.body.append(section);
  for(const attributes of [{id:'cadPrecoM3'},{id:'cadBaseVarejoM3'},{class:'cad-bitola-varejo'},{class:'cad-m2-atacado-v326'},{'data-width-retail':''},{id:'cadGranelVarejoV383'}]){
   const input=doc.createElement('input');input.type='number';input.value='100';for(const[k,v]of Object.entries(attributes))input.setAttribute(k,v);section.append(input);
   let changes=0;input.addEventListener('input',()=>changes++);input.addEventListener('change',()=>changes++);input.focus();
   const event=new s.dom.window.WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY:400});input.dispatchEvent(event);
   assert.notEqual(doc.activeElement,input);assert.equal(input.value,'100');assert.equal(changes,0);assert.equal(event.defaultPrevented,false);
   input.focus();input.value='123.45';input.dispatchEvent(new s.dom.window.Event('input',{bubbles:true}));assert.equal(input.value,'123.45');assert.equal(doc.activeElement,input);
  }
 }finally{s.dom.window.close();}
});
test('wheel leaves dimensions, text prices, readonly prices and fields outside wood registration focused',()=>{
 const s=setup();try{
  const doc=s.dom.window.document;doc.body.insertAdjacentHTML('beforeend','<section id="cadastro"><input id="cadEstoque" type="number"><input id="cadPrecoM3" type="number" readonly><input data-width-retail type="text"></section><input id="outside" type="number">');
  for(const input of doc.querySelectorAll('input')){input.focus();input.dispatchEvent(new s.dom.window.WheelEvent('wheel',{bubbles:true}));assert.equal(doc.activeElement,input);}
 }finally{s.dom.window.close();}
});
function setup(options={}){
 const dom=new JSDOM('<div class="row-actions"><button id="btnSalvarMadeira">Salvar madeira</button></div><input id="editId"><input id="nomeMadeira" value="Teste Codex — retorno">');
 const rows=[{id:'anterior',nome:'Teste Muse'}],queue=[];let writes=0;
 const context=vm.createContext({document:dom.window.document,Date,
  COL:{madeiras:'madeiras'},madeiras:rows,offlineOps:()=>queue,
  conexaoOnline:()=>options.online!==false,
  guardarCadastroOfflineV457(id,data){if(options.rejectLocal)return false;queue.push({nome:'madeiras',id,data});return true;},
  async gravarDoc(){writes++;if(options.write)await options.write();},
  save(){if(options.renderError)throw Error('local update failed');},
  limparCadastro(){dom.window.document.getElementById('nomeMadeira').value='';},renderAll(){}
 });
 vm.runInContext(feedback,context);
 const obj={id:'novo',nome:'Teste Codex — retorno'};
 return {dom,rows,queue,context,obj,writes:()=>writes,
  save:()=>context.salvarMadeiraComRetornoV1041(obj,''),
  status:()=>dom.window.document.getElementById('cadastroStatusV1041'),
  button:()=>dom.window.document.getElementById('btnSalvarMadeira')};
}
test('save exposes pending state, blocks repeated write and reports success only after persistence',async()=>{
 let release;const gate=new Promise(resolve=>release=resolve);const s=setup({write:()=>gate});
 try{
  const pending=s.save();assert.equal(s.button().disabled,true);assert.equal(s.button().getAttribute('aria-busy'),'true');
  assert.match(s.status().textContent,/Salvando/);assert.equal(s.rows.length,1);
  await s.save();assert.equal(s.writes(),1);release();await pending;
  assert.equal(s.rows.length,2);assert.deepEqual(s.rows[0],{id:'anterior',nome:'Teste Muse'});
  assert.equal(s.button().disabled,false);assert.equal(s.button().textContent,'Salvar madeira');
  assert.equal(s.status().dataset.state,'success');assert.equal(s.status().getAttribute('role'),'status');
 }finally{s.dom.window.close();}
});
test('failed remote save preserves entered fields and previous records, restores button and reports error',async()=>{
 const s=setup({write:()=>Promise.reject(Error('permission-denied'))});try{
  await s.save();assert.equal(s.rows.length,1);assert.equal(s.dom.window.document.getElementById('nomeMadeira').value,'Teste Codex — retorno');
  assert.equal(s.status().dataset.state,'error');assert.equal(s.button().disabled,false);assert.equal(s.button().hasAttribute('aria-busy'),false);
 }finally{s.dom.window.close();}
});
test('offline queue is reported as pending synchronization, without a remote write',async()=>{
 const s=setup({online:false});try{await s.save();assert.equal(s.writes(),0);assert.equal(s.queue.length,1);assert.match(s.status().textContent,/aguardando sincronização/);}finally{s.dom.window.close();}
});
test('local storage rejection keeps fields and never reports successful save',async()=>{
 const s=setup({online:false,rejectLocal:true});try{await s.save();assert.equal(s.rows.length,1);assert.equal(s.queue.length,0);assert.equal(s.status().dataset.state,'error');assert.equal(s.button().disabled,false);}finally{s.dom.window.close();}
});
test('repaint failure after persistence retains identity and tells user not to repeat creation',async()=>{
 const s=setup({renderError:true});try{await s.save();assert.equal(s.writes(),1);assert.equal(s.dom.window.document.getElementById('editId').value,'novo');assert.match(s.status().textContent,/foi gravada.*Reabra/);}finally{s.dom.window.close();}
});
test('menu resolves one actual destination for shared sections',()=>{
 const s=setup();try{
  for(const [tela,subaba,historico,destino]of [['estoque','',true,'movimentacoes'],['estoque','',false,'estoque'],['orcamento','atual',false,'orcamento'],['orcamento','guardados',false,'pedidos'],['orcamento','carregamentos',false,'carregamentos'],['cadastro','',false,'madeiras']])assert.equal(s.context.destinoMenuV1041(tela,subaba,historico),destino);
 }finally{s.dom.window.close();}
});
test('build injects the actual save helper once, preserves all existing HTML sinks and is idempotent',()=>{
 const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
 const start=html.indexOf('const TEMPLATE=')+'const TEMPLATE='.length;
 let end=start+1;for(;end<html.length;end++){if(html[end]==='\\'){end++;continue;}if(html[end]==='"'){end++;break;}}
 const app=JSON.parse(html.slice(start,end));
 assert.match(app,/await salvarMadeiraComRetornoV1041\(obj,id\)/);
 assert.equal(app.split('// INTERFACE_POLISH_V1041').length,2);
 assert.equal(applyInterfacePolishV1041(app),app);
 const reviewed=JSON.parse(readFileSync(new URL('../docs/reviews/pr12-a6-sink-review.json',import.meta.url),'utf8'));
 const known=new Set(Object.values(reviewed).map(row=>row.sha256));
 for(const sink of sinksOf(html))assert(known.has(sink.sha256),'No unreviewed HTML sink: '+sink.id);
});
