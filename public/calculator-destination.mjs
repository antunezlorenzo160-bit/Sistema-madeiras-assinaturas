// Preferences only: no Firebase access or business writes.
const calculatorModesV1040=['m3','m2','linear','granel','m3fechado','unidade'];
const calculatorDestinationsAllowedV1040=['orcamento','estoque1','estoque2','carga','plaina','transferencia'];
export function calculatorDestinationV1040(mode,value){
 const fallback=['granel','m3fechado'].includes(mode)?'orcamento':'carga';
 if(mode==='m3fechado')return ['orcamento','estoque1','estoque2'].includes(value)?value:'orcamento';
 if(!calculatorDestinationsAllowedV1040.includes(value))return fallback;
 if(value==='plaina'&&mode!=='m3')return fallback;
 return value;
}
export function calculatorDestinationsV1040(saved,legacy){
 const source=saved&&typeof saved==='object'&&!Array.isArray(saved)?saved:{};
 return Object.fromEntries(calculatorModesV1040.map(mode=>[mode,calculatorDestinationV1040(mode,
  Object.hasOwn(source,mode)?source[mode]:['granel','m3fechado'].includes(mode)?'orcamento':legacy)]));
}
