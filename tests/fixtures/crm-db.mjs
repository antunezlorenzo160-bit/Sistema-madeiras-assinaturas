import assert from 'node:assert/strict';
export function fakeCrmDb(seed=[]){
 const records=new Map(seed.map(([key,value])=>[key,structuredClone(value)])),writes=[];let lock=Promise.resolve();
 const snap=path=>({id:path.split('/').at(-1),exists:records.has(path),data:()=>structuredClone(records.get(path))});
 const query=(path,filters=[],max=Infinity,cursor=null)=>({isQuery:true,path,where:(key,op,value)=>query(path,[...filters,[key,op,value]],max,cursor),orderBy:()=>query(path,filters,max,cursor),limit:n=>query(path,filters,n,cursor),startAfter:id=>query(path,filters,max,id),get:async()=>({docs:[...records.keys()].filter(key=>key.startsWith(path+'/')&&!key.slice(path.length+1).includes('/')&&(!cursor||key.split('/').at(-1)>cursor)&&filters.every(([field,op,value])=>(()=>{const actual=field.split('.').reduce((row,part)=>row?.[part],records.get(key));return op==='=='?actual===value:op==='>='?actual>=value:op==='<='?actual<=value:false;})())).sort().slice(0,max).map(snap)})});
 const db={doc:path=>({path,get:async()=>snap(path)}),collection:path=>query(path),runTransaction(fn){const job=lock.then(async()=>{let writing=false;const pending=[];const tx={get:async ref=>{assert(!writing,'all transaction reads must precede writes');return ref.isQuery?ref.get():snap(ref.path);},set:(ref,value)=>{writing=true;pending.push([ref.path,structuredClone(value)]);},create:(ref,value)=>{assert(!records.has(ref.path),'event cannot be overwritten');writing=true;pending.push([ref.path,structuredClone(value)]);},delete:ref=>{writing=true;pending.push([ref.path,null]);}};db.before?.();const result=await fn(tx);if(db.failWrite)throw Error('disk/server unavailable');for(const[path,value]of pending){if(value===null)records.delete(path);else records.set(path,value);writes.push(path);}return result;});lock=job.catch(()=>{});return job;}};
 return {db,records,writes};
}
export const fixtureCrmSeed=()=>[
 ['membros/owner',{empresaId:'tenant',ativo:true,papel:'admin',nome:'Responsável'}],['empresas/tenant',{ownerUid:'owner'}],
 ['membros/seller',{empresaId:'tenant',ativo:true,papel:'employee',nome:'Vendedor',permissionsVersion:2,permissoes:{crm:{read:true,write:true},clients:{read:true},orders:{read:true}}}],
 ['membros/reader',{empresaId:'tenant',ativo:true,papel:'employee',nome:'Consulta',permissionsVersion:2,permissoes:{crm:{read:true,write:false}}}],
 ['membros/foreign',{empresaId:'other',ativo:true,papel:'admin',nome:'Outra empresa'}],['empresas/other',{ownerUid:'foreign'}],
 ['empresas/tenant/dados/sm2_clientes/registros/client1',{nome:'Cliente já cadastrado',telefone:'(49) 99999-1234'}],
 ['empresas/other/dados/sm2_clientes/registros/client-other',{nome:'Contato privado',telefone:'11988887777'}],
 ['empresas/tenant/dados/sm2_orcamentos_guardados/registros/old-order',{cliente:'Documento antigo',status:'pendente',itens:[{valorMaterial:100,valor:100}],desconto:0}],
 ['empresas/other/dados/sm2_orcamentos_guardados/registros/foreign-order',{cliente:'Outro cliente',telefone:'11988887777',status:'confirmado',itens:[{valor:100}],desconto:0}]
];
