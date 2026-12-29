import {readFileSync} from 'node:fs';
import {parseExpressionAt} from 'acorn';
export function applyBudgetPriceGuardV1043(app){
 if(app.includes('// BUDGET_PRICE_GUARD_V1043'))return app;
 const replace=(from,to)=>{if(app.split(from).length!==2)throw Error('Budget price guard anchor changed: '+from.slice(0,90));app=app.replace(from,()=>to);};
 const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
 replace('async function lancar(){',read('ui/budget-price-guard.js')+'\nasync function lancar(){');
 replace("  if(modoMedida==='m2'&&!(l>0&&c>0&&q>0))return alert('Preencha largura, comprimento e peças por pacote.');",
  "  if(modoMedida==='m2'&&!(l>0&&c>0&&q>0))return alert('Preencha largura, comprimento e peças por pacote.');\n  if(modoMedida==='m2'&&destinoSelecionado()==='orcamento'&&!validarPrecoM2CalculadoraV1043(m,l,c))return;");
 replace("linearReferenceCurrentRateV919(regraLinearV381,$('largura').value):Number(m?.preco||0));",
  "linearReferenceCurrentRateV919(regraLinearV381,$('largura').value):Number(modoMedida==='m2'?$('precoM3').value:(m?.preco||0)));");
 replace('async function guardarOrcamentoAtual(){','async function guardarOrcamentoAtual(){\n if(!validarPrecosOrcamentoV1043(orcamento))return;');
 replace('const o=orcamentosGuardados.find(x=>x.id===id);if(!o||o.status==="confirmado"||o.status==="entregue")return;',
  'const o=orcamentosGuardados.find(x=>x.id===id);if(!o||o.status==="confirmado"||o.status==="entregue")return;\n  if(!validarPrecosOrcamentoV1043(o.itens,"pedido",id))return;');
 replace('if(!atual||atual.status==="confirmado"||atual.status==="entregue")return;',
  'if(!atual||atual.status==="confirmado"||atual.status==="entregue")return;\n  if(!validarPrecosOrcamentoV1043(atual.itens,"pedido",id))return;');
 // Only non-decision notifications in these two flows change presentation.
 // Existing confirmation dialogs and unrelated native confirmations are intact.
 for(const [name,notice]of [['guardarOrcamentoAtual','avisoOrcamentoV1043'],['confirmarCompraOrcamento','avisoPedidoV1043']]){
  const start=app.indexOf('async function '+name+'('),end=parseExpressionAt(app,start,{ecmaVersion:'latest'}).end;
  const source=app.slice(start,end).replace(/\balert\(/g,notice+'(');app=app.slice(0,start)+source+app.slice(end);
 }
 replace(' renderOrcamentosGuardadosBaseV1039();',' renderOrcamentosGuardadosBaseV1039();\n avisarPrecosDocumentosV1043();');
 return app+'\n<style id="budget-price-guard-v1043">@media screen{.budget-action-status-v1043,.budget-price-warning-v1043{padding:12px;margin:10px 0;border:1px solid var(--line,#638371);border-left:4px solid var(--accent,#e5b347);border-radius:8px;line-height:1.5;overflow-wrap:anywhere}}</style>\n';
}
