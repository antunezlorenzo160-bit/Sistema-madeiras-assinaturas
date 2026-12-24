import {FINANCE_PREVIEW} from './finance-context.mjs';
import {createHmac} from 'node:crypto';
import {consumeRateBucket,rateUnavailable} from './rate-bucket.mjs';
export const authenticatedRateEnabled=()=>process.env.AUTH_RATE_LIMIT_ENABLED==='true';
const policies=Object.freeze({'offline.dispatch':120,'offline.reconcile':120,'bootstrap':120,'team.read':120,'invite.create':10,'invite.redeem':10,'invite.cancel':10,'member.update':10,'member.block':20,'sessions.revoke':20,'sessions.sync':10,'contract.read':120,'contract.request':60,'checkout.test.create':5,'checkout.live.create':5,'payment.live.read':120,'payment.test.verify':12,'payment.live.verify':12});
// identity is returned by authenticate(), never assembled from request JSON.
export async function authenticatedRateLimit(identity,family,{now=Date.now()}={}){
 if(!authenticatedRateEnabled())return;
 const secret=process.env.AUTH_RATE_LIMIT_SECRET;
 if(typeof secret!=='string'||secret.length<32||!Object.hasOwn(policies,family)||typeof identity?.uid!=='string'||!identity.uid.trim()||identity.uid.length>128||!identity.db)throw rateUnavailable();
 const key=createHmac('sha256',secret).update(JSON.stringify(['authenticated-v1',FINANCE_PREVIEW?'preview':'production',identity.uid,family])).digest('hex');
 await consumeRateBucket(identity.db,{collection:'limitesAutenticadosV1034',key,capacity:policies[family],now});
}
