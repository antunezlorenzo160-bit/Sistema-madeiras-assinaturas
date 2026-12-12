export const CH_CACHE_VERSION_V941=941;
export const chCacheKeyV941=(session,context)=>JSON.stringify([CH_CACHE_VERSION_V941,session.companyId,session.uid,context.fingerprint]);
const chCacheIdV941=v=>typeof v==='string'&&/^[\w-]{1,180}$/.test(v);
export function chCacheValidV941(snapshot,session,context){
 if(!snapshot||snapshot.version!==CH_CACHE_VERSION_V941||snapshot.companyId!==session.companyId||snapshot.uid!==session.uid||snapshot.fingerprint!==context.fingerprint||!Array.isArray(snapshot.rows)||!snapshot.states||!Number.isFinite(snapshot.syncedAt))return false;
 const seenBySource=new Map();
 for(const source of context.sources){
  const state=snapshot.states[source];
  if(!state?.complete||!Array.isArray(state.seenIds)||state.seenIds.some(id=>!chCacheIdV941(id))||new Set(state.seenIds).size!==state.seenIds.length||state.checkpoint!==null&&typeof state.checkpoint!=='string')return false;
  seenBySource.set(source,new Set(state.seenIds));
 }
 const keys=new Set();
 for(const row of snapshot.rows){if(!row||!context.sources.includes(row.source)||!chCacheIdV941(row.id)||keys.has(row.source+':'+row.id)||!seenBySource.get(row.source).has(row.id))return false;keys.add(row.source+':'+row.id);}
 return true;
}
export function chMergeDeltaV941(source,previous,delta){
 const fail=()=>{const error=Error('A cópia desta área precisa ser conferida novamente.');error.resetRequired=true;throw error;};
 if(delta.resetRequired||typeof delta.checkpoint!=='string'||!delta.checkpoint||!Array.isArray(delta.rows)||!Array.isArray(delta.seenUpserts)||!Array.isArray(delta.seenRemoved)||!Array.isArray(delta.removedIds))return fail();
 const seen=new Set(previous.seenIds),map=new Map(previous.rows.map(row=>[row.id,row]));
 for(const id of [...delta.seenRemoved,...delta.removedIds,...delta.seenUpserts])if(!chCacheIdV941(id))return fail();
 for(const id of delta.seenRemoved)seen.delete(id);
 for(const id of delta.seenUpserts)seen.add(id);
 for(const id of delta.removedIds)map.delete(id);
 for(const row of delta.rows){if(row.source!==source||!chCacheIdV941(row.id)||!seen.has(row.id))return fail();map.set(row.id,row);}
 if(delta.expectedCount!=null&&(!Number.isSafeInteger(delta.expectedCount)||seen.size!==delta.expectedCount))return fail();
 return {rows:[...map.values()],state:{complete:true,checkpoint:delta.checkpoint,seenIds:[...seen]}};
}
export function createChCacheStorageV941(factory=globalThis.indexedDB){
 let opening=null;
 const open=()=>{
  if(!factory)return Promise.reject(Error('Este aparelho não permite guardar a consulta.'));
  if(!opening)opening=new Promise((resolve,reject)=>{
   const request=factory.open('sm-customer-history-v941',1);
   request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains('snapshots'))request.result.createObjectStore('snapshots');};
   request.onsuccess=()=>{const db=request.result;db.onversionchange=()=>{db.close();opening=null;};resolve(db);};
   request.onerror=()=>{opening=null;reject(request.error||Error('Não foi possível abrir a consulta guardada.'));};
   request.onblocked=()=>{opening=null;reject(Error('Feche outras abas para preparar a consulta guardada.'));};
  });
  return opening;
 };
 const run=async(mode,key,value)=>{
  const db=await open();return new Promise((resolve,reject)=>{
   const tx=db.transaction('snapshots',mode==='get'?'readonly':'readwrite'),store=tx.objectStore('snapshots');let result;
   const request=mode==='get'?store.get(key):mode==='set'?store.put(value,key):store.delete(key);
   request.onsuccess=()=>{result=request.result;};
   tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(tx.error||Error('Não foi possível guardar a consulta.'));tx.onabort=()=>reject(tx.error||Error('A consulta não foi guardada.'));
  });
 };
 return {get:key=>run('get',key),set:(key,value)=>run('set',key,value),delete:key=>run('delete',key)};
}
