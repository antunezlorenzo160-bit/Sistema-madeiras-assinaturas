import http from 'node:http';
import {readFileSync} from 'node:fs';
import {fakeCrmDb,fixtureCrmSeed} from './crm-db.mjs';
import {readCustomerHistoryV938,linkCustomerHistoryV938} from '../../Netlify/Funtions/lib/customer-history.mjs';
const seed=fixtureCrmSeed();
seed.push(['empresas/tenant/dados/sm2_clientes/registros/client2',{nome:'Cliente já cadastrado',telefone:'11988887777',documento:'98765432100',cidade:'Outra cidade'}]);
seed.push(['empresas/tenant/dados/sm2_orcamentos_guardados/registros/own-order',{clienteIdV938:'client1',cliente:'Cliente já cadastrado',telefone:'49999991234',status:'entregue',entregueEm:Date.now(),itens:[{tipoMedida:'unidade',quantidade:1,valorMaterial:100,valor:100}]}]);
seed.push(['empresas/tenant/dados/sm2_orcamentos_guardados/registros/legacy',{cliente:'Cliente já cadastrado',telefone:'49999991234',status:'pendente',itens:[{tipoMedida:'unidade',quantidade:1,valorMaterial:50,valor:50}],observacoes:'Texto <img src=x onerror=alert(1)>'}]);
const s=fakeCrmDb(seed),base=s.db.collection;
s.db.collection=(...a)=>{const wrap=q=>{const result={...q,select:()=>result};for(const k of ['where','orderBy','startAfter','limit'])result[k]=(...v)=>wrap(q[k](...v));return result;};return wrap(base(...a));};
http.createServer(async(req,res)=>{
 try{
  if(req.url==='/'||req.url.startsWith('/?')){res.setHeader('Content-Type','text/html');res.end(readFileSync(process.argv[2]));return;}
  let raw='';for await(const chunk of req)raw+=chunk;
  if(req.url==='/state'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({writes:s.writes,records:[...s.records]}));return;}
  const input=JSON.parse(raw),uid=req.headers.authorization?.replace('Bearer ','')||'owner',identity={uid,emailVerified:true,email:uid+'@test'};
  const result=await(input.action==='link'?linkCustomerHistoryV938:readCustomerHistoryV938)(s.db,identity,input);res.setHeader('Content-Type','application/json');res.end(JSON.stringify(result));
 }catch(e){res.statusCode=e.status||500;res.end(JSON.stringify({error:e.message}));}
}).listen(3078,'127.0.0.1');
