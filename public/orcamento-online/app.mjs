import {publicQuote,m3TypeChoicesV829} from '../public-quote.mjs';
const $=id=>document.getElementById(id),token=location.hash.slice(1),money=n=>(n/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}),storeKey='public_quote_pending_'+token;
let catalog=null,items=[],pending=null,busy=false;
try{pending=JSON.parse(sessionStorage.getItem(storeKey)||'null');if(pending?.token===token)items=pending.items;else pending=null;}catch{}
function status(text){$('status').textContent=text;}
function add(parent,tag,text){const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;}
function selected(){return catalog?.products.find(row=>row.id===$('product').value);}
function typeChoices(){const wood=selected();if(!wood)return;const old=$('type').value,choices=wood.tipoCadastro==='m3'?m3TypeChoicesV829(wood.bitolas,Number($('thickness').value)):wood.tipoCadastro==='linear'?wood.regrasLinear.map(row=>row.tipo).filter(Boolean):[];$('type').replaceChildren(...choices.map(value=>new Option(value,value)));if(choices.includes(old))$('type').value=old;$('type-label').hidden=!choices.length;$('type').required=choices.length>0;}
function productChanged(){const type=selected()?.tipoCadastro;for(const [id,on]of [['thickness',type==='m3'],['width',['m3','m2'].includes(type)],['length',type!=='unidade']]){$(id+'-label').hidden=!on;$(id).required=on;$(id).disabled=!on;}typeChoices();}
function render(){
 $('items').replaceChildren();let quote;try{quote=items.length?publicQuote(items,catalog.products):{items:[],totalCents:0};}catch(error){status(error.message);$('interest').disabled=true;return;}
 quote.items.forEach((row,index)=>{const card=add($('items'),'article','');card.className='item';add(card,'strong',row.madeira);add(card,'p',row.quantidade+(row.tipoMedida==='unidade'?' un.':' pç')+(row.espessura?' · '+row.espessura+' cm esp.':'')+(row.largura?' · '+row.largura+' cm larg.':'')+(row.comprimento?' · '+row.comprimento+' m':'')+(row.tipoBitolaV829||row.produto?' · '+(row.tipoBitolaV829||row.produto):''));add(card,'p',money(row.centavos));const remove=add(card,'button','Retirar');remove.type='button';remove.disabled=!!pending;remove.onclick=()=>{items.splice(index,1);render();};});
 $('total').textContent=money(quote.totalCents);$('interest').disabled=!items.length||!!pending;
 for(const node of $('add-form').elements)node.disabled=!!pending;
 $('reload').disabled=busy;
 if(pending){$('contact').hidden=false;$('name').value=pending.name;$('phone').value=pending.phone;$('consent').checked=true;}
 $('name').readOnly=$('phone').readOnly=!!pending;$('consent').disabled=!!pending;
}
async function load(){busy=true;status('Carregando catálogo…');try{const response=await fetch('/.netlify/functions/public-quote?token='+encodeURIComponent(token));const result=await response.json();if(!response.ok)throw Error(result.error||'Catálogo indisponível.');catalog=result;$('company').textContent=catalog.name;document.title='Faça seu orçamento — '+catalog.name;$('terms').textContent=catalog.terms;$('product').replaceChildren(...catalog.products.map(row=>new Option(row.nome,row.id)));$('simulator').hidden=false;productChanged();render();status(pending?'Há uma solicitação aguardando confirmação. Tente enviar novamente; ela não será duplicada.':'Simule à vontade. Seus dados só serão solicitados se você quiser receber contato.');}catch(error){status(error.message);}finally{busy=false;$('reload').disabled=false;}}
$('product').onchange=productChanged;$('thickness').oninput=typeChoices;
$('add-form').onsubmit=event=>{event.preventDefault();if(pending||!catalog)return;try{const input={productId:$('product').value,quantity:$('quantity').value,length:$('length').value,width:$('width').value,thickness:$('thickness').value,type:$('type').value};publicQuote([...items,input],catalog.products);items.push(input);$('quantity').value='1';render();status('Item adicionado. Você pode incluir outras madeiras e medidas.');}catch(error){status(error.message);}};
$('interest').onclick=()=>{$('contact').hidden=false;$('contact').scrollIntoView({behavior:'smooth'});$('name').focus({preventScroll:true});};
$('reload').onclick=async()=>{if(busy)return;if(pending){status('Tente enviar novamente a solicitação pendente antes de mudar os dados.');return;}await load();};
$('contact-form').onsubmit=async event=>{event.preventDefault();if(busy||!catalog)return;busy=true;$('send').disabled=true;status('Enviando sua solicitação…');try{
 if(!pending){const quote=publicQuote(items,catalog.products);pending={token,requestId:crypto.randomUUID(),name:$('name').value.trim(),phone:$('phone').value,consent:$('consent').checked,website:$('website').value,items:structuredClone(items),expectedCents:quote.totalCents};sessionStorage.setItem(storeKey,JSON.stringify(pending));render();}
 const response=await fetch('/.netlify/functions/public-quote',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(pending)});const result=await response.json();if(!response.ok){const error=Error(result.error||'Não foi possível enviar.');error.status=response.status;throw error;}
 sessionStorage.removeItem(storeKey);pending=null;items=[];$('simulator').hidden=$('contact').hidden=true;$('success').hidden=false;$('reference').textContent='Referência: '+result.reference;status('Enviado. Nenhum pedido, reserva ou cobrança foi criado.');
 }catch(error){status(error.message+(error.status?'':' Sua solicitação foi preservada. Tente enviar novamente.'));if([400,409].includes(error.status)){sessionStorage.removeItem(storeKey);pending=null;render();if(error.status===409)await load();}}
 finally{busy=false;$('send').disabled=false;}};
load();
