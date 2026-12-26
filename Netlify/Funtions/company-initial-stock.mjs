import {businessRateIdentity,businessRateLimit} from './lib/business-rate-limit.mjs';
import {authenticate,failure,json,PlatformError} from './lib/platform-auth.mjs';
import {confirmInitialStockV811} from './lib/stock-purchase.mjs';
export default async function handler(req){
 if(req.method!=='POST')return json(405,{error:'Método não permitido.'});
 try{const identity=await businessRateIdentity(await authenticate(req,false,{requireMembership:false}),'company-initial-stock',req),raw=await req.text();if(raw.length>120000)throw new PlatformError(413,'Pedido muito grande.');let input;try{input=JSON.parse(raw);}catch{throw new PlatformError(400,'Pedido inválido.');}await businessRateLimit(identity,'company-initial-stock',req,input);return json(200,await confirmInitialStockV811(identity.db,identity,input));}catch(e){return failure(e);}
}
