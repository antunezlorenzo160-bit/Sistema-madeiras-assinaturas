"""Actual built catalog form + handlers, synthetic guarded persistence only."""
from pathlib import Path
import json,re
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];raw=(root/'public/index.html').read_text();app=json.loads(re.search(r'const TEMPLATE\s*=\s*("(?:\\.|[^"\\])*")',raw)[1])
def part(a,b):
 start=app.index(a);return app[start:app.index(b,start+len(a))]
html=re.sub(r'<script\b[^>]*>.*?</script>','',app,flags=re.S)
logic=(root/'public/unit-wood.mjs').read_text().replace('export ','')+'\n'+(root/'ui/unit-wood.js').read_text()+'\n'+part('function aplicarTipoCadastro(tipo){',"$('btnAddRegraM2V326')")+'\n'+part('function limparCadastro(manterTipo=true){','async function excluirMadeira(')+'\n'+part("$('btnSalvarMadeira').addEventListener('click',async()=>{", "$('btnCancelarEdicao')")+'\n'+part('function normalizarMadeiras(lista){','madeiras=normalizarMadeiras(madeiras);')
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 for width in [320,390,820]:
  page=browser.new_page(viewport={'width':width,'height':1000});page.route('**/*',lambda r:r.abort());page.set_content(html);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.evaluate("document.body.replaceChildren(document.getElementById('cadastro'));document.getElementById('cadastro').classList.add('active')")
  page.evaluate('''()=>{
   window.$=id=>document.getElementById(id);window.madeiras=[];window.cadastroTipo='m3';window.queued=[];window.alerts=[];window.denied=false;
   window.alert=m=>alerts.push(m);window.save=()=>{};window.renderAll=()=>unitWoodRenderV910();window.moeda=n=>Number(n).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
   window.excluirMadeira=id=>{madeiras=madeiras.filter(r=>r.id!==id);unitWoodRenderV910()};window.guardarCadastroOfflineV457=(id,obj,modo)=>{if(denied)return false;queued.push(structuredClone({id,obj,modo}));return true};
   window.cadBitolasPreencher=()=>{};window.definirControleComprimentosAtivo=()=>{};window.m3GeneralTypes=()=>[];window.atualizarStatusControleLargurasV353=()=>{};window.atualizarStatusControleComprimentosV370=()=>{};window.__smRolarConteudo=()=>{};
  }''')
  page.add_script_tag(content=logic+'\nwindow.unitWoodRenderV910=unitWoodRenderV910;window.unitWoodDraftV910=unitWoodDraftV910;aplicarTipoCadastro("unidade");')
  assert page.locator('#cadUnidadeCamposV910').is_visible();assert page.locator('#cadPrecoUnico').is_visible();assert not page.locator('#cadBitolasBox').is_visible();assert page.locator('#labelCadPreco').inner_text()=='Preço por unidade (R$)'
  # Keep the fixture independent of HTTPS UUID availability on set_content.
  page.evaluate("window.testCounter=0;crypto.randomUUID=()=> 'unit-fixture-'+(++testCounter)")
  def fill(grade,price,stock):
   for id,value in {'nomeMadeira':'Eucalipto','cadUnidadeProdutoV910':'Palanque','cadUnidadeBitolaV910':'10 × 10 cm × 2,20 m','cadPrecoM3':price,'cadEstoque':stock,'cadMinimo':'2'}.items():page.locator('#'+id).fill(value)
   page.locator('#cadUnidadeQualidadeV910').select_option(grade)
  fill('1ª','30','10');page.locator('#btnSalvarMadeira').click();assert page.evaluate('madeiras.length')==1
  fill('2ª','22','5');page.locator('#btnSalvarMadeira').click();assert page.evaluate('madeiras.length')==2
  assert page.evaluate('madeiras.map(r=>[r.qualidade,r.preco,r.estoque])')==[['1ª',30,10],['2ª',22,5]]
  fill('1ª','30','10');page.locator('#btnSalvarMadeira').click();assert page.evaluate('madeiras.length')==2;assert 'já estão cadastrados' in page.evaluate('alerts.at(-1)')
  page.locator('#tbCadastroUnidadeV910 tr').first.get_by_role('button',name='Editar',exact=True).click();assert page.locator('#cadUnidadeBitolaV910').input_value()=='10 × 10 cm × 2,20 m';page.locator('#cadPrecoM3').fill('35');page.locator('#btnSalvarMadeira').click();assert page.evaluate('madeiras[0].preco')==35;assert page.evaluate('madeiras[1].preco')==22
  page.evaluate('madeiras=normalizarMadeiras(JSON.parse(JSON.stringify(madeiras)))');assert page.evaluate('madeiras.every(r=>r.tipoCadastro==="unidade"&&r.bitolaUnidadeV910)')
  before=page.evaluate('JSON.stringify(madeiras)');page.evaluate('denied=true');fill('1ª','9','2');page.locator('#cadUnidadeBitolaV910').fill('8 × 8 cm');page.locator('#btnSalvarMadeira').click();assert page.evaluate('JSON.stringify(madeiras)')==before
  page.evaluate('aplicarTipoCadastro("m3")');assert not page.locator('#cadUnidadeCamposV910').is_visible();assert not page.locator('#painelCadastroUnidadeV910').is_visible();assert page.locator('#cadBitolasBox').is_visible()
  assert not errors,errors;page.close()
 browser.close()
print('PASS: actual catalog form at320/390/820px; 1ª/2ª distinct price/stock, duplicate rejection, edit/reload, denied persistence preserves records, legacy mode restored.')
