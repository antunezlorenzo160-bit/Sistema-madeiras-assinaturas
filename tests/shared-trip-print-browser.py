"""Generate real PDFs from the trip document with fake physical loads, no Firebase."""
from pathlib import Path
import subprocess,tempfile,re,json
from playwright.sync_api import sync_playwright
import fitz
root=Path(__file__).resolve().parents[1]
script="""import {sharedTripDocument} from './public/shared-trips.mjs';const loads=[{customer:'Cliente A',physicalM3:1.12,items:Array.from({length:50},()=>({madeira:'Garrote',quantidade:1,espessura:2.8,largura:20,comprimento:4,physicalM3:.0224})),costCents:987654321},{customer:'Cliente B',physicalM3:4.928,items:Array.from({length:220},(_,i)=>({madeira:'Cedrinho',quantidade:1,espessura:4,largura:10,comprimento:i+1,physicalM3:.0224}))}];const header='<section class="v421-empresa-documento"><div class="v421-empresa-cab"><div class="v421-empresa-bloco"><div class="v421-empresa-nome">Madeireira teste</div><div class="v421-empresa-linha">Cidade teste / SC · (49) 99999-0000</div></div></div></section>';console.log(sharedTripDocument({trip:{date:'2026-12-06',destination:'Chapecó e região',truck:'ABC1D23',driver:'Motorista teste'},loads},{companyHtml:header}));"""
html=subprocess.check_output(['node','--input-type=module','-e',script],cwd=root,text=True)
with sync_playwright() as p,tempfile.TemporaryDirectory() as temp:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);page=browser.new_page();page.route('**/*',lambda route:route.abort());page.set_content(html);page.emulate_media(media='print');planned=page.locator('.trip-page').count();assert planned>=3
 assert page.locator('tbody tr').count()==221;assert '50' in page.locator('tbody tr').first.inner_text();assert page.locator('.trip-columns').first.evaluate('e=>getComputedStyle(e).columnCount')=='2'
 for paper in ['A4','Letter']:
  pdf=page.pdf(format=paper,print_background=True,prefer_css_page_size=paper=='A4');doc=fitz.open(stream=pdf,filetype='pdf');text='\n'.join(pg.get_text() for pg in doc);assert len(doc)==planned,(paper,len(doc),planned)
  for expected in ['Madeireira teste','Romaneio geral da viagem','Cliente A','Cliente B','Garrote','Cedrinho','6,0480','220','Página 1 de','Área de face:','Metros lineares:','Peso estimado:']:
   assert expected.lower() in text.lower(),(paper,expected)
  assert '987654321' not in text;assert 'R$' not in text
  for pg in doc:
   for word in pg.get_text('words'):
    assert word[0]>=0 and word[2]<=pg.rect.width+1 and word[1]>=0 and word[3]<=pg.rect.height+1,(paper,word)
 # Regression: a short trip with five species/thickness blocks and a taller logo header.
 def piece(wood,e,w,length,q=1):return {'madeira':wood,'espessura':e,'largura':w,'comprimento':length,'quantidade':q,'physicalM3':e/100*w/100*length*q,'pesoReferenciaV420':{'kgM3':700}}
 loads=[]
 for customer,items in [('Cliente Cedrinho',[piece('Cedrinho',2.5,30,6,100)]),('Cliente Garrote',[piece('Garrote',2.8,10+n,2+n%3,n+1) for n in range(20)]),('Cliente Garapeira',[piece('Garapeira',2.5,4,n+1,n+1) for n in range(7)]+[piece('Garapeira',5,3,3,1),piece('Garapeira',4,10,4,4),piece('Garapeira',4,12,4,5)])]:
  loads.append({'customer':customer,'physicalM3':sum(i['physicalM3'] for i in items),'items':items})
 short_report={'trip':{'date':'2026-12-06','destination':'De SMO/SC a RS','truck':'RDF3D45','driver':'Motorista teste'},'loads':loads}
 brand='<section class="v421-empresa-documento"><div class="v421-empresa-cab"><img src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=" style="width:45mm;height:22mm"><div class="v421-empresa-bloco"><div class="v421-empresa-nome">Madeireira teste</div>'+''.join('<div class="v421-empresa-linha">'+line+'</div>' for line in ['Madeiras para sua obra','Endereço e bairro da empresa','Cidade teste / SC - CEP 89900-000','Telefone: (49) 99999-0000','www.exemplo.test'])+'</div></div></section>'
 short_js="import {sharedTripDocument} from './public/shared-trips.mjs';console.log(sharedTripDocument("+json.dumps(short_report)+",{companyHtml:"+json.dumps(brand)+"}));"
 short_html=subprocess.check_output(['node','--input-type=module','-e',short_js],cwd=root,text=True)
 for width in [390,1280]:
  page=browser.new_page(viewport={'width':width,'height':900});page.route('**/*',lambda route:route.abort());page.set_content(short_html);page.emulate_media(media='print');assert page.locator('.trip-page').count()==1;assert page.locator('tbody tr').count()==31
  for paper in ['A4','Letter']:
   pdf=page.pdf(format=paper,print_background=True,prefer_css_page_size=paper=='A4');doc=fitz.open(stream=pdf,filetype='pdf');assert len(doc)==1,(width,paper,len(doc));text=doc[0].get_text()
   for expected in ['Cliente Cedrinho','Cliente Garrote','Cliente Garapeira','Página 1 de 1','Volume total:','Área de face:','Metros lineares:','Peso estimado:']:assert expected in text,(width,paper,expected)
   for word in doc[0].get_text('words'):assert word[0]>=0 and word[2]<=doc[0].rect.width+1 and word[1]>=0 and word[3]<=doc[0].rect.height+1,(width,paper,word)
  page.close()
 browser.close()
print('PASS: real Chromium PDFs A4/Letter, 221 aggregated measurement rows, 3+ compact pages, both clients, company header, 6.048m3 total, last length220 and no private costs; short trip with 31 rows, 3 customers and tall logo stays on ONE physical sheet at mobile390/PC1280, A4/Letter; all text inside page.')
