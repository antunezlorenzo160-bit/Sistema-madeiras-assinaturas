// Loopback-only fixture: real CRM service functions, synthetic authenticated identities/data.
import http from 'node:http';import {readFileSync} from 'node:fs';import {resolve} from 'node:path';import {fileURLToPath} from 'node:url';
import {fakeCrmDb,fixtureCrmSeed} from './crm-db.mjs';import {mutateCrm,readCrm,syncCrmDocument} from '../../Netlify/Funtions/lib/crm.mjs';
const root=resolve(fileURLToPath(new URL('../..',import.meta.url))),s=fakeCrmDb(fixtureCrmSeed());
const server=http.createServer(async(req,res)=>{
 try{
  if(req.method==='GET'&&req.url.split('?')[0]==='/'){const html=readFileSync(process.argv[2],'utf8');res.writeHead(200,{'content-type':'text/html; charset=utf-8'});res.end(html);return;}
  let body='';for await(const chunk of req)body+=chunk;const input=JSON.parse(body||'{}');
  if(req.url==='/__fixture/document'){s.records.set('empresas/tenant/dados/sm2_orcamentos_guardados/registros/'+input.id,input.document);res.writeHead(200,{'content-type':'application/json'});res.end(JSON.stringify({ok:true}));return;}
  if(req.url==='/__fixture/reset'){s.records.clear();for(const[k,v]of fixtureCrmSeed())s.records.set(k,v);s.writes.length=0;res.writeHead(200,{'content-type':'application/json'});res.end('{}');return;}
  if(req.url==='/__fixture/state'){res.writeHead(200,{'content-type':'application/json'});res.end(JSON.stringify({records:[...s.records],writes:s.writes}));return;}
  if(req.url!=='/.netlify/functions/company-crm')throw Object.assign(Error('not found'),{status:404});
  const token=req.headers.authorization?.replace(/^Bearer /,''),identity={uid:token,email:token+'@fixture',emailVerified:true};let result;
  if(input.action==='mutate')result=await mutateCrm(s.db,identity,input);else if(input.action==='sync')result=await syncCrmDocument(s.db,identity,input);else result=await readCrm(s.db,identity,input);
  res.writeHead(200,{'content-type':'application/json','cache-control':'no-store'});res.end(JSON.stringify(result));
 }catch(error){res.writeHead(error.status||500,{'content-type':'application/json'});res.end(JSON.stringify({error:error.message}));}
});server.listen(3067,'127.0.0.1',()=>process.stdout.write('READY\n'));
process.on('SIGTERM',()=>server.close(()=>process.exit()));
