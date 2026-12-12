// Customer data belongs to this document; editing it does not overwrite the customer registry.
const BUDGET_CONTACT_FIELDS_V950=[['documento','CPF / CNPJ'],['email','E-mail'],['cep','CEP'],['logradouro','Rua / avenida'],['numero','Número'],['complemento','Complemento'],['bairro','Bairro'],['cidade','Cidade'],['uf','UF']];
function budgetSurchargeInputV950(baseCents){
 const text=String(document.getElementById('orcExtraV950')?.value||'').trim();
 if(text&&!/^\d+(?:[.,]\d{0,2})?$/.test(text))throw Error('Informe o acréscimo com até duas casas decimais.');
 const centavos=Math.round(Number(text.replace(',','.'))*100),descricao=String(document.getElementById('orcExtraDescricaoV950')?.value||'').trim();
 const tipo=document.getElementById('orcExtraTipoV951')?.value||'valor';
 return orderSurchargeV950({acrescimoV950:tipo==='percentual'?{tipo,percentual:Number(text.replace(',','.')),descricao}:{tipo,centavos,descricao}},baseCents);
}
function budgetContactV950(){return {nome:String(document.getElementById('orcCliente')?.value||'').trim(),telefone:String(document.getElementById('orcTelefone')?.value||'').trim(),...Object.fromEntries(BUDGET_CONTACT_FIELDS_V950.map(([key])=>[key,String(document.getElementById('orcContato_'+key+'V950')?.value||'').trim().slice(0,key==='uf'?2:180)]))};}
function budgetExtraSnapshotV950(){return {dadosCliente:budgetContactV950(),acrescimoV950:budgetSurchargeInputV950()};}
function budgetContactLinesV950(c={}){c=c||{};return [c.documento?'CPF / CNPJ: '+c.documento:'',[c.logradouro,c.numero,c.complemento,c.bairro].filter(Boolean).join(' · '),[[c.cidade,c.uf].filter(Boolean).join(' / '),c.cep?'CEP: '+c.cep:''].filter(Boolean).join(' · '),c.email?'E-mail: '+c.email:''].filter(Boolean);}
function budgetContactHtmlV950(c){return budgetContactLinesV950(c).map(line=>'<div class="muted">'+esc(line)+'</div>').join('');}
function fillBudgetExtrasV950(order={},contactOnly=false){
 const c=order.dadosCliente||order.clienteDados||{};
 for(const [key]of BUDGET_CONTACT_FIELDS_V950){const input=document.getElementById('orcContato_'+key+'V950');if(input)input.value=c[key]||'';}
 if(!contactOnly){const extra=orderSurchargeV950(order);document.getElementById('orcExtraTipoV951').value=extra.tipo||'valor';document.getElementById('orcExtraV950').value=extra.tipo==='percentual'?String(extra.percentual):extra.centavos?String(extra.centavos/100):'';document.getElementById('orcExtraDescricaoV950').value=extra.descricao;budgetSurchargeLabelV951();}
}
function budgetSurchargeLabelV951(){const percent=document.getElementById('orcExtraTipoV951')?.value==='percentual',label=document.getElementById('orcExtraLabelV951');if(label)label.textContent=percent?'Acréscimo (%)':'Acréscimo (R$)';}
function clearBudgetExtrasV950(){fillBudgetExtrasV950();}
function budgetExtrasSetupV950(){
 const fields=[...BUDGET_CONTACT_FIELDS_V950.map(([key])=>'orcContato_'+key+'V950'),'orcExtraV950','orcExtraDescricaoV950','orcExtraTipoV951'];
 try{fillBudgetExtrasV950(JSON.parse(window.__v456Local.getItem(STORAGE.cliente)||'{}'));}catch{}
 for(const id of fields)document.getElementById(id)?.addEventListener(id==='orcExtraTipoV951'?'change':'input',()=>{
  budgetSurchargeLabelV951();
  const error=document.getElementById('orcExtraErroV950');try{const extra=budgetExtraSnapshotV950();error.textContent='';const old=JSON.parse(window.__v456Local.getItem(STORAGE.cliente)||'{}');window.__v456Local.setItem(STORAGE.cliente,JSON.stringify({...old,...extra}));renderOrcamento();}catch(e){error.textContent=e.message;}
 });
 renderOrcamento();
}
setTimeout(budgetExtrasSetupV950,0);
