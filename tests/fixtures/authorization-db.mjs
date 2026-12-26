import assert from 'node:assert/strict';
// Track attempted writes as well as commits: an aborted transaction is not proof
// that authorization happened before the first write call.
export function authorizationDb(seed=[]){
 const records=new Map(structuredClone(seed)),reads=[],attempts=[],committed=[];let serial=Promise.resolve(),nextId=0;
 const field=(row,key)=>key==='__name__'?row.id:key.split('.').reduce((v,k)=>v?.[k],row.data);
 const snapshot=path=>({id:path.split('/').at(-1),ref:doc(path),exists:records.has(path),data:()=>structuredClone(records.get(path))});
 const write=(method,ref,value,options,pending)=>{
  attempts.push({method,path:ref.path});
  if(method==='create')assert(!records.has(ref.path));if(method==='update')assert(records.has(ref.path));
  const result=method==='delete'?null:(method==='update'||options?.merge)?{...records.get(ref.path),...structuredClone(value)}:structuredClone(value);
  if(pending)pending.push([ref.path,result]);else apply([[ref.path,result]]);
 };
 const apply=pending=>{for(const [path,value]of pending){if(value===null)records.delete(path);else records.set(path,value);committed.push(path);}};
 function doc(path){return {path,id:path.split('/').at(-1),collection:name=>query(path+'/'+name),get:async()=>{reads.push(path);return snapshot(path);},set:async(v,o)=>write('set',doc(path),v,o),create:async v=>write('create',doc(path),v),update:async v=>write('update',doc(path),v),delete:async()=>write('delete',doc(path))};}
 function query(path,filters=[],max=Infinity,cursor=null){return {isQuery:true,path,doc:id=>doc(path+'/'+(id||'audit-auto-'+(++nextId))),where:(k,op,v)=>query(path,[...filters,[k,op,v]],max,cursor),orderBy:()=>query(path,filters,max,cursor),limit:n=>query(path,filters,n,cursor),startAfter:id=>query(path,filters,max,typeof id==='string'?id:id.id),get:async()=>{
  reads.push(path);const docs=[...records.keys()].filter(key=>key.startsWith(path+'/')&&!key.slice(path.length+1).includes('/')&&(!cursor||key.split('/').at(-1)>cursor)&&filters.every(([keyField,op,wanted])=>{
   const actual=field({id:key.split('/').at(-1),data:records.get(key)},keyField);return op==='=='?actual===wanted:op==='>'?actual>wanted:op==='>='?actual>=wanted:op==='<'?actual<wanted:op==='<='?actual<=wanted:op==='in'?wanted.includes(actual):false;
  })).sort().slice(0,max).map(snapshot);return {docs,size:docs.length,empty:!docs.length};
 }};}
 const db={doc,collection:query,getAll:(...refs)=>Promise.all(refs.map(r=>r.get())),batch(){const pending=[],batch={};for(const method of ['set','create','update','delete'])batch[method]=(r,v,o)=>{write(method,r,v,o,pending);return batch;};batch.commit=async()=>apply(pending);return batch;},runTransaction(fn){
  const job=serial.then(async()=>{const pending=[];let writing=false;const tx={get:async ref=>{assert(!writing,'all reads precede writes');return ref.get();}};for(const method of ['set','create','update','delete'])tx[method]=(r,v,o)=>{writing=true;write(method,r,v,o,pending);};const result=await fn(tx);apply(pending);return result;});serial=job.catch(()=>{});return job;
 }};
 return {db,records,reads,attempts,committed};
}
