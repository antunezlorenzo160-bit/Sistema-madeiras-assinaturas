import {EventEmitter} from 'node:events';
const encode=v=>{
 if(v===null)return {nullValue:0};
 if(Array.isArray(v))return {arrayValue:{values:v.map(encode)}};
 if(typeof v==='object')return {mapValue:{fields:Object.fromEntries(Object.entries(v).map(([k,x])=>[k,encode(x)]))}};
 if(typeof v==='boolean')return {booleanValue:v};
 if(typeof v==='number')return Number.isInteger(v)?{integerValue:String(v)}:{doubleValue:v};
 return {stringValue:String(v)};
};
export function customerHistoryWatchFixture(fixture){
 const changes=[],requests=[],base='projects/estoque-madeiras-cc4d7/databases/(default)/documents/';
 fixture.readTime={seconds:'1796655600',nanos:0};
 const put=(path,row)=>{fixture.records.set(path,structuredClone(row));changes.push({path,row:structuredClone(row)});fixture.readTime={seconds:'1796655600',nanos:changes.length};};
 const remove=path=>{fixture.records.delete(path);changes.push({path,deleted:true});fixture.readTime={seconds:'1796655600',nanos:changes.length};};
 let resetNext=false,failNext=false,interruptNext=false;
 const streamFactory=async()=>{
  const stream=new EventEmitter();let cancelled=false;stream.cancel=stream.destroy=()=>{cancelled=true;};
  stream.write=request=>{
   requests.push(request);
   queueMicrotask(()=>{
    if(cancelled)return;
    if(failNext){failNext=false;stream.emit('error',{code:14});return;}
    const target=request.addTarget,query=target.query,parent=query.parent.slice(base.length),path=(parent?parent+'/':'')+query.structuredQuery.from[0].collectionId;
    const since=target.resumeToken?JSON.parse(Buffer.from(target.resumeToken).toString()).seq:Number(target.readTime.nanos);
    const company=query.structuredQuery.where?.fieldFilter.value.stringValue;
    const relevant=key=>key.startsWith(path+'/')&&!key.slice(path.length+1).includes('/');
    if(resetNext){resetNext=false;stream.emit('data',{targetChange:{targetChangeType:'RESET',targetIds:[1]}});return;}
    const currentCount=[...fixture.records].filter(([key,value])=>relevant(key)&&(!company||value.empresaId===company)).length;
    for(const change of changes.slice(since)){
     if(cancelled)return;if(!relevant(change.path))continue;
     if(change.deleted)stream.emit('data',{documentDelete:{document:base+change.path,removedTargetIds:[1]}});
     else if(company&&change.row.empresaId!==company)stream.emit('data',{documentRemove:{document:base+change.path,removedTargetIds:[1]}});
     else stream.emit('data',{documentChange:{document:{name:base+change.path,fields:Object.fromEntries(Object.entries(change.row).map(([k,v])=>[k,encode(v)]))},targetIds:[1]}});
    }
    if(cancelled)return;
    if(interruptNext){interruptNext=false;stream.emit('end');return;}
    stream.emit('data',{filter:{targetId:1,count:currentCount}});
    stream.emit('data',{targetChange:{targetChangeType:'CURRENT',targetIds:[1]}});
    if(cancelled)return;
    stream.emit('data',{targetChange:{targetChangeType:'NO_CHANGE',targetIds:[],resumeToken:Buffer.from(JSON.stringify({path,seq:changes.length})),readTime:fixture.readTime}});
   });
  };
  return stream;
 };
 return {put,remove,requests,streamFactory,resetOnce:()=>{resetNext=true;},failOnce:()=>{failNext=true;},interruptOnce:()=>{interruptNext=true;}};
}
