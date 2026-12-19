"""Public shared pages show packet counts safely and fit mobile widths."""
from pathlib import Path
import json,re
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];html=(root/'public/documento-compartilhado/index.html').read_text();html=re.sub(r'<script\b[^>]*>.*?</script>','',html,flags=re.S);script=(root/'public/documento-compartilhado/app.mjs').read_text()
def document(kind,packets=True):
 return {'tipo':kind,'nome':'Empresa fictícia','itens':[{'produto':'Eucalipto — Assoalho','medidas':'6 cm · 3,0 m','quantidade':'84 pç','pacotes':'14 pk' if packets else '', 'volume':'15,12 m²','valor':'R$ 1.512,00','servicos':'Aplainamento +10%','valorComServicos':'R$ 1.663,20'},{'produto':'Pinus — Forro','medidas':'10 cm · 3,0 m','quantidade':'70 pç','pacotes':'10 pk' if packets else '', 'volume':'21,00 m²','valor':'R$ 2.100,00'}],'totais':[{'rotulo':'Pacotes registrados','valor':'24 pk'}] if packets else []}
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 for width in [320,390,820]:
  for kind in ['resumo','orcamento','pedido']:
   page=browser.new_page(viewport={'width':width,'height':900});page.route('**/*',lambda route:route.abort());page.set_content(html)
   data=document(kind);page.evaluate('data=>{location.hash="A".repeat(43);window.fetch=async()=>({ok:true,json:async()=>({document:data})});}',data);page.add_script_tag(content=script);page.wait_for_function('document.querySelector("#status").hidden')
   assert page.locator('th').all_text_contents()[1]=='Pk'
   assert page.locator('.packet-count').all_text_contents()==['14 pk','10 pk']
   assert '84 pç' in page.locator('tbody').inner_text();assert '15,12 m²' in page.locator('tbody').inner_text()
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(width,kind,page.evaluate('document.documentElement.scrollWidth'))
   page.close()
 # Old snapshots remain usable without a blank invented packet column, and text is not interpreted as markup.
 page=browser.new_page();page.set_content(html);data=document('resumo',False);data['itens'][0]['produto']='<img src=x onerror=alert(1)>'
 page.evaluate('data=>{location.hash="B".repeat(43);window.fetch=async()=>({ok:true,json:async()=>({document:data})});}',data);page.add_script_tag(content=script);page.wait_for_function('document.querySelector("#status").hidden');assert 'Pk' not in page.locator('th').all_text_contents();assert page.locator('img').count()==0
 browser.close()
print('PASS: summary/budget/order public links show packets and unchanged pieces/volume at320/390/820px; old snapshots and untrusted text remain safe.')
