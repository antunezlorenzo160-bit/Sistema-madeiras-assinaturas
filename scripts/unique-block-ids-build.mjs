// Keep the historical style IDs; give their companion scripts distinct IDs.
const blockIds=Object.freeze([
 'v266-transferencia-somente-quando-ativa',
 'v267-visibilidade-correta',
 'v269-transferencia',
 'v278-corrigir-substitui-verde'
]);
export function applyUniqueBlockIdsV1026(app){
 for(const id of blockIds){
  const style='<style id="'+id+'">',before='<script id="'+id+'">',after='<script id="'+id+'-js">';
  const count=text=>app.split(text).length-1;
  if(count(style)!==1||count(before)+count(after)!==1)throw Error('Unique block IDs anchor changed: '+id);
  if(count(before))app=app.replace(before,after);
 }
 return app;
}
