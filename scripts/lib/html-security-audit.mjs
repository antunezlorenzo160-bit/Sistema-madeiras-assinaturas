// Static inventory, not a taint analyser. Every dynamic fragment requires human review.
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
export const sha256=value=>createHash('sha256').update(value).digest('hex');
export function parser(){return require(process.env.SM_AUDIT_ACORN||'acorn');}
export function walk(node,visitor,ancestors=[]){
 if(!node||typeof node.type!=='string')return;
 visitor(node,ancestors);
 for(const [key,value] of Object.entries(node)){
  if(key==='loc')continue;
  if(Array.isArray(value))for(const child of value)walk(child,visitor,[...ancestors,node]);
  else if(value&&typeof value.type==='string')walk(value,visitor,[...ancestors,node]);
 }
}
export function templateOf(html){const match=html.match(/const TEMPLATE\s*=\s*("(?:\\.|[^"\\])*")/);if(!match)throw Error('TEMPLATE missing');return JSON.parse(match[1]);}
export function scriptsOf(html){
 return [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].map((match,index)=>({index:index+1,attributes:match[1],code:match[2]})).filter(s=>s.code.trim());
}
export function parse(code){return parser().parse(code,{ecmaVersion:'latest',sourceType:'module',locations:true});}
export function functionsOf(html){
 const found=new Map();for(const script of scriptsOf(html))walk(parse(script.code),node=>{if(node.type==='FunctionDeclaration'&&node.id)found.set(node.id.name,script.code.slice(node.start,node.end));});return found;
}
export function sinksOf(html){
 const rows=[];
 for(const [scope,source] of [['outer',html],['app',templateOf(html)]])for(const script of scriptsOf(source)){
  let occurrence=0;
  walk(parse(script.code),(node,ancestors)=>{
   const property=n=>n?.type==='MemberExpression'?(n.computed?n.property.value:n.property.name):null;
   const prop=property(node.type==='AssignmentExpression'?node.left:node.type==='CallExpression'?node.callee:null);
   const assignment=node.type==='AssignmentExpression'&&['innerHTML','outerHTML','srcdoc'].includes(prop);
   const call=node.type==='CallExpression'&&(['insertAdjacentHTML','createContextualFragment'].includes(prop)||['write','writeln'].includes(prop)&&['document','doc'].includes(node.callee.object?.name));
   if(!assignment&&!call)return;
   const fn=ancestors.findLast(n=>['FunctionDeclaration','FunctionExpression','ArrowFunctionExpression'].includes(n.type));
   const code=script.code.slice(node.start,node.end);
   rows.push({id:`${scope}/s${script.index}/${++occurrence}`,scope,script:script.index,line:node.loc.start.line,kind:prop,operator:assignment?node.operator:null,function:fn?.id?.name||'(callback/global)',sha256:sha256(code),code});
  });
 }
 return rows;
}
