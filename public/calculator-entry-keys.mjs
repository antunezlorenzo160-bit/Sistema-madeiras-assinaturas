// ENTRY_KEYS_V1051 — shortcuts add rows only; never confirm stock or financial records.
export function mobileEntryKeyboardV1051(view){return !!view.matchMedia?.('(pointer:coarse)').matches||view.innerWidth<=900;}
export function installDoublePointLaunchV1051(field,{view,active,launch,now=Date.now}){
 let previous=null,keyAt=null,busy=false;
 const reset=()=>{previous=null;};
 const enabled=()=>mobileEntryKeyboardV1051(view)&&active()&&!field.disabled&&!field.readOnly;
 const send=value=>{field.value=value.replace(/,/g,'.');reset();field.dispatchEvent(new view.Event('input',{bubbles:true}));busy=true;Promise.resolve().then(launch).finally(()=>{busy=false;}).catch(()=>{});};
 const point=event=>{if(!enabled()||event.isComposing)return false;if(busy){event.preventDefault();return true;}const at=now();if(previous&&at-previous.at<=600){event.preventDefault();send(previous.value);return true;}previous={at,value:field.value};return false;};
 if(mobileEntryKeyboardV1051(view)){field.type='text';field.inputMode='decimal';field.setAttribute('autocomplete','off');field.setAttribute('autocapitalize','off');field.spellcheck=false;}
 field.addEventListener('keydown',event=>{if(event.ctrlKey||event.altKey||event.metaKey||event.isComposing)return;if(event.key==='.'||event.key===','){if(event.repeat){event.preventDefault();return;}keyAt=now();if(point(event))keyAt=null;}else if(!['Unidentified','Process'].includes(event.key)&&event.keyCode!==229)reset();});
 field.addEventListener('beforeinput',event=>{if(event.isComposing)return;if(!['.',','].includes(event.data)||event.inputType&&event.inputType!=='insertText'){reset();return;}if(keyAt!==null&&now()-keyAt<120){keyAt=null;return;}point(event);});
 field.addEventListener('keyup',()=>{keyAt=null;});
 field.addEventListener('input',event=>{if(!enabled()||event.isComposing||busy)return;if(event.inputType&&event.inputType!=='insertText'){reset();return;}if(field.type==='text'&&/[.,]{2}$/.test(field.value)){send(field.value.slice(0,-2));return;}if(field.value.includes(','))field.value=field.value.replace(/,/g,'.');if(event.data&&!['.',','].includes(event.data))reset();});
 field.addEventListener('blur',reset);
}
