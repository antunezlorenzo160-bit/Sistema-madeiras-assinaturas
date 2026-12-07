"""Generate real PDFs from the trip document with fake physical loads, no Firebase."""
from pathlib import Path
import subprocess,tempfile,re
from playwright.sync_api import sync_playwright
import fitz
root=Path(__file__).resolve().parents[1]
script="""import {sharedTripDocument} from './public/shared-trips.mjs';const loads=[{customer:'Cliente A',physicalM3:1.12,items:Array.from({length:50},()=>({madeira:'Garrote',quantidade:1,espessura:2.8,largura:20,comprimento:4,physicalM3:.0224})),costCents:987654321},{customer:'Cliente B',physicalM3:4.928,items:Array.from({length:220},(_,i)=>({madeira:'Cedrinho',quantidade:1,espessura:4,largura:10,comprimento:i+1,physicalM3:.0224}))}];const header='<section class="v421-empresa-documento"><div class="v421-empresa-cab"><div class="v421-empresa-bloco"><div class="v421-empresa-nome">Madeireira teste</div><div class="v421-empresa-linha">Cidade teste / SC · (49) 99999-0000</div></div></div></section>';console.log(sharedTripDocument({trip:{date:'2026-12-06',destination:'Chapecó e região',truck:'ABC1D23',driver:'Motorista teste'},loads},{companyHtml:header}));"""
html=subprocess.check_output(['node','--input-type=module','-e',script],cwd=root,text=True)
with sync_playwright() as p,tempfile.TemporaryDirectory() as temp:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);page=browser.new_page();page.route('**/*',lambda route:route.abort());page.set_content(html);page.emulate_media(media='print');planned=page.locator('.trip-page').count();assert planned>=3
 assert page.locator('tbody tr').count()==221;assert '50' in page.locator('tbody tr').first.inner_text();assert page.locator('.trip-columns').first.evaluate('e=>getComputedStyle(e).gridTemplateColumns.split(" ").length')==2
 for paper in ['A4','Letter']:
  pdf=page.pdf(format=paper,print_background=True,prefer_css_page_size=paper=='A4');doc=fitz.open(stream=pdf,filetype='pdf');text='\n'.join(pg.get_text() for pg in doc);assert len(doc)==planned,(paper,len(doc),planned)
  for expected in ['Madeireira teste','Romaneio geral da viagem','Cliente A','Cliente B','Garrote','Cedrinho','6,0480','220','Página 1 de']:
   assert expected.lower() in text.lower(),(paper,expected)
  assert '987654321' not in text;assert 'R$' not in text
  for pg in doc:
   for word in pg.get_text('words'):
    assert word[0]>=0 and word[2]<=pg.rect.width+1 and word[1]>=0 and word[3]<=pg.rect.height+1,(paper,word)
 browser.close()
print('PASS: real Chromium PDFs A4/Letter, 221 aggregated measurement rows, 3+ compact pages, both clients, company header, 6.048m3 total, last length220 and no private costs; all text inside page.')
