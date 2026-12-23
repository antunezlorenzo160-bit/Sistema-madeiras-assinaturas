import {PlatformError} from './platform.mjs';
const rejected=new Set(['auth/id-token-revoked','auth/user-disabled','auth/id-token-expired','auth/invalid-id-token','auth/argument-error','auth/user-not-found']);
export function sessionVerificationError(error){
 const definitive=rejected.has(error?.code);
 const result=new PlatformError(definitive?401:503,definitive?'Sua sessão não está válida. Entre novamente; os dados pendentes foram preservados.':'Não foi possível conferir a sessão agora. Tente novamente; os dados pendentes foram preservados.');
 if(definitive)result.sessionRequired=true;
 return result;
}
