import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {functionsOf,templateOf} from '../../scripts/lib/html-security-audit.mjs';
const require=createRequire(import.meta.url);
export const {JSDOM}=require(process.env.SM_SELECT_JSDOM||'jsdom');
export const html=readFileSync(new URL('../../public/index.html',import.meta.url),'utf8');
export const app=templateOf(html),functions=functionsOf(app);
export const payloads=[
 '<script>window.__a6Injected=1</script>',
 '<img src=x onerror="window.__a6Injected=1">',
 `');window.__a6Injected=1;//`,
 `" autofocus onfocus="window.__a6Injected=1`,
 '</textarea><svg onload="window.__a6Injected=1">',
 'José & Filhos d’Água "Especial" <Madeiras>'
];
export function browser(markup='<div id="host"></div>'){
 const dom=new JSDOM(markup,{url:'https://demo.invalid/',runScripts:'outside-only'}),w=dom.window;
 w.esc=w.escProd=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 w.$=id=>w.document.getElementById(id);
 return dom;
}
export function load(w,...names){for(const name of names){const source=functions.get(name);if(!source)throw Error('Missing real built function '+name);w.eval(source);}}
export function assertNoInjection(assert,w,host){
 assert.equal(host.querySelector('script,img[src="x"],svg[onload],iframe,object'),null);
 assert.equal(host.querySelector('[onerror],[onfocus],[autofocus]'),null);
 assert.equal(w.__a6Injected,undefined);
 for(const el of host.querySelectorAll('*'))for(const attr of el.attributes)if(/^on/.test(attr.name))assert(!attr.value.includes('__a6Injected'),attr.value);
}
