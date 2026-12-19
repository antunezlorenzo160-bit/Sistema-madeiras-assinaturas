import {readFileSync} from 'node:fs';
export function applyMaterialReturnsV970(app){
 if(app.includes('// MATERIAL_RETURNS_V970'))return app;
 const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
 const replace=(a,b)=>{if(!app.includes(a))throw Error('Devoluções: trecho ausente '+a.slice(0,100));app=app.replace(a,()=>b);};
 replace('<button data-tab="cadastro">','<button data-tab="materialReturnsV970">Trocas e devoluções</button><button data-tab="cadastro">');
 replace('<button class="pc-nav-btn" data-pcnav="cadastro">','<button class="pc-nav-btn" data-pcnav="materialReturnsV970">Trocas e devoluções</button><button class="pc-nav-btn" data-pcnav="cadastro">');
 const shortcut=/<button\b[^>]*data-inicio-destino="clientes"[^>]*>/;
 if(!shortcut.test(app))throw Error('Devoluções: atalho inicial ausente.');
 app=app.replace(shortcut,match=>'<button type="button" class="inicio-atalho-v464" data-inicio-destino="materialReturnsV970"><strong>Trocas e devoluções</strong><span>Pedidos e carregamentos</span></button>'+match);
 replace('<section id="cadastro" class="tab">',read('ui/material-returns.html')+'\n<section id="cadastro" class="tab">');
 replace('function calcPreview(){','// MATERIAL_RETURNS_V970\n'+read('public/material-returns.mjs').replace(/^import .*;\n/gm,'').replaceAll('export ','')+'\n'+read('public/return-measure-display.mjs').replaceAll('export ','')+'\n'+read('public/return-presentation.mjs').replace(/^import .*;\n/gm,'').replaceAll('export ','')+'\n'+read('ui/return-proof.js')+'\n'+read('ui/material-return-document.js')+'\n'+read('ui/material-return-calculator.js')+'\n'+read('ui/material-returns.js')+'\nfunction calcPreview(){');
 // Route every native launch before any ordinary budget, stock, batch or load side effects.
 replace('async function lancar(){','async function lancar(){\n if(window.__smReturnCalcV973?.active())return window.__smReturnCalcV973.launch();');
 replace('function lancarComPacotesDigitados(){','function lancarComPacotesDigitados(){if(window.__smReturnCalcV973?.active())return window.__smReturnCalcV973.launch();');
 replace('function calcPreview(){','function calcPreview(){if(window.__smReturnCalcV973?.preview())return;');
 replace('function calcPreviewBaseV710(){','function calcPreviewBaseV710(){if(window.__smReturnCalcV973?.preview())return;');
 replace('function unitCalcPreviewV912(){','function unitCalcPreviewV912(){if(window.__smReturnCalcV973?.preview())return;');
 replace('function atualizarVolumeAntesLancamento(){','function atualizarVolumeAntesLancamento(){if(window.__smReturnCalcV973?.preview())return;');
 replace('function renderLancamentos(){','function renderLancamentos(){if(window.__smReturnCalcV973?.preview())return;');
 replace('  function documentoCargaConferenciaV401(gid){','  window.__smReturnLoadDocumentV974=gid=>{employeeRequireLoadAdmin();return documentoCargaConferenciaV401(gid);};\n  function documentoCargaConferenciaV401(gid){');
 replace('</head>','<style id="material-returns-style-v970">'+read('ui/material-returns.css')+'</style></head>');
 // Unknown routes are owner-only in the existing employee navigation policy.
 replace(" if(control.id==='sairInicioV492')return true;"," if(control.id==='sairInicioV492')return true;\n if(control.closest('#materialReturnsV970'))return parent.__smEmployeeMember()?.papel==='admin';");
 return app;
}
