import {PlatformError} from './platform.mjs';
import {companySession} from './company-session.mjs';
import {employeeCan} from '../../../public/employee-permissions.mjs';
export async function priceReadContext(db,identity){
 if(!identity.emailVerified)throw new PlatformError(403,'Confirme seu e-mail.');
 const session=await companySession(db,identity);
 if(!session.capabilities.read||!['calculator','budgets','orders','catalog','stock','loads'].some(area=>employeeCan(session.member,area)))throw new PlatformError(403,'Consulta dos limites de preço não permitida para esta conta ou fase do plano.');
 return session;
}
