// V904: native typing is never intercepted; only derived-price work is coalesced.
let calculatorInputTimerV904=null,calculatorInputPriceV904=false;
function cancelarCalculoEntradaV904(){
 if(calculatorInputTimerV904!==null)clearTimeout(calculatorInputTimerV904);
 calculatorInputTimerV904=null;calculatorInputPriceV904=false;
}
function executarCalculoEntradaV904(){
 const price=calculatorInputPriceV904;cancelarCalculoEntradaV904();
 if(lotePacotesEmCurso)return;
 if(price&&(modoMedida==='m3'||modoMedida==='m3fechado'))atualizarPrecoBitolaCalculadora();else calcPreview();
}
function agendarCalculoEntradaV904(price=false){
 if(lotePacotesEmCurso)return;
 calculatorInputPriceV904||=price;
 if(calculatorInputTimerV904!==null)clearTimeout(calculatorInputTimerV904);
 calculatorInputTimerV904=setTimeout(executarCalculoEntradaV904,80);
 // Physical preview is cheap and still responds on the same input event.
 calcPreviewBaseV710();
}
