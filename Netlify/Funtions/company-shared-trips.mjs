import {businessRateIdentity,businessRateLimit} from './lib/business-rate-limit.mjs';
import {authenticate,failure,json,PlatformError} from './lib/platform-auth.mjs';
import {listSharedTrips,sharedTripReport,saveSharedTrip,sharedTripCandidates} from './lib/shared-trips.mjs';
export default async function handler(req){
 if(!['GET','POST'].includes(req.method))return json(405,{error:'Método não permitido.'});
 try{const identity=await businessRateIdentity(await authenticate(req,false,{requireMembership:false}),'company-shared-trips',req);
  if(req.method==='GET'){const q=new URL(req.url).searchParams;if(q.has('loadIds')){let ids;try{ids=JSON.parse(q.get('loadIds'));}catch{throw new PlatformError(400,'Seleção inválida.');}return json(200,await sharedTripCandidates(identity.db,identity,ids));}return json(200,q.get('id')?await sharedTripReport(identity.db,identity,q.get('id')):await listSharedTrips(identity.db,identity,{from:q.get('from'),to:q.get('to')}));}
  const raw=await req.text();if(raw.length>16000)throw new PlatformError(413,'Pedido muito grande.');let input;try{input=JSON.parse(raw);}catch{throw new PlatformError(400,'Pedido inválido.');}await businessRateLimit(identity,'company-shared-trips',req,input);
  return json(200,await saveSharedTrip(identity.db,identity,input));
 }catch(e){return failure(e);}
}
