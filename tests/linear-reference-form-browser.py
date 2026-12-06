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
 assert row.locator('[data-ref=width]').is_visible()
 row.locator('[data-ref=width]').fill('10');row.locator('[data-ref=length]').fill('1');row.locator('[data-ref=retail]').fill('15')
 assert '15,00' in row.locator('[data-ref-status]').inner_text()
 page.screenshot(path='/tmp/linear-form-mobile.png',full_page=True)
 print('PASS: rendered served catalog form at 390px with visible reference width and 15/m calculated rate')
 browser.close()
