"""Six existing controls keep their positions; Unidade spans row three."""
from pathlib import Path
import json,re
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];raw=(root/'public/index.html').read_text();app=json.loads(re.search(r'const TEMPLATE\s*=\s*("(?:\\.|[^"\\])*")',raw)[1]);html=re.sub(r'<script\b[^>]*>.*?</script>','',app,flags=re.S)
a=app.index("const calcDockV492=document.createElement('div')");b=app.index('// V492 — início isolado',a);dock=app[a:b]
a=app.index('const calcToggleV498=');b=app.index('function medirCalcTopoV498',a);toggle=app[a:b]
ids=['modoM3','modoM2','btnModoLinearV291','btnModoGranelV384','btnModoM3FechadoV387','btnCubagemToras','btnModoUnidadeV911']
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 for width in [320,390,590,820]:
  page=browser.new_page(viewport={'width':width,'height':1000});page.route('**/*',lambda r:r.abort());page.set_content(html);page.evaluate("document.querySelectorAll('section.tab').forEach(el=>el.classList.remove('active'));document.getElementById('calculadora').classList.add('active')");page.add_script_tag(content=dock);page.add_script_tag(content="const calcPanelV498=document.getElementById('calcFerramentasV492');"+toggle);page.evaluate("document.getElementById('calcMenuToggleV498').click()")
  buttons=page.locator('#calcFerramentasV492 .modo-medida button');assert buttons.evaluate_all('(bs)=>bs.map(b=>b.id)')==ids
  boxes=buttons.evaluate_all('(bs)=>bs.map(b=>{const r=b.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width}})')
  assert all(abs(boxes[i]['y']-boxes[0]['y'])<1 for i in [1,2]),(width,boxes)
  assert all(abs(boxes[i]['y']-boxes[3]['y'])<1 for i in [4,5]),(width,boxes)
  assert boxes[3]['y']>boxes[0]['y'] and boxes[6]['y']>boxes[3]['y'],(width,boxes)
  assert abs(boxes[6]['x']-boxes[0]['x'])<1 and abs(boxes[6]['w']-(boxes[2]['x']+boxes[2]['w']-boxes[0]['x']))<2,(width,boxes)
  assert page.locator('#btnModoUnidadeV911').is_disabled();page.evaluate("document.getElementById('calcMenuToggleV498').click()");assert not page.locator('#btnModoUnidadeV911').is_visible();page.close()
 browser.close()
print('PASS: original 3+3 positions; Unidade spans third row at320/390/590/820px; pending launch disabled.')
