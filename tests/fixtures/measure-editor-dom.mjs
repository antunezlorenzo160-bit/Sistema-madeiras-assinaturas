// Small DOM fixture for deterministic editor events, focus and bubbling. No browser or Firebase.
export function measureEditorDocument(){
 let doc;
 class Element{
  constructor(tag){this.tagName=tag;this.children=[];this.parentNode=null;this.ownerDocument=doc;this.dataset={};this.style={};this.listeners={};this.value='';this.readOnly=false;this.disabled=false;this.selectionStart=0;}
  append(child){child.parentNode=this;this.children.push(child);}
  after(child){child.parentNode=this.parentNode;this.parentNode.children.splice(this.parentNode.children.indexOf(this)+1,0,child);}
  setAttribute(key,value){this[key]=value;}
  addEventListener(type,fn){(this.listeners[type]??=[]).push(fn);}
  dispatchEvent(event){if(!event.target)Object.defineProperty(event,'target',{value:this});for(const fn of this.listeners[event.type]||[])fn(event);if(event.bubbles&&this.parentNode)this.parentNode.dispatchEvent(event);return !event.defaultPrevented;}
  querySelectorAll(tag){return this.children.flatMap(child=>[...(child.tagName===tag?[child]:[]),...child.querySelectorAll(tag)]);}
  replaceChildren(){this.children=[];}
  removeChild(child){this.children.splice(this.children.indexOf(child),1);child.parentNode=null;}
  contains(node){return this===node||this.children.some(child=>child.contains(node));}
  setSelectionRange(a,b){this.selectionStart=a;this.selectionEnd=b;}
  focus(){if(doc.activeElement===this)return;const old=doc.activeElement;doc.activeElement=this;if(old)old.dispatchEvent(event('focusout',{relatedTarget:this,bubbles:true}));this.dispatchEvent(event('focus'));}
 }
 doc={activeElement:null,createElement:tag=>new Element(tag),getElementById:id=>[doc.head,doc.body,...doc.head.querySelectorAll('style')].find(el=>el.id===id)};doc.head=new Element('head');doc.body=new Element('body');return doc;
}
export function event(type,props={}){return {type,defaultPrevented:false,preventDefault(){this.defaultPrevented=true;},...props};}
export function type(input,text){input.focus();for(const data of text){const e=event('beforeinput',{data,inputType:'insertText'});input.dispatchEvent(e);if(!e.defaultPrevented){const p=input.selectionStart??input.value.length;input.value=input.value.slice(0,p)+data+input.value.slice(input.selectionEnd??p);input.setSelectionRange(p+data.length,p+data.length);input.dispatchEvent(event('input',{data,inputType:'insertText'}));}}}
