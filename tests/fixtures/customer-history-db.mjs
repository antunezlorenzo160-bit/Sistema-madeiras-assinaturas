import {fakeCrmDb,fixtureCrmSeed} from './crm-db.mjs';
function selectedFields(row,fields){
 const result={};
 for(const path of fields){
  const parts=path.split('.');let value=row;for(const key of parts)value=value?.[key];if(value===undefined)continue;
  let target=result;for(const key of parts.slice(0,-1))target=target[key]??=( {} );target[parts.at(-1)]=structuredClone(value);
 }
 return result;
}
export function customerHistoryDb(seed=fixtureCrmSeed()){
 const fixture=fakeCrmDb(seed),base=fixture.db.collection;fixture.queryReads=[];
 const decorate=(query,fields=null)=>{
  const result={...query,select:(...next)=>decorate(query,next),get:async()=>{
   fixture.queryReads.push({path:query.path,fields});const snapshot=await query.get();return {...snapshot,...(fixture.readTime?{readTime:fixture.readTime}:{}),docs:snapshot.docs.map(doc=>fields?{...doc,data:()=>selectedFields(doc.data(),fields)}:doc)};
  }};
  for(const key of ['where','orderBy','limit','startAfter'])result[key]=(...args)=>decorate(query[key](...args),fields);
  return result;
 };
 fixture.db.collection=(...args)=>decorate(base(...args));return fixture;
}
