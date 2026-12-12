import {readFileSync} from 'node:fs';
export function applyUnitWoodV910(app){
 if(app.includes('// UNIT_WOOD_V910'))return applyUnitModeButtonV911(app);
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
 const replace=(a,b)=>{if(!app.includes(a))throw Error('Cadastro unidade: trecho ausente '+a.slice(0,100));app=app.replace(a,()=>b);};
 replace('data-cadtipo="granel">m³ - A granel</button>','data-cadtipo="granel">m³ - A granel</button><button type="button" class="btn btn-secondary cadastro-tipo-btn" data-cadtipo="unidade">Unidade (un.)</button>');
 replace('<div id="campoCadProdutoM2"',read('ui/unit-wood.html')+'<div id="campoCadProdutoM2"');
 replace('<div class="card" id="painelCadastroGranelV383"','<div id="painelCadastroUnidadeV910" class="card" style="display:none"><h3>Madeiras por unidade</h3><div class="table-wrap"><table><thead><tr><th>Espécie</th><th>Produto</th><th>Bitola</th><th>Qualidade</th><th>Preço/un.</th><th>Estoque</th><th>Mínimo</th><th>Ações</th></tr></thead><tbody id="tbCadastroUnidadeV910"></tbody></table></div></div><div class="card" id="painelCadastroGranelV383"');
 replace('function aplicarTipoCadastro(tipo){','// UNIT_WOOD_V910\n'+read('public/unit-wood.mjs').replaceAll('export ','')+'\n'+read('ui/unit-wood.js')+'\nfunction aplicarTipoCadastro(tipo){');
 replace("cadastroTipo=tipo==='m2'", "cadastroTipo=tipo==='unidade'?'unidade':tipo==='m2'");
 replace("tipoCadastro:(x.tipoCadastro==='m2'", "tipoCadastro:x.tipoCadastro==='unidade'?'unidade':(x.tipoCadastro==='m2'");
 replace("  $('campoCadCmdp').style.display=(m3||linear)?'':'none';", "  $('campoCadCmdp').style.display=(m3||linear)?'':'none';\n  unitWoodFieldsV910(cadastroTipo==='unidade');");
 replace("$('btnSalvarMadeira').addEventListener('click',async()=>{", "$('btnSalvarMadeira').addEventListener('click',async()=>{\n  if(cadastroTipo==='unidade')return salvarCadastroUnidadeV910();");
 replace('function limparCadastro(manterTipo=true){','function limparCadastro(manterTipo=true){unitWoodClearV910();');
 replace("  $('cadProdutoM2').value=m.produto||'';", "  $('cadProdutoM2').value=m.produto||'';\n  $('cadUnidadeProdutoV910').value=m.tipoCadastro==='unidade'?m.produto||'':'';\n  $('cadUnidadeBitolaV910').value=m.bitolaUnidadeV910||'';\n  unitWoodEditReferenceV968(m);\n  $('cadUnidadeQualidadeV910').value=m.qualidade==='2ª'?'2ª':'1ª';");
 replace('function renderCadastro(){','function renderCadastro(){\n  unitWoodRenderV910();');
 replace("qualidade:x.qualidade||'',codigo:x.codigo", "qualidade:x.qualidade||'',bitolaUnidadeV910:x.bitolaUnidadeV910||'',codigo:x.codigo");
 return applyUnitModeButtonV911(app);
}

export function applyUnitModeButtonV911(app){
 if(app.includes('id="btnModoUnidadeV911"'))return app;
 const anchor='<button type="button" id="btnCubagemToras">Toras</button>';
 if(!app.includes(anchor))throw Error('Botão Unidade: painel de modos ausente.');
 app=app.replace(anchor,anchor+'<button type="button" id="btnModoUnidadeV911" disabled title="Lançamento por unidade em preparação" aria-label="Unidade — lançamento em preparação">Unidade</button>');
 return app.replace('</head>','<style id="unit-mode-button-v911">body.calc-fixa-v478 #calcFerramentasV492>.modo-medida{grid-template-columns:repeat(3,minmax(0,1fr))!important}#calcFerramentasV492 .modo-medida #btnModoUnidadeV911,#calculadora .modo-medida #btnModoUnidadeV911{grid-column:1 / -1;flex-basis:100%;cursor:default;opacity:.65}</style></head>');
}
