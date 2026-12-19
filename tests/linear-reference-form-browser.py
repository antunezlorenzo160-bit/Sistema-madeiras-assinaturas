import re,json
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
raw=(root/'public/index.html').read_text()
app=json.loads(re.search(r'const TEMPLATE\s*=\s*("(?:\\.|[^"\\])*")',raw)[1])
html=re.sub(r'<script\b[^>]*>[\s\S]*?</script>','',app,flags=re.I)
helper=(root/'public/linear-reference.mjs').read_text().replace('export ','')+'\n'+(root/'ui/linear-reference.js').read_text()
a=app.index('function cadRegraLinearAdicionarV381(');b=app.index("$('btnAddRegraLinearV381')",a)
script="const $=id=>document.getElementById(id);const moeda=n=>Number(n).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});\n"+helper+'\n'+app[a:b]
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 page=browser.new_page(viewport={'width':390,'height':844});page.route('https://**/*',lambda r:r.abort())
 page.set_content(html,wait_until='domcontentloaded');page.add_script_tag(content=script)
 page.evaluate("document.querySelectorAll('.tab').forEach(s=>s.classList.toggle('active',s.id==='cadastro'));document.getElementById('cadRegrasLinearBoxV381').style.display='block';cadRegraLinearAdicionarV381({});")
 row=page.locator('#cadRegrasLinearListaV381 .cad-regra-linear-v381').last
 assert row.locator('[data-width-cm]').is_visible()
 row.locator('[data-width-cm]').fill('10');row.locator('[data-width-wholesale]').fill('14');row.locator('[data-width-retail]').fill('15')
 assert row.locator('[data-add-width]').inner_text()=='+ Nova largura'
 assert row.locator('details').count()==0
 assert row.locator('.cad-linear-tipo-v381').is_visible()
 row.locator('.cad-linear-tipo-v381').fill('Espelho')
 assert row.locator('.cad-linear-encaixe-ativo').is_visible()
 assert row.locator('.cad-linear-friso-ativo').is_visible()
 row.locator('.cad-linear-encaixe-ativo').check()
 row.locator('.cad-linear-encaixe-pct').fill('5')
 row.locator('.cad-linear-friso-ativo').check()
 row.locator('.cad-linear-friso-pct').fill('7')
 assert not row.locator('.cad-linear-varejo-v381').is_visible()
 row.locator('[data-add-width]').click()
 assert row.locator('[data-width-cm]').count()==2
 row.locator('[data-width-cm]').last.fill('20');row.locator('[data-width-retail]').last.fill('30')
 assert row.locator('[data-ref=length]').count()==0
 saved=page.evaluate('linearReferenceReadV919(document.querySelector("#cadRegrasLinearListaV381 .cad-regra-linear-v381"))')
 assert saved['largurasLinearV921'][0]['retail']==15
 assert saved['largurasLinearV921'][1]['retail']==30
 assert row.locator('.cad-linear-encaixe-ativo').is_checked()
 assert row.locator('.cad-linear-encaixe-pct').input_value()=='5'
 page.evaluate('cadRegraLinearAdicionarV381({})')
 second=page.locator('#cadRegrasLinearListaV381 .cad-regra-linear-v381').last
 assert second.locator('.cad-linear-tipo-v381').is_visible()
 assert second.locator('.cad-linear-encaixe-ativo').is_visible()
 assert not second.locator('.cad-linear-encaixe-ativo').is_checked()
 assert not second.locator('.cad-linear-friso-ativo').is_checked()
 second.locator('.cad-linear-tipo-v381').fill('Ripa')
 second.locator('[data-width-wholesale]').fill('7');second.locator('[data-width-retail]').fill('8')
 rules=page.evaluate('cadRegrasLinearLerV381()')
 assert rules[0]['tipo']=='Espelho' and rules[0]['encaixeAtivo'] and rules[0]['encaixePercentual']==5
 assert rules[0]['frisoAtivo'] and rules[0]['frisoPercentual']==7 and len(rules[0]['largurasLinearV921'])==2
 assert rules[1]['tipo']=='Ripa' and not rules[1]['encaixeAtivo'] and not rules[1]['frisoAtivo']
 assert rules[1]['largurasLinearV921'] is None and rules[1]['referenciaLinearV919'] is None
 assert rules[1]['precoVarejo']==8 and rules[1]['precoAtacado']==7
 page.evaluate("document.querySelectorAll('.tab').forEach(s=>s.classList.toggle('active',s.id==='calculadora'));document.body.classList.add('modo-linear-real');document.getElementById('campoTipoLinear').style.display='block';window.modoMedida='linear';window.regraLinearSelecionadaV381=()=>cadRegrasLinearLerV381()[1];document.getElementById('largura').value='20';linearReferenceCalcV919();")
 assert page.locator('#linearStandardWidthV925').is_visible()
 assert page.locator('#largura').is_hidden()
 assert page.locator('#linearStandardWidthV925').input_value()=='Padrão'
 assert page.locator('#linearStandardWidthV925').get_attribute('readonly') is not None
 assert page.locator('#largura').input_value()=='20'
 assert page.locator('#linearRefCalcHintV919').is_hidden()
 assert not page.evaluate("document.body.classList.contains('linear-reference-active-v919')")
 page.screenshot(path='/tmp/linear-form-mobile.png',full_page=True)
 page.set_viewport_size({'width':1280,'height':900})
 assert page.locator('#linearStandardWidthV925').is_visible()
 page.evaluate("window.regraLinearSelecionadaV381=()=>cadRegrasLinearLerV381()[0];linearReferenceCalcV919();")
 assert page.locator('#linearStandardWidthV925').is_hidden()
 assert page.locator('#largura').is_visible() and page.locator('#largura').input_value()=='20'
 assert page.locator('#largura').get_attribute('type')=='number'
 page.evaluate("window.modoMedida='m3';document.body.classList.remove('modo-linear-real');linearReferenceCalcV919();")
 assert page.locator('#linearStandardWidthV925').is_hidden()
 assert page.locator('#largura').is_visible()
 print('PASS: mobile product name and services visible; width additions retain Espelho services, new Ripa saves optional blank width at 8 retail/7 wholesale and calculator width field shows Padrão; services stay independent')
 browser.close()
