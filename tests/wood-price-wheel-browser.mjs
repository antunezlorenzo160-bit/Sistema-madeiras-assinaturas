// Local Chromium regression; isolated fixture, no login, network or application data.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright-core';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,timeout:15000,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 const page=await browser.newPage({viewport:{width:1000,height:700}});
 await page.setContent('<section id="cadastro"><input id="cadPrecoM3" type="number" step="0.1" value="100"><input id="cadEstoque" type="number" step="0.1" value="100"></section><div style="height:3000px"></div>');
 const wheel=async selector=>{
  await page.evaluate(()=>scrollTo(0,0));const field=page.locator(selector);await field.focus();await field.hover();await page.mouse.wheel(0,400);
  await page.waitForTimeout(150);
  return field.evaluate(input=>({value:input.value,focused:document.activeElement===input,scroll:scrollY}));
 };
 const before=await wheel('#cadPrecoM3');assert.equal(before.value,'99.9','control must reproduce native number stepping');
 await page.locator('#cadPrecoM3').fill('100');
 await page.addScriptTag({content:readFileSync(new URL('../ui/interface-feedback.js',import.meta.url),'utf8')});
 await page.evaluate(()=>{window.priceChanges=0;for(const name of ['input','change'])document.getElementById('cadastro').addEventListener(name,()=>window.priceChanges++);});
 const after=await wheel('#cadPrecoM3');assert.equal(after.value,'100');assert.equal(after.focused,false);assert(after.scroll>0,'page must scroll');assert.equal(await page.evaluate(()=>window.priceChanges),0);
 await page.locator('#cadPrecoM3').fill('123.4');await page.locator('#cadPrecoM3').press('ArrowUp');assert.equal(await page.locator('#cadPrecoM3').inputValue(),'123.5','intentional keyboard editing remains available');
 // Inserted after installation: no per-row binding is needed.
 await page.evaluate(()=>{const input=document.createElement('input');input.type='number';input.step='0.1';input.value='100';input.dataset.widthRetail='';document.getElementById('cadastro').append(input);});
 const dynamic=await wheel('[data-width-retail]');assert.equal(dynamic.value,'100');assert.equal(dynamic.focused,false);assert(dynamic.scroll>0);
 const dimension=await wheel('#cadEstoque');assert.equal(dimension.focused,true);assert.equal(dimension.value,'99.9');
 console.log(JSON.stringify({browser:await browser.version(),before,after,dynamic,dimension,keyboard:'123.4 -> 123.5',result:'passed'}));
}finally{await browser.close();}
