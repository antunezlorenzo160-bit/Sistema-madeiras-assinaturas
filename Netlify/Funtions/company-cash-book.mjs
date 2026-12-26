import {businessRateIdentity,businessRateLimit} from './lib/business-rate-limit.mjs';
import {authenticate,failure,json,PlatformError} from './lib/platform-auth.mjs';
import {readCashBook,saveCashBook} from './lib/cash-book.mjs';
export default async function handler(req){
 if(!['GET','POST'].includes(req.method))return json(405,{error:'Método não permitido.'});
 try{const identity=await businessRateIdentity(await authenticate(req,false,{requireMembership:false}),'company-cash-book',req);if(req.method==='GET'){const u=new URL(req.url);return json(200,await readCashBook(identity.db,identity,{from:u.searchParams.get('from'),to:u.searchParams.get('to')}));}const raw=await req.text();if(raw.length>12000)throw new PlatformError(413,'Pedido muito grande.');let input;try{input=JSON.parse(raw);}catch{throw new PlatformError(400,'Pedido inválido.');}await businessRateLimit(identity,'company-cash-book',req,input);return json(200,await saveCashBook(identity.db,identity,input));}catch(e){return failure(e);}
}
