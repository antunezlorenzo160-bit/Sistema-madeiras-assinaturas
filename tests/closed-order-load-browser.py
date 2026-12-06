"""Actual CRM view + calculator bridge; synthetic local rows, no Firebase calls."""
from pathlib import Path
import json,re
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
source='\n'.join([re.sub(r'^import .*;\n','',(root/p).read_text(),flags=re.M).replace('export ','') for p in ['public/crm.mjs','public/crm-store.mjs','ui/closed-order-load.js','ui/crm-core.js','ui/crm.js']])
setup=r'''
Object.defineProperty(navigator,'onLine',{get:()=>false});const disk=new Map();window.__v456Local={getItem:k=>disk.get(k),setItem:(k,v)=>disk.set(k,v)};
window.__smEmployeeMember=()=>({papel:'admin',nome:'Vendedor'});window.__smEmployeeCan=()=>true;const authV456={currentUser:{uid:'owner'}},empresaV456='tenant',sessaoCargaAtual='group';
const item={id:'closed',tipoMedida:'m3',vendaFechadaM3:true,madeiraId:'wood',madeira:'Garapeira',volume:5,espessura:5,comprimento:5,valor:12500};
const orcamentosGuardados=[{id:'order',empresaId:'tenant',cliente:'Cliente teste',status:'confirmado',itens:[item]}],madeiras=[{id:'wood',tipoCadastro:'m3'}],carregamentos=[];
const pedidoProducaoDados=o=>o,nomeClientePedido=o=>o?.cliente||'',listaClientesV492=()=>[],offlineOps=()=>[],$=id=>document.getElementById(id);let salvarOfflineOps=()=>{},modoMedida='m3fechado',producaoCalcPendente=null,lotePacotesEmCurso=false;
const aplicarModoMedida=()=>{},preencherSelects=()=>{},atualizarPrecoBitolaCalculadora=()=>{},calcPreview=()=>{},destinoSelecionado=()=>document.querySelector('[name="destinoLancamento"]:checked')?.value||'',abrirInicioDestinoV492=()=>{document.getElementById('crmV913').classList.remove('active');document.getElementById('calculatorFixture').hidden=false;};
const row={companyId:'tenant',id:'op',revision:1,status:'aberta',source:'site',stage:'confirmado',contact:{name:'Cliente teste',phone:'5549999990000'},interest:'Garapeira',estimatedCents:1250000,assigneeUid:'owner',assigneeName:'Vendedor',nextAction:'Preparar carga',nextDate:'2026-12-10',createdAt:1,updatedAt:1,document:{id:'order',status:'confirmado',valueCents:1250000},publicQuote:{items:[{...item,centavos:1250000}],totalCents:1250000}};
disk.set('crm_v913_tenant_owner',JSON.stringify({companyId:'tenant',uid:'owner',rows:[row],pending:[],clients:[],assignees:[{uid:'owner',name:'Vendedor'}],draft:null,histories:{}}));
'''
calc='''<section id="calculatorFixture" hidden><div id="identificacaoMovimento"><input id="nomeOrigemDestino"></div><select id="calcMadeira"><option value="wood">Garapeira</option></select><input id="espessura"><input id="comprimento"><input id="largura"><input id="quantidade"><input id="chkEndireitamento" type="checkbox"><input id="chkAplainamento" type="checkbox"><input name="destinoLancamento" value="carga" type="radio"></section>'''
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for width in [390,1280]:
  page=browser.new_page(viewport={'width':width,'height':900});page.set_default_timeout(5000);errors=[];page.on('pageerror',lambda error:errors.append(str(error)));page.route('**/*',lambda route:route.abort());page.set_content('<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:12px;font:16px system-ui}button,input,select{font:inherit;padding:10px}'+(root/'ui/crm.css').read_text()+'</style>'+(root/'ui/crm.html').read_text().replace('class="tab"','class="tab active"')+calc)
  page.add_script_tag(content=setup+source+'\nwindow.__smCrmCoreV913={...window.__smCrmCoreV913};mountCrmV913();');assert not errors,errors
  page.get_by_role('button',name='Ver peças solicitadas',exact=True).click();dialog=page.locator('.crm-dialog[open]');assert 'Volume fechado: 5 m³' in dialog.inner_text();dialog.get_by_role('button',name='Preparar carga',exact=True).click()
  assert page.locator('.crm-dialog[open]').count()==0;assert page.locator('#calculatorFixture').is_visible();assert page.locator('#espessura').input_value()=='5';assert page.locator('#comprimento').input_value()=='5';assert page.locator('#largura').input_value()=='';assert page.locator('#nomeOrigemDestino').input_value()=='Cliente teste';assert 'Volume solicitado: 5 m³' in page.locator('#closedOrderLoadNoteV930').inner_text();assert page.evaluate('carregamentos.length')==0;assert page.evaluate('orcamentosGuardados[0].materiaisUsadosProducao===undefined');assert page.evaluate('orcamentosGuardados[0].status')=='confirmado';page.close()
 browser.close()
print('PASS: actual CRM public-pieces modal -> Preparar carga -> physical-pieces calculator, mobile390/desktop1280. No implicit load, material-used or order change.')
