import {readFileSync} from 'node:fs';
export function applyCrmV913(app,{enabled=true}={}){
 if(!enabled||app.includes('// CRM_V913'))return app;
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
 const replace=(a,b)=>{if(!app.includes(a))throw Error('CRM: trecho ausente '+a.slice(0,100));app=app.replace(a,()=>b);};
 const area=(a,b,fn)=>{const start=app.indexOf(a),end=app.indexOf(b,start+a.length);if(start<0||end<0)throw Error('CRM: área ausente '+a);app=app.slice(0,start)+fn(app.slice(start,end))+app.slice(end);};
 replace('<button data-tab="cadastro">','<button data-tab="crmV913">CRM / Funil de vendas</button><button data-tab="cadastro">');
 replace('<button class="pc-nav-btn" data-pcnav="cadastro">','<button class="pc-nav-btn" data-pcnav="crmV913"><span class="pc-nav-icon">▥</span>CRM / Funil de vendas</button><button class="pc-nav-btn" data-pcnav="cadastro">');
 const home=/<button\b[^>]*data-inicio-destino="clientes"[^>]*>/;if(!home.test(app))throw Error('CRM: atalho inicial não encontrado.');app=app.replace(home,match=>'<button type="button" class="inicio-atalho-v464" data-inicio-destino="crmV913"><strong>CRM / Funil de vendas</strong><span>Atendimentos e próximos contatos</span></button>'+match);
 replace('<h2>Orçamento</h2><div class="grid">','<h2>Orçamento</h2><p id="crmBudgetDelivery" hidden></p><div class="grid">');
 replace('function renderOrcamento(){',"function renderOrcamento(){\n  window.__smCRM?.renderBudgetDelivery?.();");
 replace('<section id="cadastro" class="tab">',read('ui/crm.html')+'\n<section id="cadastro" class="tab">');
 const pure=read('public/crm-agenda.mjs').replace(/^import .*;\n/gm,'').replaceAll('export ','')+'\n'+read('public/crm.mjs').replace(/^import .*;\n/gm,'').replaceAll('export ','')+'\n'+read('public/crm-store.mjs').replace(/^import .*;\n/gm,'').replaceAll('export ','');
 replace('function calcPreview(){',pure+'\n'+read('public/crm-requote.mjs').replace(/^import .*;\n/gm,'').replaceAll('export ','')+'\n'+read('ui/crm-budget-recovery.js')+'\n'+read('ui/crm-document-view.js')+'\n'+read('ui/crm-core.js')+'\n'+read('ui/crm-public-settings.js')+'\n'+read('ui/crm.js')+'\n'+read('ui/crm-layout.js')+'\n'+read('ui/crm-agenda.js')+'\nfunction calcPreview(){');
 area('async function guardarOrcamentoAtual(){','async function abrirOrcamentoGuardado(',s=>{
  s=s.replace('  const reservaDigitada=',"  let crmDeliveryDate='';try{crmDeliveryDate=window.__smCRM?.budgetDeliveryDate?.()||'';}catch(error){return alert(error.message); }\n  const reservaDigitada=");
  s=s.replace("status:'pendente',criadoEm:Date.now(),itens:itensSalvos", "status:'pendente',criadoEm:Date.now(),itens:itensSalvos,...(crmDeliveryDate?{dataEntrega:crmDeliveryDate}:{})");
  for(const name of ['atualizado','obj']){const needle=`enfileirarOffline(COL.orcamentosGuardados,id,{...${name},atualizadoEm:agora});`;if(!s.includes(needle))throw Error('CRM: gravação de orçamento ausente '+name);s=s.replace(needle,needle+"\n      try{window.__smCRM?.onBudgetSaved(id,empresaV456);}catch(error){console.warn('crm_link_pending',error.message);}");}
  const missing="    alert('Não consegui localizar o pedido original para atualizar. Nada foi duplicado. Feche e abra o pedido novamente.');";
  if(!s.includes(missing))throw Error('CRM: recuperação do rascunho ausente.');
  s=s.replace(missing,'    await recuperarEdicaoOrcamentoCrmV914(id);');
  return s;
 });
 area('async function confirmarCompraOrcamento(id){','async function editarDataEntregaOrcamento(',s=>{const needle='  orcamentosGuardados=orcamentosGuardados.map(x=>x.id===id?atualizado:x);';if(!s.includes(needle))throw Error('CRM: confirmação original ausente.');return s.replace(needle,needle+"\n  try{window.__smCRM?.onDocumentChanged(id,empresaV456);}catch(error){console.warn('crm_stage_pending',error.message);}");});
 area('async function marcarPedidoEntregue(id){','async function reabrirConviteAssinaturaV683(',s=>{const needle='  orcamentosGuardados=orcamentosGuardados.map(x=>x.id===id?atualizado:x);';if(!s.includes(needle))throw Error('CRM: entrega original ausente.');return s.replace(needle,needle+"\n  try{window.__smCRM?.onDocumentChanged(id,empresaV456);}catch(error){console.warn('crm_stage_pending',error.message);}");});
 replace("  const entregaTopo=status==='pendente'?'':`<div class=\"pedido-data-entrega\">Data de entrega: <strong>${o.dataEntrega?dataEntregaBR(o.dataEntrega):'não definida'}</strong></div>`;","  const entregaRegistradaV947=Number(o.entregueEm||o.entregaRegistradaEm||0);\n  const entregaRealV947=entregaRegistradaV947>0&&Number.isFinite(+new Date(entregaRegistradaV947))?dataHoraCurta(entregaRegistradaV947):'data não registrada';\n  const entregaTopo=status==='pendente'?'':status==='entregue'?`<div class=\"pedido-data-entrega\">Entrega realizada: <strong>${entregaRealV947}</strong></div>${o.dataEntrega?`<div class=\"muted\">Entrega prevista: ${dataEntregaBR(o.dataEntrega)}</div>`:''}`:`<div class=\"pedido-data-entrega\">Entrega prevista: <strong>${o.dataEntrega?dataEntregaBR(o.dataEntrega):'a combinar'}</strong></div>`;");
 replace('</head>','<style id="crm-style-v913">'+read('ui/crm.css')+'</style></head>');
 return app;
}
