export async function withAccessDeadline(task,label,milliseconds=6000){
 let timer;
 try{
  return await Promise.race([Promise.resolve().then(task),new Promise((_,reject)=>{
   timer=setTimeout(()=>reject(Object.assign(Error('A conexão demorou ao '+label+'. Tente novamente.'),{code:'deadline-exceeded',accessOperation:label,accessDeadlineMs:milliseconds})),milliseconds);
  })]);
 }catch(error){
  if(error&&typeof error==='object')try{if(!error.accessOperation)error.accessOperation=label;}catch{}
  throw error;
 }finally{clearTimeout(timer);}
}
