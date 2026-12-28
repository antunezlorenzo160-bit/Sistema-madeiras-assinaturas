// CALCULATOR_DESTINATION_V1040 — scoped device preferences and DOM text only.
let preferenciasDestinoSalvasV1040=true;
function lerDestinosCalculadoraV1040(){
 let saved;
 try{saved=JSON.parse(window.__v456Local.getItem('destinos_calculadora_v1040')||'null');}catch(_){}
 const preferences=calculatorDestinationsV1040(saved,window.__v456Local.getItem('destino_lancamento_v1'));
 try{window.__v456Local.setItem('destinos_calculadora_v1040',JSON.stringify(preferences));}catch(_){preferenciasDestinoSalvasV1040=false;}
 return preferences;
}
const destinosCalculadoraV1040=lerDestinosCalculadoraV1040();
let destinoAtual='carga';
function limparAvisoItemOrcamentoV1040(){
 const status=document.getElementById('calcOrcamentoStatusV1040');if(status)status.textContent='';
}
function restaurarDestinoCalculadoraV1040(){
 limparAvisoItemOrcamentoV1040();
 const radios=[...document.querySelectorAll('input[name="destinoLancamento"]')];
 const value=calculatorDestinationV1040(modoMedida,destinosCalculadoraV1040[modoMedida]);
 const target=radios.find(r=>r.value===value&&!r.disabled)||radios.find(r=>r.checked&&!r.disabled)||radios.find(r=>!r.disabled);
 if(target){target.checked=true;destinoAtual=target.value;}
}
function lembrarDestinoCalculadoraV1040(value){
 const destination=calculatorDestinationV1040(modoMedida,value);
 destinosCalculadoraV1040[modoMedida]=destination;
 destinoAtual=destination;
 const radio=[...document.querySelectorAll('input[name="destinoLancamento"]')].find(r=>r.value===destination);
 if(radio)radio.checked=true;
 try{
  window.__v456Local.setItem('destinos_calculadora_v1040',JSON.stringify(destinosCalculadoraV1040));
  window.__v456Local.setItem('destino_lancamento_v1',destination);
  preferenciasDestinoSalvasV1040=true;
 }catch(_){preferenciasDestinoSalvasV1040=false;}
 const status=document.getElementById('calcOrcamentoStatusV1040');if(status)status.textContent='';
 atualizarOrientacaoCalculadoraV1040();
}
function atualizarOrientacaoCalculadoraV1040(){
 const destination=document.querySelector('input[name="destinoLancamento"]:checked')?.value||destinoAtual;
 const budget=destination==='orcamento';
 const note=document.getElementById('calcDestinoNotaV1040'),button=document.getElementById('btnLancar'),link=document.getElementById('calcAbrirOrcamentoV1040'),status=document.getElementById('calcOrcamentoStatusV1040');
 if(link)link.hidden=!budget;
 if(status)status.hidden=!budget;
 const modeLabel=({m3:'m³',m2:'m²',linear:'metros lineares',granel:'granel',m3fechado:'m³ fechado',unidade:'unidades'})[modoMedida]||'atual';
 const destinationLabel=({orcamento:'Orçamento',estoque1:'Estoque 1',estoque2:'Estoque 2',carga:'Carga',plaina:'Plaina',transferencia:'Transferência'})[destination]||'Selecione um destino';
 if(note)note.textContent='Destino: '+destinationLabel+'. '+(preferenciasDestinoSalvasV1040?'A escolha fica lembrada para '+modeLabel+' neste aparelho.':'Não foi possível lembrar a escolha para a próxima sessão.')+(budget?' Ao lançar, o item entra no orçamento em edição. Para finalizar, abra Orçamentos e toque em “Guardar orçamento”.':'');
 if(button&&!lotePacotesEmCurso){
  const action=modoMedida==='m2'&&contadorPacotesLigado?'Adicionar pacote ao orçamento':'Adicionar ao orçamento';
  button.textContent=budget?action:modoMedida==='unidade'?'Lançar unidades':modoMedida==='granel'?'Lançar m³':modoMedida==='m3fechado'?'Lançar m³ fechado':modoMedida==='linear'?'Lançar':modoMedida==='m2'?(contadorPacotesLigado?'Lançar pacote':'Lançar m²'):'Lançar peça';
  if(budget)button.setAttribute('aria-describedby','calcDestinoNotaV1040');else button.removeAttribute('aria-describedby');
 }
}
function informarItemOrcamentoV1040(){
 const status=document.getElementById('calcOrcamentoStatusV1040');
 if(status){status.hidden=false;status.textContent='Item adicionado ao orçamento em edição. Abra o orçamento para conferir e guardar.';}
}
restaurarDestinoCalculadoraV1040();
atualizarOrientacaoCalculadoraV1040();
