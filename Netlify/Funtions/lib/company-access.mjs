import {PlatformError} from './platform.mjs';
import {billingAccessRef,billingAccessState} from './billing-access.mjs';
// Plan expiry never overrides administrative suspension. Missing legacy plans keep their existing window.
export async function companyAccess(db,empresaId,read=ref=>ref.get(),now=Date.now()){
 const [plan,company]=await Promise.all([read(billingAccessRef(db,empresaId)),read(db.doc('plataforma_admin/billing/companies/'+empresaId))]);
 if(company.exists&&company.data().accessStatus==='suspended')throw new PlatformError(403,'Empresa suspensa pela plataforma. Entre em contato com o suporte.');
 return billingAccessState(plan.exists?plan.data():null,now);
}
export function companyCapabilities(roleContext,access,emailVerified=false){
 const owner=roleContext.isCompanyOwner===true&&emailVerified===true;
 return {phase:access.phase,read:access.read,write:access.write,renew:owner,manageTeam:owner&&access.write,security:owner};
}
