"""Actual compiled print handler: one hidden-frame print request, no popup or navigation."""
from pathlib import Path
import json,re,subprocess
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];raw=(root/'public/index.html').read_text();app=json.loads(re.search(r'const TEMPLATE\s*=\s*("(?:\\.|[^"\\])*")',raw)[1]);a=app.index('let tripPrintJobV936=null;');b=app.index('function tripReportV741(report){',a);handler=app[a:b]
fixture={'trip':{'status':'active','date':'2026-12-06','destination':'Rota de teste'},'needsReview':False,'loads':[{'customer':'Cliente teste','physicalM3':.06,'items':[{'madeira':'Garrote','quantidade':2,'espessura':5,'largura':20,'comprimento':3,'physicalM3':.06,'pesoReferenciaV420':{'kgM3':700}}]}]}
html=subprocess.check_output(['node','--input-type=module','-e',"import {sharedTripDocument} from './public/shared-trips.mjs';console.log(sharedTripDocument("+json.dumps(fixture)+"));"],cwd=root,text=True)
setup="""
let empresaV456='tenant';const tripStateV741={company:'tenant',report:fixtureReport},tripMessageV741=text=>document.getElementById('status').textContent=text,tripScopeV741=()=>{if(empresaV456!==tripStateV741.company)throw Error('A empresa mudou.');},sharedTripDocument=()=>fixtureHtml,documentoEmpresaHtmlV421=()=>'';
window.fixture={printed:0,popups:0,frames:0,offscreen:false,title:'',metrics:false};window.open=()=>{fixture.popups++;throw Error('Popup inesperado');};
const append=document.body.appendChild.bind(document.body);document.body.appendChild=function(node){const result=append(node);if(node.tagName==='IFRAME'){fixture.frames++;node.contentWindow.print=()=>{fixture.printed++;fixture.title=node.contentDocument.title;fixture.metrics=node.contentDocument.body.textContent.includes('Área de face');fixture.offscreen=node.getBoundingClientRect().right<0;node.contentWindow.dispatchEvent(new Event('afterprint'));};}return result;};
"""
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for width in [390,1280]:
  page=browser.new_page(viewport={'width':width,'height':900});page.route('**/*',lambda route:route.abort());page.set_content('<button id="print">Gerar PDF</button><p id="status"></p>');before=page.url
  page.evaluate('args=>{window.fixtureReport=args.report;window.fixtureHtml=args.html}',{'report':fixture,'html':html});page.add_script_tag(content=setup+handler+"\ndocument.getElementById('print').onclick=tripPrintDocumentV936;")
  page.locator('#print').click();page.wait_for_function('fixture.printed===1');assert page.url==before;assert len(page.context.pages)==1;assert page.locator('iframe').count()==0;result=page.evaluate('fixture');assert result['popups']==0;assert result['frames']==1;assert result['offscreen'];assert result['title']=='Romaneio da viagem';assert result['metrics']
  page.locator('#print').click();page.wait_for_function('fixture.printed===2');assert page.locator('iframe').count()==0;assert len(page.context.pages)==1;page.close()
 browser.close()
print('PASS: compiled handler requests print once per click in an offscreen frame; no popup, no navigation, correct romaneio, cleanup and retry work at mobile390/desktop1280. Native dialog mocked.')
