import {authenticatedRateLimit} from './lib/authenticated-rate-limit.mjs';
import {getApp} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {controlSessions,sessionControlEnabled} from './lib/session-control.mjs';
import {employeeRulesReady,requireEmployeeRules} from './lib/employee-rules.mjs';
import {authenticate,failure,json,PlatformError} from './lib/platform-auth.mjs';
import {listEmployees,blockEmployee,createEmployeeInvite,updateEmployee,cancelEmployeeInvite,redeemEmployeeInvite} from './lib/employees.mjs';
export default async function handler(req){
 if(!['GET','POST'].includes(req.method))return json(405,{error:'Método não permitido.'});
 try{
  const identity=await authenticate(req,false,{requireMembership:false});
  if(req.method==='GET'){await authenticatedRateLimit(identity,'team.read');const result=await listEmployees(identity.db,identity);let rulesReady=false;try{const token=await getApp().options.credential.getAccessToken();rulesReady=await employeeRulesReady({accessToken:token.access_token});}catch{}return json(200,{...result,rulesReady,sessionControlEnabled:sessionControlEnabled()&&rulesReady});}
  const text=await req.text();if(text.length>12000)throw new PlatformError(413,'Pedido muito grande.');
  let input;try{input=JSON.parse(text);}catch{throw new PlatformError(400,'Pedido inválido.');}
  if(!input||typeof input!=='object'||Array.isArray(input))throw new PlatformError(400,'Pedido inválido.');
  if(['sessions.revoke','sessions.sync'].includes(input.action)){await authenticatedRateLimit(identity,input.action);return json(200,await controlSessions(identity.db,identity,input,{auth:getAuth(),verifyRules:async()=>{const token=await getApp().options.credential.getAccessToken();await requireEmployeeRules({accessToken:token.access_token});}}));}
  if(['invite.create','member.update'].includes(input.action)&&input.permissionSchema!==2)throw new PlatformError(409,'Atualize a página para carregar as permissões separadas de Orçamentos, Pedidos e Produção.');
  const actions={'member.block':blockEmployee,'invite.create':createEmployeeInvite,'member.update':updateEmployee,'invite.cancel':cancelEmployeeInvite,'invite.redeem':redeemEmployeeInvite};
  const action=Object.hasOwn(actions,input.action)?actions[input.action]:null;
  if(!action)throw new PlatformError(400,'Ação inválida.');
  await authenticatedRateLimit(identity,input.action);
  if(['invite.create','invite.redeem','member.update','member.block'].includes(input.action)){const token=await getApp().options.credential.getAccessToken();await requireEmployeeRules({accessToken:token.access_token});}
  return json(200,await action(identity.db,identity,input));
 }catch(error){return failure(error);}
}
