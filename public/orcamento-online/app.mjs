import {publicQuote,m3TypeChoicesV829} from '../public-quote.mjs';
const $=id=>document.getElementById(id),token=location.hash.slice(1),money=n=>(n/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}),storeKey='public_quote_pending_'+token;
let catalog=null,items=[],pending=null,busy=false;
try{pending=JSON.parse(sessionStorage.getItem(storeKey)||'null');if(pending?.token===token)items=pending.items;else pending=null;}catch{}
function status(text){$('status').textContent=text;}
function add(parent,tag,text){const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;}
function selected(){return catalog?.products.find(row=>row.id===$('product').value);}
function typeChoices(){const wood=selected();if(!wood)return;const old=$('type').value,choices=wood.tipoCadastro==='m3'?m3TypeChoicesV829(wood.bitolas,Number($('thickness').value)):wood.tipoCadastro==='linear'?wood.regrasLinear.map(row=>row.tipo).filter(Boolean):[];$('type').replaceChildren(...choices.map(value=>new Option(value,value)));if(choices.includes(old))$('type').value=old;$('type-label').hidden=!choices.length;$('type').required=choices.length>0;extras();}
function inputRow(){return {productId:$('product').value,quantity:$('quantity').value,length:$('length').value,width:$('width').value,thickness:$('thickness').value,type:$('type').value,cmdp:$('cmdp').checked,endireitamento:$('endireitamento').checked,aplainamento:$('aplainamento').checked,encaixe:$('encaixe').checked,friso:$('friso').checked};}
function preview(){if(!catalog||pending){$('item-preview').textContent='';return;}try{const row=publicQuote([inputRow()],catalog.products,catalog.services).items[0];$('item-preview').textContent='Este item: '+money(row.centavos)+' · Madeira: '+money(row.centavosMaterial)+' · Serviços: '+money(row.centavosServicos)+(row.compensarPerda?' · CMDP: '+row.comprimento+' m informado → '+row.comprimentoCobrado+' m calculado':'');}catch{$('item-preview').textContent='Preencha as medidas para ver o valor deste item.';}}
function extras(reset=false){
 const wood=selected();if(!wood)return;const kind=wood.tipoCadastro,rates=catalog.services||{},rule=wood.regrasLinear.find(row=>row.tipo===$('type').value);
 for(const [id,label,percent,available,visible]of [['endireitamento','end',rates.endireitamento,rates.endireitamento!==null&&rates.endireitamento!==undefined,kind==='m3'],['aplainamento','apl',rates.aplainamento,rates.aplainamento!==null&&rates.aplainamento!==undefined,kind==='m3'],['encaixe','enc',rule?.encaixePercentual,rule?.encaixeAtivo===true,kind==='linear'],['friso','friso',rule?.frisoPercentual,rule?.frisoAtivo===true,kind==='linear']]){
  $(label+'-label').hidden=!visible;$(id).disabled=!!pending||!visible||!available;if(reset||!visible||!available)$(id).checked=false;$(label+'-rate').textContent=available?'(+'+Number(percent).toLocaleString('pt-BR')+'%)':'(consulte a madeireira)';
 }
 const allowed=kind!=='unidade'&&wood.compensacaoPerdaAtiva;$('cmdp').disabled=!!pending||!allowed;if(reset)$('cmdp').checked=allowed;else if(!allowed)$('cmdp').checked=false;
 $('cmdp-state').textContent=allowed?'Você pode marcar ou desmarcar. Quando marcado, o cálculo usa o próximo múltiplo de 0,50 m.':'CMDP não está habilitado pela madeireira para este produto.';preview();
}
function productChanged(){const type=selected()?.tipoCadastro;for(const [id,on]of [['thickness',type==='m3'],['width',['m3','m2'].includes(type)],['length',type!=='unidade']]){$(id+'-label').hidden=!on;$(id).required=on;$(id).disabled=!on;}typeChoices();extras(true);}
function render(){
 $('items').replaceChildren();let quote;try{quote=items.length?publicQuote(items,catalog.products,catalog.services):{items:[],totalCents:0};}catch(error){status(error.message);$('interest').disabled=true;return;}
 quote.items.forEach((row,index)=>{const card=add($('items'),'article','');card.className='item';add(card,'strong',row.madeira);add(card,'p',row.quantidade+(row.tipoMedida==='unidade'?' un.':' pç')+(row.espessura?' · '+row.espessura+' cm esp.':'')+(row.largura?' · '+row.largura+' cm larg.':'')+(row.comprimento?' · '+row.comprimento+' m':'')+(row.tipoBitolaV829||row.produto?' · '+(row.tipoBitolaV829||row.produto):''));add(card,'p','Madeira: '+money(row.centavosMaterial));if(row.compensarPerda)add(card,'p','CMDP: '+row.comprimento+' m informado → '+row.comprimentoCobrado+' m calculado');for(const [flag,key,label,part]of [['endireitamento','precoEndireitamento','Endireitamento',1],['aplainamento','precoAplainamento','Aplainamento',2],['encaixe','encaixePercentual','Encaixe',3],['friso','frisoPercentual','Friso',4]])if(row[flag])add(card,'p',label+' (+'+Number(row[key]).toLocaleString('pt-BR')+'%): '+money(row.partesCentavos[part]));add(card,'strong','Total do item: '+money(row.centavos));const remove=add(card,'button','Retirar');remove.type='button';remove.disabled=!!pending;remove.onclick=()=>{items.splice(index,1);render();};});
 $('total').textContent=money(quote.totalCents);$('interest').disabled=!items.length||!!pending;
 for(const node of $('add-form').elements)node.disabled=!!pending;for(const id of ['thickness','width','length','type'])$(id).disabled=!!pending||$(id+'-label').hidden;extras();
 $('reload').disabled=busy;
 if(pending){$('contact').hidden=false;$('name').value=pending.name;$('phone').value=pending.phone;$('consent').checked=true;}
 $('name').readOnly=$('phone').readOnly=!!pending;$('consent').disabled=!!pending;
}
async function load(){busy=true;status('Carregando catálogo…');try{const response=await fetch('/.netlify/functions/public-quote?token='+encodeURIComponent(token));const result=await response.json();if(!response.ok)throw Error(result.error||'Catálogo indisponível.');catalog=result;$('company').textContent=catalog.name;document.title='Faça seu orçamento — '+catalog.name;$('terms').textContent=catalog.terms;$('product').replaceChildren(...catalog.products.map(row=>new Option(row.nome,row.id)));$('simulator').hidden=false;productChanged();render();status(pending?'Há uma solicitação aguardando confirmação. Tente enviar novamente; ela não será duplicada.':'Simule à vontade. Seus dados só serão solicitados se você quiser receber contato.');}catch(error){status(error.message);}finally{busy=false;$('reload').disabled=false;}}
function newSimulation(){
 if(busy||pending)return;
 items=[];sessionStorage.removeItem(storeKey);$('add-form').reset();$('contact-form').reset();$('reference').textContent='';
 $('success').hidden=$('ended').hidden=$('contact').hidden=true;$('simulator').hidden=false;
 if(catalog){productChanged();render();status('Nova simulação. A solicitação anterior continua com a madeireira.');}else load();
 $('simulator').scrollIntoView({behavior:'smooth'});
}
$('new-simulation').onclick=$('restart').onclick=newSimulation;
$('exit').onclick=()=>{
 if(busy||pending)return;
 $('success').hidden=$('simulator').hidden=$('contact').hidden=true;$('ended').hidden=false;$('contact-form').reset();status('Simulação encerrada.');
 if(history.length>1)history.back();else window.close();
};
$('product').onchange=productChanged;$('thickness').oninput=typeChoices;for(const id of ['width','length','quantity'])$(id).oninput=preview;$('type').onchange=()=>extras();for(const id of ['cmdp','endireitamento','aplainamento','encaixe','friso'])$(id).onchange=preview;
$('add-form').onsubmit=event=>{event.preventDefault();if(pending||!catalog)return;try{const input=inputRow();publicQuote([...items,input],catalog.products,catalog.services);items.push(input);$('quantity').value='1';render();status('Item adicionado. Você pode incluir outras madeiras e medidas.');}catch(error){status(error.message);}};
$('interest').onclick=()=>{$('contact').hidden=false;$('contact').scrollIntoView({behavior:'smooth'});$('name').focus({preventScroll:true});};
$('reload').onclick=async()=>{if(busy)return;if(pending){status('Tente enviar novamente a solicitação pendente antes de mudar os dados.');return;}await load();};
$('contact-form').onsubmit=async event=>{event.preventDefault();if(busy||!catalog)return;busy=true;$('send').disabled=true;status('Enviando sua solicitação…');try{
 if(!pending){const quote=publicQuote(items,catalog.products,catalog.services);pending={token,requestId:crypto.randomUUID(),name:$('name').value.trim(),phone:$('phone').value,consent:$('consent').checked,website:$('website').value,items:structuredClone(items),expectedCents:quote.totalCents};sessionStorage.setItem(storeKey,JSON.stringify(pending));render();}
 const response=await fetch('/.netlify/functions/public-quote',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(pending)});const result=await response.json();if(!response.ok){const error=Error(result.error||'Não foi possível enviar.');error.status=response.status;throw error;}
 sessionStorage.removeItem(storeKey);pending=null;items=[];$('simulator').hidden=$('contact').hidden=true;$('success').hidden=false;$('reference').textContent='Referência: '+result.reference;status('Enviado. Nenhum pedido, reserva ou cobrança foi criado.');
 }catch(error){status(error.message+(error.status?'':' Sua solicitação foi preservada. Tente enviar novamente.'));if([400,409].includes(error.status)){sessionStorage.removeItem(storeKey);pending=null;render();if(error.status===409)await load();}}
 finally{busy=false;$('send').disabled=false;}};
load();
