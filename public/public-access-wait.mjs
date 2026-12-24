// In-memory waits contain only endpoint paths, never recipient tokens or document bodies.
const waits=new Map();
export function createPublicAccessFetch({request=(...args)=>fetch(...args),now=Date.now,state=waits}={}){
 return async function publicAccessFetch(url,options){
  const key=String(url).split('?')[0],remaining=Math.ceil(((state.get(key)||0)-now())/1000);
  if(remaining>0)throw Object.assign(Error('Aguarde '+remaining+' segundos antes de tentar novamente. Seus dados foram preservados.'),{status:429,retryAfter:remaining});
  const response=await request(url,options);
  if(response.status!==429)return response;
  const value=response.headers?.get('retry-after'),seconds=value&&/^\d+$/.test(value)?Number(value):Math.ceil((Date.parse(value)-now())/1000);
  const delay=Math.max(1,Math.min(86400,Number.isFinite(seconds)?seconds:60));
  state.set(key,Math.max(state.get(key)||0,now()+delay*1000));
  throw Object.assign(Error('Muitos acessos em pouco tempo. Aguarde '+delay+' segundos antes de tentar novamente. Seus dados foram preservados.'),{status:429,retryAfter:delay});
 };
}
export const publicAccessFetch=createPublicAccessFetch();
