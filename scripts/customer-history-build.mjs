import {readFileSync} from 'node:fs';
export function applyCustomerHistoryV938(app,{enabled=true}={}){
 if(!enabled||app.includes('function mountCustomerHistoryV938('))return app;
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),replace=(a,b)=>{if(!app.includes(a))throw Error('Consulta cliente: trecho ausente '+a.slice(0,80));app=app.replace(a,()=>b);};
 replace('<button data-tab="cadastro">','<button data-tab="consultaClientesV938">Consulta do cliente</button><button data-tab="cadastro">');
 replace('<button class="pc-nav-btn" data-pcnav="cadastro">','<button class="pc-nav-btn" data-pcnav="consultaClientesV938"><span class="pc-nav-icon">👤</span>Consulta do cliente</button><button class="pc-nav-btn" data-pcnav="cadastro">');
 app=app.replace(/<button\b[^>]*data-inicio-destino="clientes"[^>]*>/,match=>'<button type="button" class="inicio-atalho-v464" data-inicio-destino="consultaClientesV938"><strong>Consulta do cliente</strong><span>Histórico, entregas e pagamentos</span></button>'+match);
 replace('<section id="cadastro" class="tab">',read('ui/customer-history.html')+'\n<section id="cadastro" class="tab">');
 replace('function calcPreview(){',read('public/customer-history-cache.mjs').replaceAll('export ','')+'\n'+read('public/customer-history.mjs').replace(/^import .*;\n/gm,'').replaceAll('export ','')+'\n'+read('ui/customer-history.js')+'\nfunction calcPreview(){');
 replace('</head>','<style id="customer-history-v938">'+read('ui/customer-history.css')+'</style></head>');
 replace("({crmV913:'crm',clientes:'clients'","({consultaClientesV938:'clients',crmV913:'crm',clientes:'clients'");
 replace(" if(control.closest('#crmV913,.crm-dialog'))"," if(control.closest('#consultaClientesV938,.customer-history-dialog'))return parent.__smEmployeeCan('clients',control.dataset.historyWrite==='1');\n if(control.closest('#crmV913,.crm-dialog'))");
 replace('window.__smCRM={','window.__smCRM={openHistory:history,');
 // Preserve explicit customer selection instead of guessing identity from the name.
 replace("function usarClienteV492(c){","function usarClienteV492(c){document.getElementById('orcCliente').dataset.customerIdV938=String(c.id);");
 const helper="function customerIdForBudgetV938(original){const name=chNameV938($('orcCliente').value),phone=crmPhone($('orcTelefone').value),id=$('orcCliente').dataset.customerIdV938;const chosen=listaClientesV492().find(c=>String(c.id)===id&&chNameV938(c.nome)===name&&crmPhone(c.telefone)===phone);if(chosen)return String(chosen.id);if(original?.clienteIdV938&&chNameV938(original.cliente)===name&&crmPhone(original.telefone)===phone)return original.clienteIdV938;return null;}\n";
 replace('async function guardarOrcamentoAtual(){',helper+'async function guardarOrcamentoAtual(){');
 replace('const atualizado={...original,cliente,clienteBusca:cliente,telefone,desconto,','const atualizado={...original,clienteIdV938:customerIdForBudgetV938(original),cliente,clienteBusca:cliente,telefone,desconto,');
 replace('const obj={id,cliente,clienteBusca:cliente,telefone,desconto,','const obj={id,clienteIdV938:customerIdForBudgetV938(null),cliente,clienteBusca:cliente,telefone,desconto,');
 replace("$('orcCliente').value=o.cliente||'';","$('orcCliente').dataset.customerIdV938=o.clienteIdV938||'';$('orcCliente').value=o.cliente||'';");
 replace("$('orcCliente').value=row.contact.name;","$('orcCliente').dataset.customerIdV938=row.contact.clientId||'';$('orcCliente').value=row.contact.name;");
 replace("select.add(new Option(c.nome,c.id))","select.add(new Option([c.nome,c.telefone,c.documento,c.cidade,c.id.slice(0,8)].filter(Boolean).join(' · '),c.id))");
 replace("const identificacao=[c.documento,c.cidade,c.uf]","const identificacao=[c.telefone,c.documento,c.cidade,c.uf,c.id.slice(0,8)]");
 replace("if(!cliente||!form)return;for(const[k]of camposClientesV492)","if(!cliente||!form)return;form.dataset.customerIdV938=String(cliente.id);for(const[k]of camposClientesV492)");
 const loadStart=app.indexOf('  async function salvarClienteV407(gid,idx){'),loadEnd=app.indexOf('  function ',loadStart+20);
 if(loadStart<0||loadEnd<0)throw Error('Consulta cliente: cadastro da carga ausente.');
 let load=app.slice(loadStart,loadEnd);
 load=load.replace('    novo.uf=novo.uf.toUpperCase();',"    novo.uf=novo.uf.toUpperCase();\n    const oldCustomer=itens[0]?.dadosClienteCargaV407,selectedCustomer=listaClientesV492().find(c=>String(c.id)===form.dataset.customerIdV938&&chNameV938(c.nome)===chNameV938(novo.nome)&&crmPhone(c.telefone)===crmPhone(novo.telefone)&&chDocV938(c.documento)===chDocV938(novo.documento));\n    novo.clienteIdV938=selectedCustomer?String(selectedCustomer.id):oldCustomer?.clienteIdV938&&chNameV938(oldCustomer.nome)===chNameV938(novo.nome)&&crmPhone(oldCustomer.telefone)===crmPhone(novo.telefone)&&chDocV938(oldCustomer.documento)===chDocV938(novo.documento)?oldCustomer.clienteIdV938:null;");
 app=app.slice(0,loadStart)+load+app.slice(loadEnd);
 return app;
}
