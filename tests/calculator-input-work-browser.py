"""Real native input listeners keep digits intact before deferred derived-price work."""
from pathlib import Path
import json,re
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];raw=(root/'public/index.html').read_text();app=json.loads(re.search(r'const TEMPLATE\s*=\s*("(?:\\.|[^"\\])*")',raw)[1])
a=app.index('function calcPreviewBaseV710(){');b=app.index('// V351',a);base=app[a:b]
a=app.index("['largura','comprimento'].forEach(id=>$(id).addEventListener('input'");b=app.index('// Ao tocar nos campos',a);listeners=app[a:b]
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage']);page=browser.new_page(viewport={'width':390,'height':844});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 inputs={'largura':'','comprimento':'3','espessura':'5','quantidade':'1','precoM3':'2000','granelLargura':'','granelComprimento':'','granelAltura':'','volumeGranelV384':'','volumeFechadoV387':'','pacotesAdicionar':''}
 page.set_content('<section id="calculadora">'+''.join('<input type="text" id="'+k+'" value="'+v+'">' for k,v in inputs.items())+''.join('<input type="checkbox" id="'+k+'">' for k in ['chkEndireitamento','chkAplainamento','chkVerdeFechado'])+''.join('<span id="'+k+'"></span>' for k in ['labelPreview1','labelPreview2','previewVolume','previewTotal','previewValor','precoFechadoV387','precoGranelV384','opMadeiraVerdeFechado'])+'</section>')
 page.evaluate('''()=>{
 window.$=id=>document.getElementById(id);window.lotePacotesEmCurso=false;window.modoMedida='m3';window.servicosM3={};window.madeiras=[];window.priceCalls=[];window.inputCalls=[];
 window.volume=(l,e,c,q)=>l*e*c*q/10000;window.areaM2=(l,c,q)=>l*c*q/100;window.num4=n=>Number(n).toFixed(4).replace('.',',');window.num2=n=>Number(n).toFixed(2).replace('.',',');window.moeda=String;
 window.quantidadePacotesPrevia=()=>0;window.atualizarVolumeAntesLancamento=()=>{};window.lastroSelectedV828=()=>false;
 window.atualizarPrecoBitolaCalculadora=()=>{priceCalls.push($('largura').value);calcPreviewBaseV710()};
 }''')
 page.evaluate('()=>{'+base+'\n'+(root/'ui/calculator-input-work.js').read_text()+'\nfunction calcPreview(){calcPreviewBaseV710();}\n'+listeners+';window.calcPreviewBaseV710=calcPreviewBaseV710;window.cancelInput=cancelarCalculoEntradaV904;}')
 page.evaluate("document.getElementById('largura').addEventListener('input',()=>inputCalls.push({value:document.getElementById('largura').value,work:priceCalls.length}))")
 page.locator('#largura').press_sequentially('123',delay=5)
 assert page.locator('#largura').input_value()=='123'
 assert [r['value'] for r in page.evaluate('inputCalls')]==['1','12','123']
 assert all(r['work']==0 for r in page.evaluate('inputCalls')),page.evaluate('inputCalls')
 page.wait_for_function('priceCalls.length===1');assert page.evaluate('priceCalls')==['123']
 assert page.locator('#previewTotal').inner_text()=='0,1845 m³'
 page.locator('#largura').fill('37');page.evaluate('cancelInput()');page.wait_for_timeout(120)
 assert page.locator('#largura').input_value()=='37';assert page.evaluate('priceCalls.length')==1
 assert not errors,errors;browser.close()
print('PASS: native keys 1/12/123 stay intact, physical volume is current, one derived-price pass after typing, cancellation never clears the next measurement.')
