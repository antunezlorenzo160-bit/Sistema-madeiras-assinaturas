// ENTRY_KEYS_V1051 — PC Enter launches, Space advances; mobile Next advances, two dots launch.
(() => {
 const numericFields=new Set(['unitThicknessV962','unitWidthV962','unitLengthV962','largura','espessura','comprimento','quantidade','pacotesAdicionar','volumeGranelV384','volumeFechadoV387','granelLargura','granelComprimento','granelAltura']);
 const calculator=()=>document.getElementById('calculadora');
 const active=()=>calculator()?.classList.contains('active');
 const usable=id=>{const field=document.getElementById(id);return field&&!field.disabled&&!field.readOnly&&field.offsetParent!==null;};
 const next=id=>{
  const closed=typeof modoMedida!=='undefined'&&modoMedida==='m3fechado',unit=typeof modoMedida!=='undefined'&&modoMedida==='unidade';
  const order={espessura:closed?['comprimento']:['largura','comprimento'],largura:['comprimento'],comprimento:closed?['volumeFechadoV387']:['quantidade'],quantidade:unit?['unitWidthV962','unitLengthV962']:['largura','comprimento','volumeGranelV384'],unitThicknessV962:['unitWidthV962'],unitWidthV962:['unitLengthV962'],unitLengthV962:['quantidade'],volumeFechadoV387:['espessura','comprimento'],volumeGranelV384:['quantidade','volumeGranelV384'],granelLargura:['granelComprimento'],granelComprimento:['granelAltura'],granelAltura:['quantidade'],pacotesAdicionar:['largura','comprimento']};
  const target=(order[id]||[]).find(usable);if(target){const field=document.getElementById(target);field.focus({preventScroll:true});try{field.select();}catch{}}
 };
 document.addEventListener('keydown',event=>{
  const enter=event.key==='Enter'||event.key==='Go',space=event.code==='Space'||event.key===' '||event.key==='Spacebar';
  if((!enter&&!space)||event.defaultPrevented||event.isComposing||event.ctrlKey||event.altKey||event.metaKey||event.shiftKey||!active())return;
  const target=event.target,launch=document.getElementById('btnLancar');
  if(!launch||launch.disabled||launch.offsetParent===null||!target||!calculator().contains(target)||target.tagName!=='INPUT'||!numericFields.has(target.id)||target.disabled||target.readOnly||target.closest?.('dialog[open],[role="dialog"],[aria-modal="true"]'))return;
  const mobile=mobileEntryKeyboardV1051(window);if(space&&mobile)return;
  event.preventDefault();event.stopImmediatePropagation();if(event.repeat)return;
  if(enter&&!mobile)launch.click();else next(target.id);
 },true);
 const prepared=new WeakSet();
 const prepare=field=>{if(!field||field.tagName!=='INPUT'||!numericFields.has(field.id)||!calculator()?.contains(field)||prepared.has(field))return;prepared.add(field);field.setAttribute('enterkeyhint',mobileEntryKeyboardV1051(window)?'next':'enter');installDoublePointLaunchV1051(field,{view:window,active,launch:()=>{const button=document.getElementById('btnLancar');if(button&&!button.disabled&&button.offsetParent!==null)button.click();}});};
 for(const id of numericFields)prepare(document.getElementById(id));
 document.addEventListener('focusin',event=>prepare(event.target),true);
})();
