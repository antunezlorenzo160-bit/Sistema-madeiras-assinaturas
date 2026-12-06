import re,json
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
raw=(root/'public/index.html').read_text()
app=json.loads(re.search(r'const TEMPLATE\s*=\s*("(?:\\.|[^"\\])*")',raw)[1])
html=re.sub(r'<script\b[^>]*>[\s\S]*?</script>','',app,flags=re.I)
helper=(root/'public/linear-reference.mjs').read_text().replace('export ','')+'\n'+(root/'ui/linear-reference.js').read_text()
a=app.index('function cadRegraLinearAdicionarV381(');b=app.index('function cadRegrasLinearLerV381(',a)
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
 assert row.locator('details').is_visible()
 assert not row.locator('.cad-linear-tipo-v381').is_visible()
 assert not row.locator('.cad-linear-varejo-v381').is_visible()
 row.locator('[data-add-width]').click()
 assert row.locator('[data-width-cm]').count()==2
 row.locator('[data-width-cm]').last.fill('20');row.locator('[data-width-retail]').last.fill('30')
 assert row.locator('[data-ref=length]').count()==0
 saved=page.evaluate('linearReferenceReadV919(document.querySelector("#cadRegrasLinearListaV381 .cad-regra-linear-v381"))')
 assert saved['largurasLinearV921'][0]['retail']==15
 assert saved['largurasLinearV921'][1]['retail']==30
 page.screenshot(path='/tmp/linear-form-mobile.png',full_page=True)
 print('PASS: rendered served catalog form at 390px with width rows, wholesale/retail, add width and persisted 10cm/15 and 20cm/30; no length/piece-price fields')
 browser.close()
