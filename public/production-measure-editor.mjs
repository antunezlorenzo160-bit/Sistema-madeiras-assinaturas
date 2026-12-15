// Editor shared by normal material and ready planed material. Storage stays in the original input.
export function productionMeasureGroupsV1013(value){
 const text=String(value||'').trim();if(!text)return [];
 const groups=[...text.matchAll(/\[([^\]]*)\]/g)].map(m=>m[1]);
 return (groups.length?groups:text.split(/\s*\.\.\s*/)).map(v=>v.trim().replace(/[xX×]/g,'×').replace(/\s*×\s*/g,'×')).filter(Boolean);
}
export function productionMeasureValueV1013(groups){
 const values=groups.map(v=>String(v).trim()).filter(Boolean);
 if(values.length===1&&/^\d+$/.test(values[0]))return values[0];
 return values.map(v=>'[ '+v.replace(/\s*[xX×]\s*/g,' × ')+' ]').join(' ');
}
export function mountProductionMeasuresV1013(source,{onCommit=()=>{}}={}){
 if(source.__measureEditorV1013)return source.__measureEditorV1013;
 const doc=source.ownerDocument;
 if(!doc.getElementById('productionMeasuresStyleV1013')){const style=doc.createElement('style');style.id='productionMeasuresStyleV1013';style.textContent='.prod-measures-v1013{display:flex;flex-wrap:wrap;gap:8px;min-height:48px;padding:8px;border:1px solid #496457;border-radius:9px;box-sizing:border-box;cursor:text}.prod-measure-brackets-v1014{display:inline-flex;align-items:center;gap:5px;max-width:100%;padding:4px;box-sizing:border-box;font-weight:700}.prod-measure-brackets-v1014>span{font-size:1.25em}.prod-measure-brackets-v1014>span[hidden]{display:none!important}.prod-measure-brackets-v1014[data-empty="true"]{border:1px dashed #6c8c78;border-radius:6px;font-weight:400}.prod-measures-v1013 input{font:inherit!important;box-sizing:border-box;max-width:100%;min-width:0!important;padding:5px 0!important;border:0!important;border-radius:0!important;background:transparent!important;color:inherit!important;margin:0!important;outline:none!important;box-shadow:none!important}.prod-measure-brackets-v1014:focus-within{outline:2px solid #dca634;outline-offset:1px}';doc.head.append(style);}
 const box=doc.createElement('div');box.className='prod-measures-v1013';box.setAttribute('role','group');box.setAttribute('aria-label','Peças e medidas reais usadas');
 source.type='hidden';source.after(box);let lastSaved=source.value;
 function inputs(){return [...box.querySelectorAll('input')];}
 function size(input){input.dataset.empty=String(!input.value);input.parentNode.dataset.empty=input.dataset.empty;for(const bracket of input.parentNode.querySelectorAll('span'))bracket.hidden=!input.value;input.style.width=Math.max(2,input.value.length+1,(!input.value?18:0))+'ch';}
 function sync(){const value=productionMeasureValueV1013(inputs().map(input=>input.value));if(value.length>800)return false;source.value=value;source.dispatchEvent(new Event('input',{bubbles:true}));return true;}
 function add(value=''){
  const input=doc.createElement('input');input.type='text';input.className='prod-material-input';input.value=value;input.readOnly=source.readOnly;input.disabled=source.disabled;input.autocomplete='off';input.spellcheck=false;input.maxLength=800;input.placeholder=inputs().length?'Outra medida':'Ex.: 1x5x15x5';input.setAttribute('aria-label','Quantidade × espessura (cm) × largura (cm) × comprimento (m)');const frame=doc.createElement('span');frame.className='prod-measure-brackets-v1014';const open=doc.createElement('span'),close=doc.createElement('span');open.textContent='[';close.textContent=']';open.setAttribute('aria-hidden','true');close.setAttribute('aria-hidden','true');frame.append(open);frame.append(input);frame.append(close);size(input);box.append(frame);frame.addEventListener('click',event=>{if(event.target!==input){event.preventDefault();input.focus();}});
  function next(){if(input.readOnly||input.disabled||!input.value.trim())return;sync();const all=inputs(),index=all.indexOf(input);(all[index+1]||add()).focus();}
  input.addEventListener('keydown',event=>{if(event.key===' '&&!event.isComposing){event.preventDefault();next();}});
  input.addEventListener('beforeinput',event=>{if(event.data===' '&&!event.isComposing){event.preventDefault();next();}});
  const update=event=>{
   if(event.isComposing)return;
   // Some mobile keyboards omit beforeinput; a trailing typed space still closes the chip.
   const advance=event.inputType==='insertText'&&/\s$/.test(input.value),position=input.selectionStart;
   input.value=input.value.replace(/[xX]/g,'×').trim();if(position!=null)input.setSelectionRange(Math.min(position,input.value.length),Math.min(position,input.value.length));
   if(!sync()){input.value=input.__lastValue||'';sync();}input.__lastValue=input.value;size(input);if(input.value&&inputs().at(-1)===input)add();if(advance)next();
  };
  input.addEventListener('input',update);
  input.addEventListener('compositionend',()=>update({inputType:'insertText',isComposing:false}));
  input.addEventListener('paste',event=>{
   if(input.readOnly||input.disabled)return;
   const text=event.clipboardData?.getData('text');if(!text||!/[\[\]]|\.\./.test(text))return;
   event.preventDefault();const groups=productionMeasureGroupsV1013(text),all=inputs(),index=all.indexOf(input),combined=all.slice(0,index).map(x=>x.value).concat(groups,all.slice(index+1).map(x=>x.value));if(productionMeasureValueV1013(combined).length>800)return;
   box.replaceChildren();combined.filter(Boolean).forEach(v=>add(v));add().focus();sync();
  });
  input.addEventListener('focus',()=>{input.__lastValue=input.value;});return input;
 }
 productionMeasureGroupsV1013(source.value).forEach(v=>add(v));add();
 box.addEventListener('click',event=>{if(event.target===box){event.preventDefault();inputs().at(-1)?.focus();}});
 box.addEventListener('focusout',event=>{if(source.readOnly||source.disabled)return;if(event.relatedTarget&&box.contains(event.relatedTarget))return;sync();if(source.value!==lastSaved){lastSaved=source.value;onCommit(source.value);}});
 source.__measureEditorV1013={box,value:()=>source.value};return source.__measureEditorV1013;
}
