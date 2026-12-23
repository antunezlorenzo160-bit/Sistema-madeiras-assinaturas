import {PlatformError} from './platform.mjs';
export const sessionStatePath=uid=>{
 if(typeof uid!=='string'||!uid.length||uid.length>128||uid.includes('/')||['.','..'].includes(uid))throw new PlatformError(400,'Conta inválida.');
 return 'segurancaSessoes/'+uid;
};
export function validSessionState(state){return state&&Number.isSafeInteger(state.revokedAfterAuthTimeS)&&state.revokedAfterAuthTimeS>=0&&typeof state.disabled==='boolean'&&(state.revision===undefined||Number.isSafeInteger(state.revision)&&state.revision>=0);}
export async function assertRemoteSession(db,identity,read=ref=>ref.get()){
 let snap;try{snap=await read(db.doc(sessionStatePath(identity.uid)));}catch{throw new PlatformError(503,'Não foi possível conferir o bloqueio da sessão. Pendências preservadas.');}
 if(!snap.exists)return;
 const state=snap.data(),time=identity.auth_time??identity.authTime;
 if(!validSessionState(state))throw new PlatformError(503,'O estado de segurança precisa de conferência administrativa. Pendências preservadas.');
 if(state.disabled||!Number.isSafeInteger(time)||time<=state.revokedAfterAuthTimeS){const e=new PlatformError(401,'Entre novamente com sua conta. Esta sessão não está liberada; pendências preservadas.');e.sessionRequired=true;throw e;}
}
