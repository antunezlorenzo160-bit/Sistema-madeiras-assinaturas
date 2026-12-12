"""Customer history mobile/desktop, real query services against a synthetic company."""
from pathlib import Path
import json,re,tempfile,subprocess
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
raw=(root/'public/index.html').read_text()
app=json.loads(re.search(r'const TEMPLATE\s*=\s*("(?:\\.|[^"\\])*")',raw)[1])
styles=''.join(re.findall(r'<style\b[^>]*>[\s\S]*?</style>',app[:app.index('</head>')]))
source=''
for file in ['public/company-finance.mjs','public/purchase-payments.mjs','public/sale-receipts.mjs','public/load-sales.mjs','public/order-document.mjs','public/crm.mjs','public/customer-history.mjs','public/customer-history-cache.mjs','ui/customer-history.js']:
 source+=re.sub(r'^import .*;\n','',(root/file).read_text(),flags=re.M).replace('export ','')+'\n'
setup=r'''
let empresaV456='tenant';window.fixtureUid=new URLSearchParams(location.search).get('uid')||'owner';
window.__smEmployeeMember=()=>({ativo:true,empresaId:empresaV456,papel:fixtureUid==='owner'?'admin':'employee',permissionsVersion:2,permissoes:{clients:{read:true},orders:{read:true}}});
window.__smEmployeeCan=(area,write=false)=>fixtureUid==='owner'||!write&&['clients','orders'].includes(area);
const authV456={currentUser:{uid:fixtureUid,getIdToken:async()=>fixtureUid}};
const listaClientesV492=()=>[],abrirInicioDestinoV492=()=>{};
window.confirm=()=>true;
'''
with tempfile.TemporaryDirectory() as tmp:
 file=Path(tmp)/'history.html';file.write_text('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+styles+'</style><body>'+ (root/'ui/customer-history.html').read_text()+'<script>'+setup+source+'</script></body></html>')
 server=subprocess.Popen(['node','tests/fixtures/customer-history-http.mjs',str(file)],cwd=root,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
 try:
  with sync_playwright() as p:
   browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
   for width in [390,1280]:
    context=browser.new_context(viewport={'width':width,'height':1000});page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    for attempt in range(30):
     try:page.goto('http://127.0.0.1:3078/');break
     except Exception:page.wait_for_timeout(100)
    page.evaluate("document.getElementById('consultaClientesV938').classList.add('active')")
    page.locator('#chRefreshV938').click()
    page.wait_for_timeout(500)
    assert not errors,errors
    page.wait_for_function("document.getElementById('chStatusV938').textContent.includes('Consulta atualizada.') || document.getElementById('chStatusV938').textContent.includes('incompleta')")
    assert 'Consulta atualizada.' in page.locator('#chStatusV938').inner_text(), (page.locator('#chStatusV938').inner_text(),errors)
    assert page.request.post('http://127.0.0.1:3078/state',data='{}').json()['writes']==[]
    page.get_by_label('Buscar por nome, WhatsApp ou CPF/CNPJ').fill('cliente ja')
    assert page.locator('.ch-result').count()==2
    page.locator('.ch-result').filter(has_text='Outra cidade').click()
    assert page.get_by_text('Nenhum registro confirmado nesta consulta.',exact=True).is_visible()
    page.get_by_label('Buscar por nome, WhatsApp ou CPF/CNPJ').fill('49999991234')
    assert page.locator('.ch-result').count()==1
    page.locator('.ch-result').click()
    assert page.get_by_text('Histórico confirmado (1)',exact=True).is_visible()
    review=page.locator('details').filter(has=page.locator('summary').filter(has_text='Registros para conferir'));review.locator('summary').click()
    review.get_by_role('button',name='Ver detalhes',exact=True).click()
    assert page.locator('.customer-history-dialog img').count()==0
    assert page.locator('.customer-history-dialog').get_by_text('Observações: Texto <img src=x onerror=alert(1)>',exact=True).is_visible()
    page.locator('.customer-history-dialog').get_by_role('button',name='Fechar',exact=True).click()
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    # Explicitly confirming a legacy customer writes only separate consultation metadata.
    review.get_by_role('button',name='Confirmar cliente deste registro').click()
    page.wait_for_function("document.getElementById('chStatusV938').textContent.includes('Vínculo da consulta atualizado')")
    assert page.get_by_text('Histórico confirmado (2)',exact=True).is_visible()
    state=page.request.post('http://127.0.0.1:3078/state',data='{}').json()
    assert all('/consultaClientesPreviaV938/' in x for x in state['writes'])
    assert dict(state['records'])['empresas/tenant/dados/sm2_orcamentos_guardados/registros/legacy']['status']=='pendente'
    # A paid legacy sale with a changed phone is visible for review, then settles
    # through the already recorded receipt after a single note association.
    page.get_by_label('Buscar por nome, WhatsApp ou CPF/CNPJ').fill('Cliente de teste pago')
    page.locator('.ch-result').click()
    assert page.locator('.ch-stat strong').all_text_contents()==['A conferir']*4
    page.get_by_role('button',name='Conferir histórico antigo (3)',exact=True).click()
    review=page.locator('details').filter(has=page.locator('summary').filter(has_text='Registros para conferir'))
    assert review.get_attribute('open') is not None
    note=review.locator('.ch-record').filter(has=page.locator('strong').filter(has_text='Promissórias'))
    assert note.get_by_text('Mesmo nome, telefone diferente — conferir',exact=True).is_visible()
    note.get_by_role('button',name='Confirmar cliente deste registro').click()
    page.wait_for_function("document.querySelector('.ch-stat strong').textContent.includes('2.500')")
    assert page.locator('.ch-stat strong').all_text_contents()==['R$\u00a02.500,00','R$\u00a00,00','R$\u00a00,00','R$\u00a00,00']
    assert page.get_by_text('Pagamentos, parcelas e saldos (1)',exact=True).is_visible()
    after=page.request.post('http://127.0.0.1:3078/state',data='{}').json()
    before=dict(state['records']);current=dict(after['records'])
    for key,value in before.items():
     if '/consultaClientesPreviaV938/' not in key: assert current[key]==value,key
    assert all('/consultaClientesPreviaV938/' in key for key in after['writes'])
    context.set_offline(True);page.evaluate("window.dispatchEvent(new Event('offline'))")
    assert page.get_by_text('Sem conexão. Os registros desta consulta podem estar desatualizados.',exact=True).is_visible()
    page.evaluate("empresaV456='other';__smCustomerHistoryV938.render()")
    assert page.locator('#chCustomerV938').inner_text()==''
    assert not errors,errors
    context.close()
    # reset only the synthetic consultation metadata before the next viewport
    if width==390:
     server.terminate();server.wait()
     server=subprocess.Popen(['node','tests/fixtures/customer-history-http.mjs',str(file)],cwd=root,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
   context=browser.new_context(viewport={'width':390,'height':1000});page=context.new_page();page.goto('http://127.0.0.1:3078/?uid=seller')
   page.evaluate("document.getElementById('consultaClientesV938').classList.add('active')")
   page.locator('#chRefreshV938').click()
   page.wait_for_function("document.getElementById('chStatusV938').textContent.includes('Consulta atualizada.')")
   page.get_by_label('Buscar por nome, WhatsApp ou CPF/CNPJ').fill('49999991234');page.locator('.ch-result').click()
   assert page.locator('.ch-stats').count()==0
   assert page.get_by_role('button',name='Confirmar cliente deste registro').count()==0
   context.close();browser.close()
 finally:
  server.terminate();server.wait(timeout=10)
print('PASS: mobile390/desktop1280 real read services, homonyms, phone search, legacy confirmation, safe text, tenant clear, offline status, read-only employee and no business writes.')
