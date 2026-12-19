"""Block actions remain visible on mobile; real dialogs distinguish m3 from m2."""
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];source=(root/'ui/calculator-block-edit.js').read_text();css=(root/'ui/preview-layout.css').read_text().split('/* V906:')[1]
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 for width in [320,390]:
  for destination in ['estoque1','estoque2','carga','orcamento']:
   for kind in ['m3','m2']:
    page=browser.new_page(viewport={'width':width,'height':844});page.route('**/*',lambda route:route.abort());errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_content('<style>body{font:16px Arial;margin:8px}table{width:100%;table-layout:fixed}td{white-space:nowrap}button{padding:10px}dialog input{display:block;max-width:100%}'+css+'</style><table><tbody id="tbLancamentos"><tr class="resumo-bloco-inicio-v596"><td>Madeira de exemplo — Comp.3,0m <div id="actions"></div></td></tr></tbody></table>')
    page.evaluate('''([destination,kind])=>{
      window.destination=destination;window.empresaV456='tenant';window.sessaoCargaAtual='active';window.destinoSelecionado=()=>destination;
      window.rows=[{id:'a',madeiraId:'wood',madeira:'Madeira de exemplo',tipoMedida:kind,destino:destination,largura:10,espessura:kind==='m3'?5:0,comprimento:3,quantidade:kind==='m2'?6:1,volume:kind==='m2'?1.8:.015,...(destination==='carga'?{grupoCargaId:'active',cargaStatus:'montagem'}:{})}];
      window.fonteResumoAtual=()=>rows;window.chaveBlocoResumoV598=()=> 'block';window.isLastroM3V825=()=>false;window.esc=x=>String(x).replaceAll('"','&quot;');
    }''',[destination,kind]);page.add_script_tag(content=source);page.evaluate("document.getElementById('actions').innerHTML=resumoBlocoBotao('block',new Map([['block',rows]]),destination)")
    edit=page.get_by_role('button',name='Editar bloco',exact=True);assert edit.is_visible();assert page.get_by_role('button',name='Ver lançamentos',exact=True).is_visible();assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    edit.click();assert page.locator('dialog').is_visible();assert page.locator('input[name=comprimento]').input_value()=='3';assert page.locator('input[name=espessura]').count()==(1 if kind=='m3' else 0)
    page.get_by_role('button',name='Cancelar',exact=True).click();page.wait_for_function('!document.querySelector("dialog")');assert page.locator('dialog').count()==0;assert not errors,errors;page.close()
 browser.close()
print('PASS: edit/view buttons fit320/390px in stock1/2, active load and budget; m2 edits length without invented thickness; dialogs open/close through real buttons.')
