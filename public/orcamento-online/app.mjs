import {publicAccessFetch} from '../public-access-wait.mjs?v=1032';
import {linearWidthEnabledV921} from '../linear-reference.mjs';
import {publicQuote,m3TypeChoicesV829,PUBLIC_QUOTE_MODES,publicModeProducts} from '../public-quote.mjs';
const $=id=>document.getElementById(id),token=location.hash.slice(1),money=n=>(n/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}),storeKey='public_quote_pending_'+token;
let catalog=null,items=[],pending=null,busy=false,mode='m3',modeReady=false;
try{pending=JSON.parse(sessionStorage.getItem(storeKey)||'null');if(pending?.token===token)items=pending.items;else pending=null;}catch{}
function status(text){$('status').textContent=text;}
function add(parent,tag,text){const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;}
function selected(){return catalog?.products.find(row=>row.id===$('product').value);}
function modeChoices(){const select=$('quote-mode');if(!select.options.length)select.replaceChildren(...Object.entries(PUBLIC_QUOTE_MODES).map(([value,label])=>new Option(label,value)));select.value=mode;select.disabled=!!pending;}
$('quote-mode').onchange=()=>{if(busy||pending){$('quote-mode').value=mode;return;}mode=$('quote-mode').value;selectModeProducts();modeChoices();};

function selectModeProducts(){
 const products=publicModeProducts(catalog.products,mode);$('product').replaceChildren(...products.map(row=>new Option(row.nome,row.id)));$('add-form').hidden=!products.length;$('mode-empty').hidden=!!products.length;
 $('mode-empty').textContent='A madeireira ainda não publicou produtos para '+PUBLIC_QUOTE_MODES[mode]+'. Você pode escolher outra modalidade.';
 $('mode-note').textContent=mode==='granel'?'Informe o volume em m³ ou meça a pilha em metros.':mode==='m3fechado'?'Informe o volume fechado em m³ e as medidas de referência. O comprimento informado não garante que todo o volume seja fornecido nessa medida. O balanço entre comprimentos será definido com o vendedor e poderá alterar o valor.':mode==='m3'?'Espessura e largura em cm; comprimento em metros.':mode==='m2'?'Largura em cm e comprimento em metros.':mode==='linear'?'Comprimento em metros e quantidade de peças.':mode==='unidade'?'Preço por unidade do produto cadastrado.':'';
 $('quantity').value='1';productChanged();
}

function typeChoices(){const wood=selected();if(!wood)return;const old=$('type').value,choices=wood.tipoCadastro==='m3'?m3TypeChoicesV829(wood.bitolas,Number($('thickness').value)):wood.tipoCadastro==='linear'?wood.regrasLinear.map(row=>row.tipo).filter(Boolean):[];$('type').replaceChildren(...choices.map(value=>new Option(value,value)));if(choices.includes(old))$('type').value=old;$('type-label').hidden=!choices.length;$('type').required=choices.length>0;$('type').disabled=!!pending||!choices.length;extras();}
function inputRow(){return {mode,productId:$('product').value,volume:$('volume').value,bulkMethod:$('bulk-method').value,bulkWidth:$('bulk-width').value,bulkLength:$('bulk-length').value,bulkHeight:$('bulk-height').value,quantity:$('quantity').value,length:$('length').value,width:$('width').value,thickness:$('thickness').value,type:$('type').value,endireitamento:$('endireitamento').checked,aplainamento:$('aplainamento').checked,encaixe:$('encaixe').checked,friso:$('friso').checked};}
function preview(){if(!catalog||pending){$('item-preview').textContent='';return;}try{const row=publicQuote([...items,inputRow()],catalog.products,catalog.services,catalog.pricePolicy).items.at(-1);$('item-preview').textContent='Este item: '+money(row.centavos)+' · Madeira: '+money(row.centavosMaterial)+' · Serviços: '+money(row.centavosServicos)+(row.priceTierV1?' · Preço de '+row.priceTierV1:'')+(row.priceWarningV1?' · '+row.priceWarningV1:'')+(row.compensarPerda?' · CMDP: '+row.comprimento+' m informado → '+row.comprimentoCobrado+' m calculado':'');}catch{$('item-preview').textContent='Preencha as medidas para ver o valor deste item.';}}
function linearWidthFields(){
 const wood=selected(),linear=wood?.tipoCadastro==='linear',rule=wood?.regrasLinear.find(row=>row.tipo===$('type').value),proportional=linear&&linearWidthEnabledV921(rule),standard=linear&&!proportional;
 const visible=linear||['m3','m2'].includes(wood?.tipoCadastro);$('width-label').hidden=!visible;$('width').hidden=standard;$('width').disabled=!!pending||!visible||standard;$('width').required=visible&&!standard&&mode!=='m3fechado';$('width-standard').hidden=!standard;$('width-standard').disabled=!!pending||!standard;
 $('width-title').textContent=standard?'Largura':mode==='m3fechado'?'Largura (cm) — opcional':'Largura (cm)';$('linear-width-options').replaceChildren();
 for(const row of proportional?rule.largurasLinearV921||[]:[]){const option=document.createElement('option');option.value=String(row.widthCm);option.label=String(row.widthCm)+' cm';$('linear-width-options').append(option);}
 $('linear-width-note').hidden=!linear;$('linear-width-note').textContent=standard?'Produto padrão: o preço por metro não depende da largura.':'Informe a largura em cm. O preço acompanha a proporção da largura cadastrada mais próxima.';
}
function extras(reset=false){
 const wood=selected();if(!wood)return;linearWidthFields();const kind=wood.tipoCadastro,rates=catalog.services||{},rule=wood.regrasLinear.find(row=>row.tipo===$('type').value);
 for(const [id,label,percent,available,visible]of [['endireitamento','end',rates.endireitamento,rates.endireitamento!==null&&rates.endireitamento!==undefined,kind==='m3'&&mode!=='m3fechado'],['aplainamento','apl',rates.aplainamento,rates.aplainamento!==null&&rates.aplainamento!==undefined,kind==='m3'&&mode!=='m3fechado'],['encaixe','enc',rule?.encaixePercentual,rule?.encaixeAtivo===true,kind==='linear'],['friso','friso',rule?.frisoPercentual,rule?.frisoAtivo===true,kind==='linear']]){
  $(label+'-label').hidden=!visible;$(id).disabled=!!pending||!visible||!available;if(reset||!visible||!available)$(id).checked=false;$(label+'-rate').textContent=available?'(+'+Number(percent).toLocaleString('pt-BR')+'%)':'(consulte a madeireira)';
 }
 const allowed=['m3','m2','linear'].includes(kind)&&mode!=='m3fechado'&&wood.compensacaoPerdaAtiva;
 $('cmdp-state').textContent=allowed?'CMDP aplicado conforme a configuração da madeireira: o cálculo usa o próximo múltiplo de 0,50 m. Essa regra não pode ser alterada pelo cliente.':'CMDP não está habilitado pela madeireira para este produto.';preview();
}
function volumeFields(){
 const bulk=mode==='granel',closed=mode==='m3fechado',byDimensions=bulk&&$('bulk-method').value==='dimensions';$('volume-fields').hidden=!bulk&&!closed;$('bulk-method-label').hidden=!bulk;
 for(const [id,visible]of [['volume',closed||bulk&&!byDimensions],['bulk-width',byDimensions],['bulk-length',byDimensions],['bulk-height',byDimensions]]){$(id+'-label').hidden=!visible;$(id).disabled=!!pending||!visible;$(id).required=visible;}
 $('services-block').hidden=bulk||closed;preview();
}
function productChanged(){const type=selected()?.tipoCadastro,closed=mode==='m3fechado';for(const [id,on]of [['thickness',type==='m3'],['width',['m3','m2'].includes(type)],['length',['m3','m2','linear'].includes(type)],['quantity',!['granel','m3fechado'].includes(mode)]]){$(id+'-label').hidden=!on;$(id).required=on&&!(closed&&id==='width');$(id).disabled=!!pending||!on;}
 $('width-title').textContent=closed?'Largura (cm) — opcional':'Largura (cm)';typeChoices();volumeFields();extras(true);}

function render(){
 $('items').replaceChildren();let quote;try{quote=items.length?publicQuote(items,catalog.products,catalog.services,catalog.pricePolicy):{items:[],totalCents:0};}catch(error){status(error.message);$('interest').disabled=true;return;}
 quote.items.forEach((row,index)=>{const card=add($('items'),'article','');card.className='item';add(card,'strong',row.madeira);add(card,'p',(row.vendaFechadaM3||row.tipoMedida==='granel'?(row.vendaFechadaM3?'Volume fechado: ':'A granel: ')+Number(row.volume).toLocaleString('pt-BR',{maximumFractionDigits:4})+' m³':row.quantidade+(row.tipoMedida==='unidade'?' un.':' pç'))+(row.espessura?' · '+row.espessura+' cm esp.':'')+(row.largura?' · '+row.largura+' cm larg.':row.tipoMedida==='linear'?' · Padrão':'')+(row.comprimento?' · '+row.comprimento+' m':'')+(row.tipoBitolaV829||row.produto?' · '+(row.tipoBitolaV829||row.produto):''));if(row.bulkDimensions)add(card,'p','Pilha: '+row.bulkDimensions.width+' m × '+row.bulkDimensions.length+' m × '+row.bulkDimensions.height+' m');add(card,'p','Madeira: '+money(row.centavosMaterial));if(row.priceTierV1)add(card,'p','Preço de '+row.priceTierV1+(row.priceWarningV1?' · '+row.priceWarningV1:''));if(row.compensarPerda)add(card,'p','CMDP: '+row.comprimento+' m informado → '+row.comprimentoCobrado+' m calculado');for(const [flag,key,label,part]of [['endireitamento','precoEndireitamento','Endireitamento',1],['aplainamento','precoAplainamento','Aplainamento',2],['encaixe','encaixePercentual','Encaixe',3],['friso','frisoPercentual','Friso',4]])if(row[flag])add(card,'p',label+' (+'+Number(row[key]).toLocaleString('pt-BR')+'%): '+money(row.partesCentavos[part]));add(card,'strong','Total do item: '+money(row.centavos));const remove=add(card,'button','Retirar');remove.type='button';remove.disabled=!!pending;remove.onclick=()=>{items.splice(index,1);render();};});
 $('total').textContent=money(quote.totalCents);$('interest').disabled=!items.length||!!pending;
 for(const node of $('add-form').elements)node.disabled=!!pending;for(const id of ['thickness','width','length','type','quantity','volume','bulk-width','bulk-length','bulk-height'])$(id).disabled=!!pending||$(id+'-label').hidden;extras();modeChoices();
 $('reload').disabled=busy;
 if(pending){$('contact').hidden=false;$('name').value=pending.name;$('phone').value=pending.phone;$('consent').checked=true;}
 $('name').readOnly=$('phone').readOnly=!!pending;$('consent').disabled=!!pending;
}
async function load(){busy=true;status('Carregando catálogo…');try{const response=await publicAccessFetch('/.netlify/functions/public-quote?token='+encodeURIComponent(token));const result=await response.json();if(!response.ok)throw Error(result.error||'Catálogo indisponível.');catalog=result;$('company').textContent=catalog.name;document.title='Faça seu orçamento — '+catalog.name;$('terms').textContent=catalog.terms;const units={m3:'m³',m2:'m²',linear:'m lineares'},limits=Object.entries(catalog.pricePolicy?.limits||{}).map(([key,value])=>'Até '+Number(value).toLocaleString('pt-BR',{maximumFractionDigits:8})+' '+units[key]+': varejo; acima: atacado.');$('price-policy-note').textContent=catalog.pricePolicy?.enabled?limits.join(' '):'Preços de varejo. A madeireira não habilitou limites de atacado nesta simulação.';if(!modeReady){mode=Object.keys(PUBLIC_QUOTE_MODES).find(key=>publicModeProducts(catalog.products,key).length)||'m3';modeReady=true;}$('simulator').hidden=false;selectModeProducts();modeChoices();render();status(pending?'Há uma solicitação aguardando confirmação. Tente enviar novamente; ela não será duplicada.':'Simule à vontade. Seus dados só serão solicitados se você quiser receber contato.');}catch(error){status(error.message);}finally{busy=false;$('reload').disabled=false;}}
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
$('bulk-method').onchange=volumeFields;for(const id of ['volume','bulk-width','bulk-length','bulk-height'])$(id).oninput=preview;
$('product').onchange=productChanged;$('thickness').oninput=typeChoices;for(const id of ['width','length','quantity'])$(id).oninput=preview;$('type').onchange=()=>extras(selected()?.tipoCadastro==='linear');for(const id of ['endireitamento','aplainamento','encaixe','friso'])$(id).onchange=preview;
$('add-form').onsubmit=event=>{event.preventDefault();if(pending||!catalog)return;try{const input=inputRow();publicQuote([...items,input],catalog.products,catalog.services,catalog.pricePolicy);items.push(input);$('quantity').value='1';render();status('Item adicionado. Você pode incluir outras madeiras e medidas.');}catch(error){status(error.message);}};
$('interest').onclick=()=>{$('contact').hidden=false;$('contact').scrollIntoView({behavior:'smooth'});$('name').focus({preventScroll:true});};
$('reload').onclick=async()=>{if(busy)return;if(pending){status('Tente enviar novamente a solicitação pendente antes de mudar os dados.');return;}await load();};
$('contact-form').onsubmit=async event=>{event.preventDefault();if(busy||!catalog)return;busy=true;$('send').disabled=true;status('Enviando sua solicitação…');try{
 if(!pending){const quote=publicQuote(items,catalog.products,catalog.services,catalog.pricePolicy);pending={token,requestId:crypto.randomUUID(),name:$('name').value.trim(),phone:$('phone').value,consent:$('consent').checked,website:$('website').value,items:structuredClone(items),expectedCents:quote.totalCents};sessionStorage.setItem(storeKey,JSON.stringify(pending));render();}
 const response=await publicAccessFetch('/.netlify/functions/public-quote',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(pending)});const result=await response.json();if(!response.ok){const error=Error(result.error||'Não foi possível enviar.');error.status=response.status;throw error;}
 sessionStorage.removeItem(storeKey);pending=null;items=[];$('simulator').hidden=$('contact').hidden=true;$('success').hidden=false;$('reference').textContent='Referência: '+result.reference;status('Enviado. Nenhum pedido, reserva ou cobrança foi criado.');
 }catch(error){status(error.message+(error.status?'':' Sua solicitação foi preservada. Tente enviar novamente.'));if([400,409].includes(error.status)){sessionStorage.removeItem(storeKey);pending=null;render();if(error.status===409)await load();}}
 finally{busy=false;$('send').disabled=false;}};
load();
