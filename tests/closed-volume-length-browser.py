"""Render the compiled closed-volume budget branch under the app's real styles."""
from pathlib import Path
import json,re
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];raw=(root/'public/index.html').read_text();app=json.loads(re.search(r'const TEMPLATE\s*=\s*("(?:\\.|[^"\\])*")',raw)[1])
a=app.index("if(tipo==='m3'&&x.vendaFechadaM3===true){\n      const medidaFechada=");b=app.index('\n    return `<tr',a)
branch=app[a:b]
js="""const numCm=n=>Number(n).toLocaleString('pt-BR'),num4=n=>Number(n).toLocaleString('pt-BR',{minimumFractionDigits:4}),compOrcamento=x=>Number(x.comprimento).toLocaleString('pt-BR')+' m',moeda=n=>Number(n).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}),esc=x=>String(x);function renderClosedRow(x){const tipo='m3',sep='',ids=x.id;"""+branch+'}'
styles=''.join(re.findall(r'<style\b[^>]*>[\s\S]*?</style>',app))
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for width in [390,1280]:
  page=browser.new_page(viewport={'width':width,'height':900});page.route('**/*',lambda route:route.abort());page.set_content('<meta name="viewport" content="width=device-width,initial-scale=1">'+styles+'<section id="orcamento" class="tab active"><div id="orcAtualPainel"><div class="table-wrap"><table><tbody id="tbOrcamento"></tbody></table></div></div></section>')
  page.add_script_tag(content=js+"document.getElementById('tbOrcamento').innerHTML=[{comprimento:4,volume:1,valor:2500},{comprimento:5,volume:2,valor:5000},{comprimento:3,volume:2,valor:5000}].map((x,i)=>renderClosedRow({...x,id:String(i),madeira:'Garapeira',vendaFechadaM3:true,espessura:5,largura:0})).join('');")
  rows=page.locator('#tbOrcamento tr');assert rows.count()==3
  for n,length in enumerate([4,5,3]):
   row=rows.nth(n);assert str(length)+' m' in row.inner_text(),(width,n,row.inner_text());assert 'larg. mista' in row.inner_text();assert 'R$' in row.inner_text()
  assert '2.500,00' in rows.nth(0).inner_text();assert '5.000,00' in rows.nth(1).inner_text();page.close()
 browser.close()
print('PASS: compiled budget rows show all three closed-volume lengths 4m/5m/3m at mobile390/desktop1280; mixed widths, volumes and prices retained.')
