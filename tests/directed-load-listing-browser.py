"""Execute the compiled destination renderer and search with synthetic company-local rows."""
from pathlib import Path
import json,re
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
raw=(root/'public/index.html').read_text();app=json.loads(re.search(r'const TEMPLATE\s*=\s*("(?:\\.|[^"\\])*")',raw)[1])
def part(a,b):
 start=app.index(a);return app[start:app.index(b,start)]
functions='\n'.join([part('// DIRECTED_LOAD_LISTING_V926','function prepararMaterialProducaoNaCalculadora('),part('function gruposCarregamentoV392(','  function chaveLinhaV392('),part('function dadosClienteV407(','  function clientePendenteV407('),part('function dataCargaV392(','  function gruposCarregamentoV392('),part('function normalizarBuscaV408(','  function cargaComEdicaoPendenteV408('),part('function diferencaUmCaractereV413(','  function abrirCarregamentoV408('),part('function renderCarregamentosV392(){','  function alternarPlanilhaCargaV392(')])
fixture="""
window.__smEmployeeMember=()=>({papel:'admin'});window.statusEfetivoCargaV589=row=>row.cargaStatus;
const orcamentosGuardados=[{id:'pedido',cliente:'Lorenzo teste'}],nomeClientePedido=order=>order?.cliente||'';
const carregamentos=[{id:'antigo',grupoCargaId:'old',compradorDestino:'Antigo',atualizadoEm:1000,volume:1,cargaStatus:'concluido'},{id:'peca',grupoCargaId:'new',atualizadoEm:Date.now(),volume:2,cargaStatus:'montagem',producaoPendenteV388:{pedidoId:'pedido'}}];
const estadoCargasV408={gid:null,copia:false,busca:''},camposClienteV407=[['nome']];
const diferirRenderizacaoV595=()=>false,captureRomaneioV834=()=>null,captureCommercialCopyV837=()=>null,capturarEdicoesPendentesV422=()=>null,garantirAreaCarregamentosV392=()=>{},linhaEntregaCarga=x=>x;
const resumoGrupoV392=rows=>({m3:rows.reduce((sum,row)=>sum+row.volume,0)}),statusGrupoV392=rows=>({chave:rows[0].cargaStatus,txt:rows[0].cargaStatus==='montagem'?'Em montagem':'Baixado'});
const num4=n=>n.toFixed(4),num2=n=>n.toFixed(2),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),tripLoadSelectorV742=()=>'',tripLoadToolbarV742=()=>'',aplicarVisualCopiaV408=()=>{},restaurarEdicoesPendentesV422=()=>{},restoreRomaneioV834=()=>{},restoreCommercialCopyV837=()=>{};
"""
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for width in [390,1280]:
  page=browser.new_page(viewport={'width':width,'height':900});page.route('**/*',lambda route:route.abort());page.set_content('<main id="carregamentos"><div id="listaCarregamentosV392"></div></main>')
  page.add_script_tag(content=fixture+functions+'\nrenderCarregamentosV392();')
  assert page.locator('.v408-destino-nome').all_text_contents()==['Lorenzo teste','Antigo']
  assert 'Em montagem' in page.locator('.v408-destino-linha').first.inner_text()
  page.locator('#v408-busca').fill('lorenzo');assert page.locator('.v408-destino-linha:visible').count()==1
  page.locator('#v408-busca').fill('inexistente');assert page.locator('.v408-destino-linha:visible').count()==0
  page.locator('#v408-busca').fill('');assert page.locator('.v408-destino-linha:visible').count()==2
  page.close()
 browser.close()
print('PASS: compiled load listing shows directed order customer and assembly status, latest first; search/clear at mobile390 and desktop1280. Synthetic data only.')
