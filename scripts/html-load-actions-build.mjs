export function applyHtmlLoadActionsV1022(app){
 if(app.includes('<!-- HTML_LOAD_ACTIONS_V1022 -->'))return app;
 const allowed=new Set(["campo","esc(gid)","escProd(o.id)","estoquePlanilhaAtivo","estoquePlanilhaAtivo==='estoque1'?'est1':'est2'","g._ids.join(',')","g.ids.join(',')","gidjs","gj","id","ids","lote.ids.join(',')","pid","prefix","tipo","x._ids.join(',')"]);
 let actions=0;
 app=app.replace(/\b(onclick|onchange|oninput)="([^"\n]*)"/g,(original,event,handler)=>{
  const attributes=[],prefix=event.slice(2);
  const safe=handler.replace(/\\?'\$\{([^}]+)\}\\?'/g,(_,expression)=>{
   if(!allowed.has(expression))throw Error('Unexpected load action expression: '+expression);
   const index=attributes.length,key='html'+prefix[0].toUpperCase()+prefix.slice(1)+'Arg'+index;
   // gj/gidjs are JS-escaped aliases. Read the original gid as data instead.
   const raw=expression==='gj'||expression==='gidjs'?'gid':expression;
   const escaped=/^esc(?:Prod)?\(/.test(raw)?raw:'esc('+raw+')';
   attributes.push('data-html-'+prefix+'-arg'+index+'="${'+escaped+'}"');
   return 'this.dataset.'+key;
  });
  if(!attributes.length)return original;
  actions++;return attributes.join(' ')+' '+event+'="'+safe+'"';
 });
 if(actions!==40)throw Error('Load action anchors changed: '+actions);
 const replace=(before,after)=>{
  if(!app.includes(before)||app.indexOf(before)!==app.lastIndexOf(before))throw Error('Load form anchor changed: '+before.slice(0,80));
  app=app.replace(before,()=>after);
 };
 replace("const evento=`atualizarPreviewV403('${gj}',${idx},'${tipo}')`;",
  "const evento=`atualizarPreviewV403(this.closest('[data-html-finance-gid]').dataset.htmlFinanceGid,Number(this.closest('[data-html-finance-gid]').dataset.htmlFinanceIndex),this.closest('[data-html-finance-gid]').dataset.htmlFinanceType)`;");
 replace('<div id="${id}" class="v403-fin-form no-print" data-pendente="0">',
  '<div id="${id}" class="v403-fin-form no-print" data-pendente="0" data-html-finance-gid="${esc(gid)}" data-html-finance-index="${Number(idx)}" data-html-finance-type="${esc(tipo)}">');
 if(!app.includes('</head>'))throw Error('HTML head missing.');
 return app.replace('</head>','<!-- HTML_LOAD_ACTIONS_V1022 --></head>');
}
