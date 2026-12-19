"""Actual worker upgrade and offline reopening with local fixtures; no company/Firebase data."""
import re
from pathlib import Path
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];worker=(root/'public/sw.js').read_text();client=(root/'ui/app-update-root.js').read_text();release='test-a'
class Handler(BaseHTTPRequestHandler):
 def log_message(self,*args):pass
 def do_GET(self):
  if self.path.startswith('/sw.js'):
   body=re.sub(r"const RELEASE = '[^']*';", "const RELEASE = '"+release+"';",worker).replace("const SDK = 'https://www.gstatic.com/firebasejs/12.2.1/';", "const SDK = 'http://127.0.0.1:"+str(self.server.server_port)+"/sdk/';");mime='application/javascript'
  elif self.path=='/':
   body='<html><body><h1 id="release">'+release+'</h1><script>window.__smOfflineRegistration=navigator.serviceWorker.register("/sw.js",{updateViaCache:"none"});</script><script>'+client.replace('__SM_RELEASE_V924__',release)+'</script></body></html>';mime='text/html'
  else:body='export const fixture=true;';mime='application/javascript'
  self.send_response(200);self.send_header('Content-Type',mime);self.send_header('Cache-Control','no-store');self.end_headers();self.wfile.write(body.encode())
server=ThreadingHTTPServer(('127.0.0.1',0),Handler);Thread(target=server.serve_forever,daemon=True).start()
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);context=browser.new_context(viewport={'width':390,'height':844});page=context.new_page();page.goto('http://127.0.0.1:'+str(server.server_port));page.wait_for_function('navigator.serviceWorker.controller!==null');page.evaluate("localStorage.setItem('pending-launch-fixture','kept')")
  release='test-b';page.evaluate('navigator.serviceWorker.getRegistration().then(r=>r.update())');page.locator('#smAppUpdateV924').wait_for(state='visible');assert page.locator('#release').inner_text()=='test-a';assert page.evaluate("localStorage.getItem('pending-launch-fixture')")=='kept'
  page.get_by_role('button',name='Atualizar agora').click();page.wait_for_function("document.getElementById('release').textContent==='test-b'");assert page.evaluate("localStorage.getItem('pending-launch-fixture')")=='kept';context.set_offline(True);page.reload(wait_until='domcontentloaded');assert page.locator('#release').inner_text()=='test-b';assert page.evaluate("localStorage.getItem('pending-launch-fixture')")=='kept';browser.close()
 print('PASS: actual mobile worker upgrade offers update without reload, user updates, offline reopening uses new release and saved local sentinel is preserved')
finally:server.shutdown()
