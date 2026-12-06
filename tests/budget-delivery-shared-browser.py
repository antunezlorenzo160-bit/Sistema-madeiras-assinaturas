"""Shared quote display on mobile/desktop; no actual company or API data."""
from pathlib import Path
import re
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];html=re.sub(r'<script\b[^>]*>.*?</script>','',(root/'public/documento-compartilhado/index.html').read_text(),flags=re.S);script=(root/'public/documento-compartilhado/app.mjs').read_text()
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for width in [390,1280]:
  for kind,date,expected in [('orcamento','','Entrega: a combinar'),('orcamento-salvo','16/12/2026','Entrega: 16/12/2026'),('pedido','a combinar','Entrega: a combinar'),('resumo','',None)]:
   page=browser.new_page(viewport={'width':width,'height':900});page.route('**/*',lambda route:route.abort());page.set_content(html)
   data={'tipo':kind,'nome':'Madeireira teste','cliente':'Cliente teste','entrega':date,'totais':[{'rotulo':'Total','valor':'R$ 12.500,00'}],'totaisProdutos':[],'itens':[{'produto':'Garapeira','medidas':'5 cm · 5 m','quantidade':'Volume fechado','volume':'5,0000 m³','valor':'R$ 12.500,00'}]}
   page.evaluate('data=>{location.hash="A".repeat(43);window.fetch=async()=>({ok:true,json:async()=>({document:data})});}',data);page.add_script_tag(content=script);page.wait_for_function('document.querySelector("#status").hidden')
   lines=page.locator('#info p').all_text_contents();assert (expected in lines) if expected else not any(text.startswith('Entrega:') for text in lines)
   assert page.locator('.items tbody tr').count()==1;assert '12.500,00' in page.locator('.totals').inner_text();assert page.evaluate('document.documentElement.scrollWidth<=innerWidth');page.close()
 browser.close()
print('PASS: shared quotes display delivery to be agreed when blank, retain explicit dates, summaries unchanged, totals preserved at mobile390/desktop1280')
