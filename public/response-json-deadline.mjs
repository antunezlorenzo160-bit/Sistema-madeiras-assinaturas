// RESPONSE_BODY_DEADLINE_V1051 — one request, separately bounded headers and body; never retries.
export async function requestJsonWithDeadlineV1051(request,url,options={},trace={},limits={headers:8000,body:15000}){
 const controller=new AbortController(),started=Date.now();let timer=null,abortListener;
 const original=options.signal;
 const deadline=(run,ms)=>Promise.race([run,new Promise((_,reject)=>{timer=setTimeout(()=>{const error=new DOMException('Tempo esgotado ao receber a resposta.','TimeoutError');controller.abort(error);reject(error);},ms);})]);
 try{
  if(original){if(original.aborted)throw original.reason;abortListener=()=>controller.abort(original.reason);original.addEventListener('abort',abortListener,{once:true});}
  trace.stage='consulta';
  const response=await deadline(Promise.resolve().then(()=>request(url,{...options,signal:controller.signal})),limits.headers);clearTimeout(timer);timer=null;
  trace.httpStatus=response.status;const id=response.headers?.get?.('x-nf-request-id');if(typeof id==='string'&&/^[a-zA-Z0-9_:-]{1,150}$/.test(id))trace.requestId=id;
  trace.stage='resposta';const data=await deadline(Promise.resolve().then(()=>response.json()),limits.body);clearTimeout(timer);timer=null;
  trace.elapsedMs=Date.now()-started;return {response,data};
 }catch(error){trace.elapsedMs=Date.now()-started;try{error.requestDiagnosticV1051={stage:trace.stage,httpStatus:trace.httpStatus??null,requestId:trace.requestId||'',elapsedMs:trace.elapsedMs,kind:trace.kind||''};}catch{}throw error;}
 finally{if(timer!==null)clearTimeout(timer);if(abortListener)original.removeEventListener('abort',abortListener);}
}
