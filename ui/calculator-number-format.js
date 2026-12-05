// V903: reuse locale formatters; keep the original numeric conversion and rounding options.
function createCalculatorNumberFormatsV903(){
 return {
  money:new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}),
  fixed4:new Intl.NumberFormat('pt-BR',{minimumFractionDigits:4,maximumFractionDigits:4}),
  fixed2:new Intl.NumberFormat('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}),
  cm:new Intl.NumberFormat('pt-BR',{minimumFractionDigits:0,maximumFractionDigits:2}),
  fixed1:new Intl.NumberFormat('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})
 };
}
const calculatorNumberFormatsV903=createCalculatorNumberFormatsV903();
