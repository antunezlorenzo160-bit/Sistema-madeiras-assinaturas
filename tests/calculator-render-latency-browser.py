"""Profile the real summary grouping/renderer, preserving identical DOM and source records."""
from pathlib import Path
import re,json,sys,statistics
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
def app(path):
 s=Path(path).read_text();m=re.search(r'const TEMPLATE\s*=\s*("(?:\\.|[^"\\])*")',s);return json.loads(m[1]) if m else s

def run(browser,t):
 page=browser.new_page(viewport={'width':390,'height':844});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.route('**/*',lambda route:route.abort())
 page.set_content('<section id="resumoCalculadoraExport"><div>'+''.join('<span id="'+name+'"></span>' for name in ['statSumValor','labelSumQtd','sumQtd','sumVolume','sumVolumeTopo','sumValor','sumTipos'])+'</div><div id="resumoEspeciesCalcV581"><div id="resumoPorEspecieCalcV581"></div></div><table><tbody id="tbLancamentos"></tbody></table></section>')
 page.evaluate('''()=>{
 window.lotePacotesEmCurso=false;window.sessaoCargaAtual='current';window.modoMedida='m3';window.baseTotalTopo={};window.resumoOrcOculto=false;window.orcamento=[];window.carregamentos=[];
 window.destinoSelecionado=()=> 'carga';window.chaveBaseTotalTopo=()=> 'carga';window.itemPertenceModoCalculadoraV387=()=>true;window.atualizarIndicadorRegrasV376=()=>{};window.atualizarVolumeAntesLancamento=()=>{};window.repriceLoadsV710=()=>{};window.priceDocumentNoticeV710=()=>{};
 window.isLastroM3V825=x=>x.lastroM3V825===true;window.isLinearTotalV744=x=>x.linearTotalV744===true;window.purchasePacketCountV755=x=>x.contadoComoPacote?1:0;window.linearPieceTextV744=x=>String(x.quantidade);window.numCompOrc=n=>Number(n||0).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:2});window.compOrcamento=x=>numCompOrc(x.comprimento)+' m';window.esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
 window.lancamentos=Array.from({length:800},(_,i)=>({id:'r'+i,madeiraId:'m'+(i%3),madeira:'Espécie '+(i%3),tipoMedida:'m3',grupoCargaId:'current',cargaStatus:'montagem',largura:10+i/10,espessura:5,comprimento:3,quantidade:1,volume:(10+i/10)*5*3/10000,valor:100,preco:2000}));
 }''')
 def fn(name):
  a=t.index('function '+name+'(');m=re.search(r'^function |^async function ',t[a+10:],re.M);return t[a:a+10+m.start()]
 formatting=next(line for line in t.splitlines() if line.startswith('const $=id=>document.getElementById(id),moeda='))
 prelude=''
 if '// CALCULATOR_NUMBER_FORMAT_V903' in t:prelude=(root/'ui/calculator-number-format.js').read_text()
 names=['chaveAgrupamentoItem','classeSeparacaoGrupo','agruparItensResumoCalculadora','fonteResumoAtual','totaisPorEspecieCalcV581','nomeGranelV385','chaveBlocoResumoV598','organizarBlocosResumoV598','totaisEspessuraResumo','linhaTotalEspessuraResumo','resumoBlocoEditavel','resumoBlocoBotao','renderLancamentos']
 helpers=[]
 if 'function resumoBlocoDestinoV906(' in t:names=['resumoBlocoDestinoV906','resumoBlocoTipoV906']+names
 for name in names:
  source=fn(name)
  if name=='renderLancamentos':source=source.split('// V377')[0]
  helpers.append(source)
 stable=(root/'ui/calculator-launch-performance.js').read_text();a=stable.index('function stableCalculatorHtmlV831(');b=stable.index('function flushLaunchPaintV831(',a)
 page.evaluate('()=>{'+prelude+'\n'+formatting+'\n'+stable[a:b]+'\n'+'\n'.join(helpers)+';window.renderSummary=renderLancamentos;}')
 result=page.evaluate('''()=>{
 const before=JSON.stringify(lancamentos),times=[];
 for(let i=0;i<6;i++){const start=performance.now();renderSummary();times.push(performance.now()-start);}
 const unchanged=document.getElementById('tbLancamentos').firstElementChild;renderSummary();if(unchanged!==document.getElementById('tbLancamentos').firstElementChild)throw Error('Unchanged table rebuilt');
 if(before!==JSON.stringify(lancamentos))throw Error('Source records changed');
 return {times,rows:document.querySelectorAll('.linha-excluir-pecas').length,html:document.getElementById('resumoCalculadoraExport').innerHTML,totals:[document.getElementById('sumQtd').textContent,document.getElementById('sumVolume').textContent]};
 }''')
 assert not errors,errors;assert result['rows']==800,result['rows'];page.close();return result
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 after=run(browser,app(root/'public/index.html'));result={'afterMedianMs':round(statistics.median(after['times']),2),'rows':after['rows'],'totals':after['totals']}
 if '--baseline' in sys.argv:
  before=run(browser,app(sys.argv[sys.argv.index('--baseline')+1]));assert before['html']==after['html'],'Visible summary changed';result['beforeMedianMs']=round(statistics.median(before['times']),2)
 print(json.dumps(result,ensure_ascii=False));browser.close()
print('PASS: same summary HTML, quantities, volume and source records; real 800-line rendering profiled without remote access.')
