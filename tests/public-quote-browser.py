"""No sockets or real data: real public page + real services over a fixture pipe."""
from pathlib import Path
import subprocess,json,mimetypes
from urllib.parse import urlparse,parse_qs
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
service=subprocess.Popen(['node',str(root/'tests/fixtures/public-quote-cli.mjs')],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True)
try:
 token=json.loads(service.stdout.readline())['token']
 def call(body):
  service.stdin.write(json.dumps(body)+'\n');service.stdin.flush();return json.loads(service.stdout.readline())
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
  for width in [390,1280]:
   context=browser.new_context(viewport={'width':width,'height':950});page=context.new_page();errors=[];page.on('pageerror',lambda error:errors.append(str(error)));lost=[False]
   def route(request):
    parsed=urlparse(request.request.url)
    if parsed.path=='/.netlify/functions/public-quote':
     result=call({'method':request.request.method,'token':parse_qs(parsed.query).get('token',[''])[0],'body':json.loads(request.request.post_data or '{}')})
     if request.request.method=='POST' and not lost[0]:lost[0]=True;request.abort();return
     request.fulfill(status=result['status'],content_type='application/json',body=json.dumps(result['body']));return
    path=root/'public'/parsed.path.lstrip('/')
    if path.is_dir():path=path/'index.html'
    if not path.is_file():request.fulfill(status=404,body='');return
    request.fulfill(content_type='text/javascript' if path.suffix=='.mjs' else mimetypes.guess_type(str(path))[0] or 'text/plain',body=path.read_text())
   context.route('**/*',route);before=len(call({'action':'state'})['body']['rows']);page.goto('https://fixture.test/orcamento-online/#'+token);page.get_by_role('heading',name='Madeireira Teste').wait_for();assert not page.locator('#contact').is_visible()
   page.locator('#thickness').fill('4');page.locator('#width').fill('20');page.locator('#length').fill('3');page.locator('#quantity').fill('2');page.get_by_role('button',name='Adicionar à simulação').click();assert page.locator('.item').count()==1
   page.locator('#quote-mode').select_option('unidade');page.locator('#product').select_option('unit');page.locator('#quantity').fill('3');page.get_by_role('button',name='Adicionar à simulação').click();assert page.locator('.item').count()==2;assert '282,00' in page.locator('#total').inner_text();assert len(call({'action':'state'})['body']['rows'])==before
   page.locator('#quote-mode').select_option('linear');page.locator('#product').select_option('linear');page.locator('#type').select_option('Espelho');assert page.locator('#width').is_visible();assert page.locator('#width-standard').is_hidden()
   page.locator('#width').fill('20');page.locator('#length').fill('2.5');page.locator('#quantity').fill('2');page.locator('#encaixe').check();page.locator('#friso').check();page.get_by_role('button',name='Adicionar à simulação').click();assert page.locator('.item').count()==3;assert '450,00' in page.locator('#total').inner_text();assert 'varejo' in page.locator('.item').nth(2).inner_text()
   page.locator('#type').select_option('Rodapé');assert page.locator('#width-standard').is_visible();assert page.locator('#width-standard').input_value()=='Padrão';assert page.locator('#width').is_hidden();assert not page.locator('#encaixe').is_checked();assert page.locator('#encaixe').is_disabled();page.locator('#length').fill('1');page.locator('#quantity').fill('1');assert '16,00' in page.locator('#item-preview').inner_text();page.get_by_role('button',name='Adicionar à simulação').click();assert page.locator('.item').count()==4;assert '454,80' in page.locator('#total').inner_text();assert 'atacado' in page.locator('.item').nth(2).inner_text();assert 'Padrão' in page.locator('.item').nth(3).inner_text()
   page.locator('.item').nth(3).get_by_role('button',name='Retirar').click();assert '450,00' in page.locator('#total').inner_text();page.get_by_role('button',name='Adicionar à simulação').click();assert '454,80' in page.locator('#total').inner_text();assert len(call({'action':'state'})['body']['rows'])==before
   page.get_by_role('button',name='Tenho interesse — solicitar contato').click();page.locator('#name').fill('Cliente teste');page.locator('#phone').fill('(49) 99999-1234');page.locator('#consent').check();page.get_by_role('button',name='Solicitar contato',exact=True).click();page.wait_for_function("document.querySelector('#status').textContent.includes('preservada')");assert len(call({'action':'state'})['body']['rows'])==before+1
   page.reload();page.wait_for_function("document.querySelector('#contact').hidden===false");page.get_by_role('button',name='Solicitar contato',exact=True).click();page.get_by_role('heading',name='Solicitação recebida!').wait_for();state=call({'action':'state'})['body'];assert len(state['rows'])==before+1;assert state['rows'][-1]['estimatedCents']==45480;assert len(state['rows'][-1]['publicQuote']['items'])==4;assert not errors,errors;assert page.evaluate('document.documentElement.scrollWidth<=innerWidth');context.close()
  browser.close()
 print('PASS: public simulation mobile390/PC1280, m3/units/linear widths and Padrão, configured retail-to-wholesale volume switch and removal rollback, separate services, no contact or CRM lead before consent, server calculation, lost-response reload/retry exactly once, no overflow or browser errors; fake data only.')
finally:
 service.terminate();service.wait(timeout=10)
