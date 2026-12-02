"""Exercise actual launch/save/reset functions with fake data and an unresolved sync.
Optional --baseline FILE compares a previously built TEMPLATE without modifying it.
"""
from pathlib import Path
import json,re,sys,statistics
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
def app(path):
 s=Path(path).read_text();m=re.search(r'const TEMPLATE\s*=\s*("(?:\\.|[^"\\])*")',s)
 return json.loads(m[1]) if m else s
current=app(root/'public/index.html')
def section(t,start,end):
 a=t.index(start);return t[a:t.index(end,a+len(start))]
def run(browser,t,destination):
 page=browser.new_page(viewport={'width':390,'height':844});errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:print(e.text) if e.type=='error' else None);page.route('**/*',lambda route:route.abort())
 fields={'calcMadeira':'m','largura':'20','espessura':'5','comprimento':'3','quantidade':'1','precoM3':'2000','nomeOrigemDestino':'Teste'}
 page.set_content('<section id="calculadora">'+''.join('<input id="'+k+'" value="'+v+'">' for k,v in fields.items())+''.join('<input type="checkbox" id="'+k+'">' for k in ['chkEndireitamento','chkAplainamento','chkMadeiraVerde'])+'<select id="lastroChooseV826"><option value="pieces">Peças</option></select></section>')
 page.evaluate('''destination=>{
 let nextId=0;Object.defineProperty(crypto,'randomUUID',{value:()=> 'fake-'+(++nextId),configurable:true});window.$=id=>document.getElementById(id);window.destination=destination;window.destinoSelecionado=()=>destination;
 window.__smLoadDeductionJournal={busy:false};window.lotePacotesEmCurso=false;window.persistindoBlocoPacotes=false;window.modoMedida='m3';window.sessaoCargaAtual='active';window.producaoCalcPendente=null;window.servicosM3={};
 window.madeiras=[{id:'m',nome:'Madeira fictícia'}];window.orcamento=[];window.lancamentos=[];
 const old=Array.from({length:4000},(_,i)=>({id:'old'+i,madeiraId:'other',madeira:'Estoque fictício',largura:20,espessura:5,comprimento:3,quantidade:10,volume:.3,valor:600,tipoMedida:'m3',obs:'x'.repeat(200)}));
 window.estoque1Lancamentos=old.slice();window.estoque2Lancamentos=old.slice();window.movimentos=old.slice();window.orcamentosGuardados=old.slice();window.carregamentos=old.map(x=>({...x,grupoCargaId:'closed',cargaStatus:'concluido'}));
 window.STORAGE={madeiras:'woods',orcamento:'budget',lancamentos:'summary',movimentos:'moves',orcamentosGuardados:'orders'};window.COL={orcamento:'budget',estoque1:'stock1',estoque2:'stock2',cargas:'loads',movimentos:'moves'};
 window.writes=[];window.disk={};window.__v456Local={setItem(k,v){writes.push({key:k,bytes:v.length});disk[k]=v;}};
 window.scheduledSyncCalls=0;window.agendarSyncLancamentoV902=()=>{scheduledSyncCalls++;};window.ops=[];window.enfileirarOffline=(nome,id,obj)=>ops.push({nome,id,obj});window.sincronizarOfflineOps=()=>new Promise(()=>{});
 window.alerts=[];window.alert=x=>alerts.push(x);window.frames=[];window.requestAnimationFrame=fn=>{frames.push(fn);return frames.length;};window.cancelAnimationFrame=()=>{};
 window.pendingTimers=new Map();let timerId=0;window.setTimeout=fn=>{pendingTimers.set(++timerId,fn);return timerId;};window.clearTimeout=id=>pendingTimers.delete(id);window.calcPreviewBaseV710=()=>{};
 for(const name of ['conferirMedidaContadorPacotes','atualizarPrecoBitolaCalculadora','atualizarPainelPacotes','salvarContador','limparAvisosRegraV375','repriceBudgetV710','registrarConferenciaMaterialAposLancamento','confirmarUsoProducaoAposLancamento'])window[name]=()=>{};
 window.calcTypeValidateV829=()=>'';window.calcTypeSelectedV829=()=>'';window.lastroSelectedV828=()=>false;window.isLastroM3V825=()=>false;
 window.volume=(l,e,c,q)=>l*e*c*q/10000;window.areaM2=(l,c,q)=>l*c*q/100;window.aplicarCobrancaOrcamento=x=>x;window.attachPriceV710=x=>x;window.priceLoadServices=x=>x;
 window.validarControleVendaLargurasV353=window.validarControleVendaComprimentosV370=()=>({ok:true});window.avisosRegraAceitosV375=new Set();
 window.stockPurchaseCaptureV728=()=>false;window.nowBR=()=> '01/12/2026';window.saldoDimensionalMadeira=()=>0;window.estoqueCargaSelecionado=()=> 'estoque1';
 window.employeeLoadActor=()=>({uid:'tester',name:'Teste'});window.adicionarReferenciaPesoV420=x=>x;window.repriceLoadsV710=()=>{};
 window.flow=[];window.atualizarFluxoCargaV388=controls=>flow.push(controls===true?'controls':'full');
 window.rendered=[];for(const name of ['renderLancamentos','renderOrcamento','renderPlanilhasM3Especies','renderEstoqueLancamentos','renderEstoque','renderHistoricoPlanilhasEstoque','pcAtualizarPlanilhaDirecionada'])window[name]=()=>rendered.push(name);
 window.diferirRenderizacaoV595=(name,selector)=>selector!=='#calculadora';window.queueStockChartsV720=()=>{};
 }''',destination)
 page.evaluate("()=>{modoMedida='unidade';madeiras=[{id:'m',nome:'Palanque 1ª',tipoCadastro:'unidade',produto:'Palanque',especie:'Eucalipto',bitolaUnidadeV910:'10cm',qualidade:'1ª',preco:30,unitOpeningPostedV912:1},{id:'m2',nome:'Palanque 2ª',tipoCadastro:'unidade',produto:'Palanque',especie:'Eucalipto',bitolaUnidadeV910:'10cm',qualidade:'2ª',preco:22,unitOpeningPostedV912:1}];window.calcPreview=()=>{};}")
 page.evaluate("""()=>{
 window.empresaV456='tenant';window.OFFLINE_OPS_KEY='queue';window.db={};window.doc=(db,col,id)=>({col,id});window.exigirEscritaPlano=window.employeeCheckLoadWrite=window.employeeAssertWrite=()=>{};
 window.offlineOps=()=>JSON.parse(disk.queue||'[]');window.__smMergeLoadDeductionQueue=(previous,changes)=>{ops.push(...changes);const map=new Map(previous.map(row=>[row.nome+'|'+row.id,row]));for(const row of changes)map.set(row.nome+'|'+row.id,row);return [...map.values()]};
 window.__smLoadDeductionJournal={busy:false,recover:async()=>false,commit:async entries=>{for(const[k,v]of entries)__v456Local.setItem(k,v);}};
 }""")
 snippets=[(root/'public/unit-calculator.mjs').read_text().replace('export ',''),(root/'ui/unit-calculator.js').read_text(),section(t,'function save(','// Resumo da Calculadora:'),section(t,'function prepararProximoLancamentoM3(){','// Renderizações fora da tela'),section(t,'let launchPaintFrameV831=','function saldoDimensionalMadeira('),section(t,'  async function salvarPreCargaSemBaixaV388(','  salvarCargaComBaixa='),section(t,'async function lancar(){','// O número digitado')]
 if '// CALCULATOR_INPUT_WORK_V904' in t:snippets.append((root/'ui/calculator-input-work.js').read_text())
 page.evaluate('() => {'+'\n'.join(snippets)+';window.launch=lancar;window.saveData=save;window.salvarCargaComBaixa=salvarPreCargaSemBaixaV388;window.flushPaint=flushLaunchPaintV831;}')
 data=page.evaluate('''async()=>{
 const times=[];
 for(let i=0;i<20;i++){
  $('calcMadeira').value=i<10?'m':'m2';$('quantidade').value=i%3+1;
  const start=performance.now();await launch();times.push(performance.now()-start);
  if(Number($('quantidade').value)!==1)throw Error('Next entry not ready: '+JSON.stringify({alerts,width:$('largura').value,q:$('quantidade').value}));
 }
 $('quantidade').value='37';for(const fn of [...pendingTimers.values()])fn();if($('quantidade').value!=='37')throw Error('Delayed focus erased the next measurement');
 flushPaint();
 return {unitRows:(destination==='orcamento'?orcamento:lancamentos).map(r=>({kind:r.tipoMedida,grade:r.qualidade,id:r.madeiraId,value:r.valor,q:r.quantidade})),times,writes,alerts,flow,rendered,scheduledSyncCalls,ops:ops.length,ids:new Set(ops.map(x=>x.nome+'|'+x.id)).size,rows:destination==='orcamento'?orcamento.length:lancamentos.length,stock1:estoque1Lancamentos.length,stock2:estoque2Lancamentos.length,volume:(destination==='orcamento'?orcamento:lancamentos).reduce((n,x)=>n+x.volume,0),stored:Object.fromEntries(Object.entries(disk).map(([k,v])=>[k,JSON.parse(v).length]))};
 }''')
 assert not errors,errors;assert not data['alerts'],data['alerts'];assert data['rows']==20,data
 assert data['volume']==39,data['volume']
 assert sum(row['value'] for row in data['unitRows'])==1010,data['unitRows']
 assert all(row['kind']=='unidade' and row['grade']==('1ª' if row['id']=='m' else '2ª') for row in data['unitRows'])
 assert max(data['times'])<1500,data['times']
 if '// LAUNCH_SYNC_CALLS_V902' in t:assert data['scheduledSyncCalls']>=20,data['scheduledSyncCalls']
 assert data['ops']==data['ids']==(40 if destination.startswith('estoque') else 20),data
 if '// LAUNCH_LATENCY_V901' in t:
  keys={'orcamento':{'budget'},'estoque1':{'summary','moves','estoque1_lancamentos_v1','queue'},'estoque2':{'summary','moves','estoque2_lancamentos_v1','queue'},'carga':{'summary','carregamentos_lancamentos_v1'}}[destination]
  assert {w['key'] for w in data['writes']}==keys,data['writes']
  assert len(data['writes'])==20*len(keys),len(data['writes'])
  if destination=='carga':assert all(x=='controls' for x in data['flow']),data['flow']
  assert data['rendered'].count('renderLancamentos')==1,data['rendered']
  assert data['stored'].get('summary',20)==20,data['stored']
 page.close()
 return {'medianMs':round(statistics.median(data['times']),2),'maxMs':round(max(data['times']),2),'writes':len(data['writes']),'serializedMB':round(sum(w['bytes'] for w in data['writes'])/1e6,2)}
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 for destination in ['orcamento','estoque1','estoque2','carga']:
  result={'destination':destination,'after':run(browser,current,destination)}
  if '--baseline' in sys.argv:result['before']=run(browser,app(sys.argv[sys.argv.index('--baseline')+1]),destination)
  print(json.dumps(result,ensure_ascii=False))
 browser.close()
print('PASS: 80 unit entries: 1ª/2ª prices/counts, unique queued writes, reset to1, next digits preserved, no server wait; each under1500ms in fixture.')
