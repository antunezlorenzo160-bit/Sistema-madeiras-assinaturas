// Searchable UI for existing selects: preserves option values and the original change handlers.
export function selectSearchTextV1016(value){return String(value||'').normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('pt-BR').replace(/\s+/g,' ').trim();}
export function selectChoicesV1016(select,describe=()=>null){
 return [...select.options].map((option,index)=>{
  const description=describe(option)||{},group=option.parentElement?.tagName==='OPTGROUP'?option.parentElement:null;
  const title=String(description.title??option.label??option.textContent??''),detail=String(description.detail||group?.label||'');
  return {option,index,value:option.value,title,detail,disabled:option.disabled||!!group?.disabled,hidden:option.hidden||!!group?.hidden,search:selectSearchTextV1016(title+' '+detail+' '+(description.search||'')),selected:option.selected};
 });
}
export function filterSelectChoicesV1016(choices,query){
 const text=selectSearchTextV1016(query),digits=text.replace(/\D/g,''),numeric=digits&&/^[\d\s()+./-]+$/.test(text);
 return choices.filter(choice=>!choice.hidden&&(!text||(numeric?choice.search.replace(/\D/g,'').includes(digits):text.split(' ').every(term=>choice.search.includes(term)))));
}
export function applySelectChoicesV1016(select,indices){
 if(!select.isConnected||select.matches(':disabled'))return false;
 const wanted=new Set(indices),options=[...select.options],changed=options.some((option,index)=>option.selected!==wanted.has(index));
 if(!select.multiple&&wanted.size!==1)return false;
 for(const index of wanted){const option=options[index];if(!option||(!option.selected&&(option.disabled||option.hidden||option.parentElement?.disabled||option.parentElement?.hidden)))return false;}
 if(select.multiple&&options.some((option,index)=>(option.disabled||option.parentElement?.disabled)&&option.selected!==wanted.has(index)))return false;
 if(!changed)return false;
 options.forEach((option,index)=>{option.selected=wanted.has(index);});
 select.dispatchEvent(new Event('input',{bubbles:true}));select.dispatchEvent(new Event('change',{bubbles:true}));return true;
}
export function installSearchSelectV1016(doc,{describeOptions=()=>()=>null,context=()=>''}={}){
 if(doc.__searchSelectV1016)return doc.__searchSelectV1016;
 if(typeof doc.createElement('dialog').showModal!=='function')return {open(){},close(){}};
 const style=doc.createElement('style');style.textContent=`
 dialog.sm-select-picker-v1016[open]{display:grid!important;grid-template-rows:auto auto minmax(0,1fr) auto;gap:10px;box-sizing:border-box;width:min(520px,calc(100vw - 24px));max-width:calc(100vw - 24px);max-height:calc(100vh - 24px);max-height:calc(100dvh - 24px);margin:auto;padding:14px!important;border:1px solid #577264;border-radius:14px;background:var(--card,#14241b);color:var(--text,#eef5f0);font-family:inherit;overflow:hidden!important;box-shadow:0 16px 60px #0008}
 dialog.sm-select-picker-v1016:not([open]){display:none!important}.sm-select-picker-v1016::backdrop{background:#0009}
 .sm-select-picker-v1016 [hidden]{display:none!important}.sm-select-picker-v1016 .sm-select-head{display:flex;gap:12px;align-items:center;justify-content:space-between}.sm-select-picker-v1016 h3{font-size:18px!important;line-height:1.3;margin:0;overflow-wrap:anywhere}
 .sm-select-picker-v1016 input[type=search]{display:block!important;width:100%!important;box-sizing:border-box;min-width:0;min-height:42px;font-size:16px!important;padding:9px 10px!important;margin:0!important;border:1px solid #6b8475;border-radius:8px;background:transparent;color:inherit}
 .sm-select-picker-v1016 .sm-select-list{overflow-y:auto!important;overscroll-behavior:contain;touch-action:pan-y;min-height:0;max-height:55vh;max-height:55dvh}
 .sm-select-picker-v1016 button{font-family:inherit;cursor:pointer}.sm-select-picker-v1016 .sm-select-close,.sm-select-picker-v1016 .sm-select-more,.sm-select-picker-v1016 .sm-select-apply{width:auto!important;min-height:40px;flex-shrink:0;padding:8px 12px!important;margin:0!important;font-size:14px!important;border:1px solid #6b8475;border-radius:8px;background:transparent;color:inherit}
 .sm-select-picker-v1016 button.sm-select-option{display:block!important;text-align:left!important;box-sizing:border-box;width:100%!important;min-height:44px;padding:10px 8px!important;margin:0!important;border:0!important;border-bottom:1px solid #78908044!important;border-radius:0!important;background:transparent;color:inherit;white-space:normal!important;overflow-wrap:anywhere}
 .sm-select-picker-v1016 .sm-select-option strong{display:block;font-size:15px!important;font-weight:650;line-height:1.3}.sm-select-picker-v1016 .sm-select-option small{display:block;margin-top:3px;font-size:12px!important;line-height:1.4;opacity:.85;white-space:pre-line}
 .sm-select-picker-v1016 .sm-select-option[aria-selected=true]{background:#63ab8030!important;box-shadow:inset 3px 0 #d6b04a}.sm-select-picker-v1016 .sm-select-option:focus-visible{outline:2px solid #d6b04a;outline-offset:-2px}.sm-select-picker-v1016 button:disabled{opacity:.45;cursor:default}.sm-select-picker-v1016 .sm-select-foot{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;font-size:12px}
 `;doc.head.append(style);let current=null,serial=0;
 function add(parent,tag,text,className){const element=doc.createElement(tag);if(text!=null)element.textContent=text;if(className)element.className=className;parent.append(element);return element;}
 function open(select){
  if(select.matches(':disabled')||!select.isConnected)return;
  if(current?.source===select)return;if(current)current.dialog.close();
  // Keep focusin-based option loading (saved clients, dependent filters, etc.).
  select.focus({preventScroll:true});if(select.matches(':disabled')||!select.isConnected)return;
  const token=context(),dialog=doc.createElement('dialog');dialog.className='sm-select-picker-v1016';dialog.dataset.smSelectPicker='1';dialog.__smSelectSourceV1016=select;
  const label=select.getAttribute('aria-label')||[...(select.labels?.[0]?.childNodes||[])].filter(node=>node.nodeType===3).map(node=>node.textContent).join(' ').trim()||'Escolher opção';
  const head=add(dialog,'div',null,'sm-select-head'),title=add(head,'h3',label.slice(0,120)),close=add(head,'button','Fechar','sm-select-close');title.id='selectTitleV1016_'+(++serial);dialog.setAttribute('aria-labelledby',title.id);close.type='button';close.onclick=()=>dialog.close();
  const search=add(dialog,'input');search.type='search';search.placeholder='Buscar nas opções…';search.autocomplete='off';search.setAttribute('aria-label','Buscar nas opções');
  const list=add(dialog,'div',null,'sm-select-list');list.setAttribute('role','listbox');list.setAttribute('aria-label',label);if(select.multiple)list.setAttribute('aria-multiselectable','true');
  const foot=add(dialog,'div',null,'sm-select-foot'),status=add(foot,'span');status.setAttribute('role','status');const more=add(foot,'button','Mostrar mais','sm-select-more');more.type='button';
  const apply=select.multiple?add(foot,'button','Aplicar seleção','sm-select-apply'):null;if(apply)apply.type='button';
  const pending=new Set([...select.options].filter(option=>option.selected));let limit=80,choices=[],filtered=[];
  function refresh(){
   if(!select.isConnected||select.matches(':disabled')||token!==context()){dialog.close();return;}
   if([...pending].some(option=>![...select.options].includes(option))){pending.clear();for(const option of select.options)if(option.selected)pending.add(option);}
   const describe=describeOptions(select);choices=selectChoicesV1016(select,describe);filtered=filterSelectChoicesV1016(choices,search.value);const top=list.scrollTop;list.replaceChildren();
   for(const row of filtered.slice(0,limit)){
    const button=add(list,'button',null,'sm-select-option');button.type='button';button.disabled=row.disabled;button.setAttribute('role','option');button.setAttribute('aria-selected',String(pending.has(row.option)));add(button,'strong',row.title||'Sem seleção');if(row.detail)add(button,'small',row.detail);
    button.onclick=()=>{if(select.multiple){if(pending.has(row.option))pending.delete(row.option);else pending.add(row.option);refresh();list.querySelectorAll('button')[filtered.slice(0,limit).findIndex(x=>x.index===row.index)]?.focus();}else finish([row]);};
   }
   if(!filtered.length)add(list,'p',choices.some(row=>!row.hidden)?'Nenhuma opção encontrada.':'Nenhuma opção disponível.');
   status.textContent=filtered.length>limit?limit+' de '+filtered.length+' opções':filtered.length+' opção(ões)';more.hidden=filtered.length<=limit;list.scrollTop=top;
  }
  function finish(rows){
   if(token!==context()||!select.isConnected||select.matches(':disabled')){dialog.close();return;}
   // Options may have been rebuilt while the dialog was open. Never apply an old index to a new value.
   const indices=rows.map(row=>[...select.options].indexOf(row.option));if(indices.some(index=>index<0)){refresh();status.textContent='As opções foram atualizadas. Confira a seleção.';return;}
   if(token===context())applySelectChoicesV1016(select,indices);if(dialog.open)dialog.close();
  }
  more.onclick=()=>{limit+=80;refresh();};if(apply)apply.onclick=()=>finish(choices.filter(row=>pending.has(row.option)));
  search.oninput=()=>{limit=80;refresh();list.scrollTop=0;};
  dialog.addEventListener('keydown',event=>{
   if(event.isComposing)return;const buttons=[...list.querySelectorAll('button')].filter(button=>!button.disabled),index=buttons.indexOf(doc.activeElement);
   if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();buttons[event.key==='ArrowDown'?Math.min(index+1,buttons.length-1):Math.max(index-1,0)]?.focus();}
   if(event.key==='Enter'&&event.target===search){event.preventDefault();buttons[0]?.click();}
  });
  dialog.addEventListener('click',event=>{if(event.target!==dialog)return;const rect=dialog.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.close();});
  let observer;dialog.addEventListener('close',()=>{observer?.disconnect();if(current?.dialog===dialog)current=null;dialog.remove();});doc.body.append(dialog);current={source:select,dialog};refresh();dialog.showModal();search.focus({preventScroll:true});
  const Observer=doc.defaultView?.MutationObserver;if(Observer){observer=new Observer(refresh);observer.observe(select,{childList:true,subtree:true,attributes:true,attributeFilter:['disabled','selected','label','value','hidden']});}
 }
 function trigger(event){const select=event.target?.closest?.('select');if(!select||select.matches(':disabled')||select.dataset.nativeSelect==='1')return;if(event.type==='keydown'&&!['Enter',' ','ArrowDown','ArrowUp'].includes(event.key))return;event.preventDefault();if(event.type==='pointerdown'||event.type==='mousedown')return;open(select);}
 // Prevent the native popup on press, but open our dialog only after the tap completes.
 // Opening on pointerdown lets its release land on the new backdrop/options.
 for(const type of ['pointerdown','mousedown','click','keydown'])doc.addEventListener(type,trigger,true);
 doc.__searchSelectV1016={open,close:()=>current?.dialog.close()};return doc.__searchSelectV1016;
}
