// ENTRY_KEYS_V1051 — PC Enter launches, Space advances; mobile Next advances, two dots launch.
(() => {
 const numericFields=new Set(['unitThicknessV962','unitWidthV962','unitLengthV962','largura','espessura','comprimento','quantidade','pacotesAdicionar','volumeGranelV384','volumeFechadoV387','granelLargura','granelComprimento','granelAltura']);
 const calculator=()=>document.getElementById('calculadora');
 const active=()=>calculator()?.classList.contains('active');
 const launchRow=()=>{const button=document.getElementById('btnLancar');if(button&&!button.disabled&&button.offsetParent!==null){document.getElementById('calcKeyboardNoticeV1054')?.remove();button.click();return;}let notice=document.getElementById('calcKeyboardNoticeV1054');if(!notice){notice=document.createElement('p');notice.id='calcKeyboardNoticeV1054';notice.className='note';notice.setAttribute('role','status');(button?.parentElement||calculator())?.append(notice);}notice.textContent=window.__smRecordStorageFailureV779||window.__smPacketPersistencePendingV778?'O lançamento aguarda gravação neste aparelho. Preserve esta página e use Tentar salvar sem lançar novamente. As medidas foram mantidas.':'Lançamento indisponível. Confira o aviso da calculadora. As medidas foram mantidas.';};
 const usable=id=>{const field=document.getElementById(id);return field&&!field.disabled&&!field.readOnly&&field.offsetParent!==null;};
 const next=id=>{
  const closed=document.body.classList.contains('modo-fechado-v387'),unit=document.body.classList.contains('calc-unit-v912');
  const order={espessura:closed?['comprimento']:['largura','comprimento'],largura:['comprimento'],comprimento:closed?['volumeFechadoV387']:['quantidade'],quantidade:unit?['unitWidthV962','unitLengthV962']:['largura','comprimento','volumeGranelV384'],unitThicknessV962:['unitWidthV962'],unitWidthV962:['unitLengthV962'],unitLengthV962:['quantidade'],volumeFechadoV387:['espessura','comprimento'],volumeGranelV384:['quantidade','volumeGranelV384'],granelLargura:['granelComprimento'],granelComprimento:['granelAltura'],granelAltura:['quantidade'],pacotesAdicionar:['largura','comprimento']};
  const target=(order[id]||[]).find(usable);if(target){const field=document.getElementById(target);field.focus({preventScroll:true});try{field.select();}catch{}}
 };
 document.addEventListener('keydown',event=>{
  const enter=event.key==='Enter'||event.key==='Go',space=event.code==='Space'||event.key===' '||event.key==='Spacebar';
  if((!enter&&!space)||event.defaultPrevented||event.isComposing||event.ctrlKey||event.altKey||event.metaKey||event.shiftKey||!active())return;
  const target=event.target;
  if(!target||!calculator().contains(target)||target.tagName!=='INPUT'||!numericFields.has(target.id)||target.disabled||target.readOnly||target.closest?.('dialog[open],[role="dialog"],[aria-modal="true"]'))return;
  const mobile=mobileEntryKeyboardV1051(window);if(space&&mobile)return;
  event.preventDefault();event.stopImmediatePropagation();if(event.repeat)return;
  if(enter&&!mobile)launchRow();else next(target.id);
 },true);
 const prepared=new WeakSet();
 const prepare=field=>{if(!field||field.tagName!=='INPUT'||!numericFields.has(field.id)||!calculator()?.contains(field)||prepared.has(field))return;prepared.add(field);field.setAttribute('enterkeyhint',mobileEntryKeyboardV1051(window)?'next':'enter');installDoublePointLaunchV1051(field,{view:window,active,launch:launchRow});};
 for(const id of numericFields)prepare(document.getElementById(id));
 document.addEventListener('focusin',event=>prepare(event.target),true);
})();
