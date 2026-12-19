"""Actual unit mode UI and native input listeners; no Firebase or real records."""
from pathlib import Path
import re,json
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];raw=(root/'public/index.html').read_text();app=json.loads(re.search(r'const TEMPLATE\s*=\s*("(?:\\.|[^"\\])*")',raw)[1]);html=re.sub(r'<script\b[^>]*>.*?</script>','',app,flags=re.S)
def part(a,b):
 i=app.index(a);return app[i:app.index(b,i+len(a))]
logic=(root/'public/unit-calculator.mjs').read_text().replace('export ','')+'\n'+(root/'ui/unit-calculator.js').read_text()+'\n'+(root/'ui/calculator-input-work.js').read_text()+'\n'+part('function normalizarMadeiras(lista){','madeiras=normalizarMadeiras(madeiras);')+'\n'+part("let assinaturaSelectCalc='';",'function preencherTiposLinearV381(){')+'\n'+part('function aplicarModoMedida(){','function atualizarPainelPacotes(){')+'\n'+part("['largura','comprimento'].forEach(id=>$(id).addEventListener('input'",'function limparMedidasGranel(){')+'\n'+part("$('calcMadeira').addEventListener('change'",'// Fluxo rápido no teclado:')+'\n'+part("$('btnModoUnidadeV911').addEventListener", "$('modoM3').addEventListener")
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 for width in [320,390,820]:
  page=browser.new_page(viewport={'width':width,'height':1000});page.route('**/*',lambda r:r.abort());page.set_content(html);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.evaluate('''()=>{
   document.querySelectorAll('section.tab').forEach(el=>el.classList.remove('active'));document.getElementById('calculadora').classList.add('active');window.$=id=>document.getElementById(id);
   window.modoMedida='m3';window.lotePacotesEmCurso=false;window.estoqueTipo='m3';window.destinoAtual='orcamento';window.estoqueCargaAtual='estoque1';window.contadorPacotesLigado=false;window.orcamento=[];window.lancamentos=[];
   window.madeiras=[{id:'unit1',nome:'Eucalipto — Palanque — 10 × 10 cm × 2,20 m — 1ª',tipoCadastro:'unidade',especie:'Eucalipto',produto:'Palanque',bitolaUnidadeV910:'10 × 10 cm × 2,20 m',qualidade:'1ª',preco:30},{id:'unit2',nome:'Eucalipto — Palanque — 10 × 10 cm × 2,20 m — 2ª',tipoCadastro:'unidade',especie:'Eucalipto',produto:'Palanque',bitolaUnidadeV910:'10 × 10 cm × 2,20 m',qualidade:'2ª',preco:22},{id:'old',nome:'Madeira m³',tipoCadastro:'m3'}];
   window.destinoSelecionado=()=>destinoAtual;window.fonteResumoAtual=()=>orcamento;window.moeda=n=>Number(n).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});window.__v456Local={setItem(){}};
   for(const name of ['atualizarDisponibilidadePlaina','atualizarPainelPacotes','renderLancamentos','atualizarControleMadeiraVerde','posicionarQuantidadeLinear','atualizarPrecoBitolaCalculadora','preencherTiposLinearV381'])window[name]=()=>{};
   window.calcPreview=()=>unitCalcPreviewV912();window.calcPreviewBaseV710=()=>unitCalcPreviewV912();
  }''');page.add_script_tag(content=logic)
  page.locator('#btnModoUnidadeV911').click();assert page.evaluate('modoMedida')=='unidade';page.locator('#calcMadeira').select_option('unit1')
  assert not page.locator('#campoEspessura').is_visible();assert not page.locator('#comprimento').is_visible();assert not page.locator('#largura').is_visible();assert page.locator('#quantidade').is_visible();assert page.locator('#btnLancar').inner_text()=='Lançar unidades'
  page.locator('#quantidade').fill('');page.locator('#quantidade').press_sequentially('123',delay=5);assert page.locator('#quantidade').input_value()=='123';assert page.locator('#previewTotal').inner_text()=='123 un.';assert '3.690,00' in page.locator('#previewValor').inner_text()
  page.locator('#calcMadeira').select_option('unit2');page.locator('#quantidade').fill('3');assert '66,00' in page.locator('#previewValor').inner_text();assert 'Qualidade 2ª' in page.locator('#unitCalcDetailsV912').inner_text()
  page.evaluate("modoMedida='m3';aplicarModoMedida()");assert not page.evaluate("document.body.classList.contains('calc-unit-v912')");assert page.locator('#largura').is_visible();assert not errors,errors;page.close()
 browser.close()
print('PASS: actual mode/form/native typing 320/390/820px; 123 units×30=3690; 3 units of2ª×22=66; bitola/grade shown and legacy mode restored.')
