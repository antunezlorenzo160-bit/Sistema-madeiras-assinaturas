"""Actual trip UI and mobile toolbar dock; synthetic read-only finance responses."""
from pathlib import Path
import json,re
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];raw=(root/'public/index.html').read_text();app=json.loads(re.search(r'const TEMPLATE\s*=\s*("(?:\\.|[^"\\])*")',raw)[1]);head=app[:app.index('</head>')];styles=''.join(re.findall(r'<style\b[^>]*>[\s\S]*?</style>',head));source=(root/'ui/shared-trips.js').read_text()
setup=r'''
if(!crypto.randomUUID)crypto.randomUUID=()=> '00000000-0000-4000-8000-000000000001';
let empresaV456='tenant';const finOwnerV722=()=>true,esc=s=>String(s),finMoneyV722=n=>(n/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}),financeCents=s=>Math.round(Number(s.replace(',','.'))*100),TRIP_COSTS={carrier:'',fuel:'',tolls:'',driver:'',maintenance:'',handling:'',other:''};
const normalizeSharedTrip=o=>({...o,totalCents:Object.values(o.costs).reduce((a,b)=>a+b,0)}),allocateTripCosts=(amount,loads)=>loads.map(l=>({...l,amountCents:0})),loadPhysicalM3=()=>1;let financeLoadedRangeV722=null;
const trip={id:'saved-trip',revision:1,date:'2026-12-06',destination:'Rota salva',truck:'ABC',driver:'Motorista',loadIds:['a','b'],costs:Object.fromEntries(Object.keys(TRIP_COSTS).map(k=>[k,0])),status:'active'},candidates=[{loadId:'a',customer:'Cliente A',physicalM3:2,exclusiveCents:0,tripId:null},{loadId:'b',customer:'Cliente B',physicalM3:3,exclusiveCents:0,tripId:null}];
window.fixture={reads:0,writes:0};const financeRequestV722=async(body,params)=>{if(body){fixture.writes++;throw Error('Unexpected write');}fixture.reads++;return params?.id?{empresaId:'tenant',canWrite:true,trip,loads:candidates.map(c=>({...c,amountCents:10000,costCents:2000,exclusiveCents:0,sharedCents:0,resultCents:8000})),total:{revenueCents:20000,costCents:4000,exclusiveCents:0,sharedCents:0,resultCents:16000}}:{empresaId:'tenant',canWrite:true,candidates,trips:[trip]};};
window.confirm=()=>true;
'''
checks=''.join('<label><input type="checkbox" data-trip-list-load="'+id+'" onchange="window.tripListCheckboxV742(this)">Cliente '+id+'</label>' for id in ['a','b'])
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for width in [390,1280]:
  page=browser.new_page(viewport={'width':width,'height':900});page.set_default_timeout(8000);errors=[];page.on('pageerror',lambda error:errors.append(str(error)));page.route('**/*',lambda route:route.abort());page.set_content('<meta name="viewport" content="width=device-width,initial-scale=1">'+styles+'<header><div class="tabs"></div></header><section id="carregamentos" class="tab active"><div id="toolbar"></div>'+checks+'<div id="sharedTripHostV742" hidden>'+(root/'ui/shared-trips.html').read_text()+'</div></section>')
  page.add_script_tag(content=setup+source+"\ndocument.getElementById('toolbar').innerHTML=tripLoadToolbarV742();setTimeout(()=>window.fixtureReady=true,20);");page.wait_for_function('window.fixtureReady');assert not errors,errors;page.evaluate("document.getElementById('carregamentos').style.paddingTop=(document.querySelector('header').getBoundingClientRect().height+24)+'px';document.body.style.paddingBottom='500px';")
  create=page.locator('[data-trip-view="create"]');saved=page.locator('[data-trip-view="saved"]');gold=create.evaluate('e=>getComputedStyle(e).backgroundColor');saved.click();page.wait_for_function('fixture.reads>0');assert saved.get_attribute('aria-pressed')=='true';assert saved.evaluate('e=>getComputedStyle(e).backgroundColor')==gold;assert create.evaluate('e=>getComputedStyle(e).backgroundColor')!=gold;assert not page.locator('#tripFormV741').is_visible();assert page.locator('#tripConsultV937').is_visible()
  page.locator('#tripListV741').click();assert not page.locator('#tripFormV741').is_visible();page.locator('[data-trip-open="saved-trip"]').click();page.wait_for_function('document.getElementById("tripTitleV741").textContent==="Viagem — Rota salva"');assert page.locator('#tripFormV741').is_visible();assert saved.get_attribute('aria-pressed')=='true'
  page.locator('#tripDestinationV741').fill('Rascunho preservado');saved.click();assert not page.locator('#tripFormV741').is_visible();assert page.locator('#tripDestinationV741').input_value()=='Rascunho preservado'
  create.click();assert create.is_visible();assert create.get_attribute('aria-pressed')=='true';assert create.evaluate('e=>getComputedStyle(e).backgroundColor')==gold;assert saved.evaluate('e=>getComputedStyle(e).backgroundColor')!=gold
  for id in ['a','b']:page.locator('[data-trip-list-load="'+id+'"]').check()
  page.locator('#tripSelectionGoV742').click();page.wait_for_function('!document.getElementById("tripFormV741").hidden');assert page.locator('#tripTitleV741').inner_text()=='Nova viagem compartilhada';assert not page.locator('#tripConsultV937').is_visible();assert create.get_attribute('aria-pressed')=='true';assert page.evaluate('fixture.writes')==0
  page.close()
 browser.close()
print('PASS: saved consultation hides new form; saved selection opens its editor; yellow follows selected view through mobile dock and desktop; new trip flow and unsaved draft preserved, no writes.')
