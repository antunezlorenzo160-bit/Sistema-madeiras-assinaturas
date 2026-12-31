export function recordStoreFixture(){
 const records=new Map(),connections=[],transactions=[];let exists=false,opens=0;
 const control={records,connections,transactions,blocked:false,startError:null,abortWrites:false,closeNew:false,get opens(){return opens;}};
 const factory={open(){opens++;const request={};queueMicrotask(()=>{
  if(control.blocked){request.onblocked?.();return;}
  const db={closed:control.closeNew,objectStoreNames:{contains:()=>exists},createObjectStore(){exists=true;},close(){this.closed=true;},transaction(name,mode,options){
   if(this.closed)throw new DOMException('The database connection is closing.','InvalidStateError');if(control.startError)throw control.startError;
   const staged=new Map(records);let pending=0,started=false,done=false;
   const tx={error:null,objectStore(){const complete=()=>{if(started&&!pending&&!done)queueMicrotask(()=>{if(done)return;done=true;if(control.abortWrites&&mode==='readwrite'){tx.error=new DOMException('Transaction aborted.','AbortError');tx.onabort?.();return;}if(mode==='readwrite'){records.clear();for(const entry of staged)records.set(...entry);}tx.oncomplete?.();});};
    const write=(value,key,remove=false)=>{started=true;pending++;queueMicrotask(()=>{if(done)return;const k=JSON.stringify(key);if(remove)staged.delete(k);else staged.set(k,structuredClone(value));pending--;complete();});};
    return {put:(value,key)=>write(value,key),delete:key=>write(null,key,true),openCursor(){started=true;pending++;const req={},rows=[...staged];let i=0;const next=()=>queueMicrotask(()=>{if(done)return;if(i<rows.length){const [key,value]=rows[i++];req.result={key:JSON.parse(key),value:structuredClone(value),continue:next};req.onsuccess?.();}else{req.result=null;req.onsuccess?.();pending--;complete();}});next();return req;}};},abort(){if(done)return;done=true;tx.onabort?.();}};
   transactions.push({db,mode,options});return tx;
  }};
  connections.push(db);request.result=db;if(!exists)request.onupgradeneeded?.();request.onsuccess?.();
 });return request;}};
 return {factory,control};
}
