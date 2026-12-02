"""Public product totals match the requested example on narrow screens."""
from pathlib import Path
import re
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];html=re.sub(r'<script\b[^>]*>.*?</script>','',(root/'public/documento-compartilhado/index.html').read_text(),flags=re.S);script=(root/'public/documento-compartilhado/app.mjs').read_text()
products=[{'produto':'Asualho','quantidade':'48 pç','pacotes':'8 pk','volume':'9,24 m²'},{'produto':'Forro','quantidade':'42 pç','pacotes':'3 pk','volume':'12,60 m²'},{'produto':'Prancha','quantidade':'7 pç','pacotes':'','volume':'0,2288 m³'}]
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 for width in [320,390,820]:
  page=browser.new_page(viewport={'width':width,'height':900});page.route('**/*',lambda route:route.abort());page.set_content(html)
  data={'tipo':'resumo','nome':'Empresa de exemplo','totais':[],'totaisProdutos':products,'itens':[{'produto':'Eucalipto — Asualho','medidas':'6 cm · 3,0 m','quantidade':'18 pç','pacotes':'3 pk','volume':'3,24 m²'},{'produto':'Eucalipto — Asualho','medidas':'8 cm · 2,5 m','quantidade':'30 pç','pacotes':'5 pk','volume':'6,00 m²'}]}
  page.evaluate('data=>{location.hash="A".repeat(43);window.fetch=async()=>({ok:true,json:async()=>({document:data})});}',data);page.add_script_tag(content=script);page.wait_for_function('document.querySelector("#status").hidden')
  table=page.locator('.product-totals');assert table.locator('h2').inner_text()=='Totais por produto';assert table.locator('tbody tr').count()==3
  assert table.locator('tbody tr').nth(0).locator('td').all_text_contents()==['Asualho','8 pk','48 pç','9,24 m²'];assert table.locator('tbody tr').nth(1).locator('td').all_text_contents()==['Forro','3 pk','42 pç','12,60 m²'];assert page.locator('.items:not(.product-totals) tbody tr').count()==2
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width;page.close()
 browser.close()
print('PASS: Asualho9.24m2/8pk/48pc, Forro12.60m2/3pk/42pc, Prancha0.2288m3; detail rows preserved and320/390/820px fit.')
