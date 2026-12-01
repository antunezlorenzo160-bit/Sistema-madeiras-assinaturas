import {readFileSync} from 'node:fs';
export function applyCalculatorNumberFormatV903(app){
 if(app.includes('// CALCULATOR_NUMBER_FORMAT_V903'))return app;
 const a=app.indexOf('const $=id=>document.getElementById(id),moeda='),b=app.indexOf('\n',a);
 if(a<0||b<a)throw Error('Calculator number format: shared helpers changed');
 let line=app.slice(a,b);
 for(const [name,key,options]of [
  ['moeda','money',"{style:'currency',currency:'BRL'}"],
  ['num4','fixed4','{minimumFractionDigits:4,maximumFractionDigits:4}'],
  ['num2','fixed2','{minimumFractionDigits:2,maximumFractionDigits:2}'],
  ['numCm','cm','{minimumFractionDigits:0,maximumFractionDigits:2}'],
  ['numM1','fixed1','{minimumFractionDigits:1,maximumFractionDigits:1}']
 ]){
  const from=name+"=n=>Number(n||0).toLocaleString('pt-BR',"+options+')';
  if(!line.includes(from))throw Error('Calculator number format: helper changed '+name);
  line=line.replace(from,name+'=n=>calculatorNumberFormatsV903.'+key+'.format(Number(n||0))');
 }
 return app.slice(0,a)+'// CALCULATOR_NUMBER_FORMAT_V903\n'+readFileSync(new URL('../ui/calculator-number-format.js',import.meta.url),'utf8')+'\n'+line+app.slice(b);
}
