import {auditId as id,auditOp as op,auditLine as lineId} from './authorization-handlers.mjs';
const date='2026-11-08',signature='0'.repeat(64),range='?from=2026-11-01&to=2026-11-30';
const cases=[];
function add(handler,label,body,kind='owner',{method='POST',query='',areas=null,foreign=null}={}){cases.push({handler,label,body,kind,method,query,areas,foreign});}
const read=(handler,query=range)=>add(handler,'GET'+query,null,'owner',{method:'GET',query});
const entry={id,revision:0,type:'sale',date,description:'Venda fictícia',partner:'Cliente fictício',reference:'Teste',category:'wood',amountCents:10000,costCents:5000};
read('company-finance');add('company-finance','save',{action:'save',entry});add('company-finance','cancel',{action:'cancel',entry:{id,revision:1}});
read('company-cash-book');add('company-cash-book','opening',{action:'opening',companyId:'tenant',entry:{date,amountCents:10000,revision:0}});add('company-cash-book','movement',{action:'movement',companyId:'tenant',entry:{id,date,direction:'in',category:'sale',amountCents:10000,description:'Entrada fictícia',partner:'Cliente fictício',reference:'Teste'}});add('company-cash-book','cancel',{action:'cancel',companyId:'tenant',entry:{id,revision:1}},'owner',{foreign:403});
for(const handler of ['company-purchase-payments','company-sale-receipts']){
 read(handler);for(const action of ['initialize','pay','void','due'])add(handler,action,{companyId:'tenant',entryId:id,revision:1,operationId:op,action,date,amountCents:100,paymentId:lineId,payment:{mode:'credit',dueDate:'2026-11-30'},dueDate:'2026-11-30',...(handler==='company-sale-receipts'?{saleDate:date,loadId:null,signature,acknowledged:true}:{})},'owner',{foreign:403});
}
const line={id:lineId,madeiraId:'wood',tipoMedida:'m3',largura:12,espessura:5,comprimento:4,quantidade:1,volume:0.024,estadoMadeira:'seca',unitCents:100000};
const purchase={companyId:'tenant',id,date,supplier:'Fornecedor fictício',reference:'Teste',stock:'estoque1',freightCents:0,otherCents:0,freightIncluded:false,otherIncluded:false,lines:[line]};
add('company-stock-purchase','confirm',purchase,'owner',{foreign:403});
add('company-initial-stock','confirm',{companyId:'tenant',id,date,reference:'Teste',stock:'estoque1',lines:[line],operation:'opening',acknowledged:true},'owner',{foreign:403});
add('company-initial-debt','confirm',{companyId:'tenant',id,date,supplier:'Fornecedor fictício',reference:'Teste',amountCents:10000,dueDate:'2026-11-30'},'owner',{foreign:403});
add('company-opening-stock-cost','save',{companyId:'tenant',unitCents:10000,revision:0},'owner',{foreign:403});add('company-profit-policy','save',{minimumBasisPoints:1000,revision:0});
add('company-load-sale','save',{loadId:'load-a',revision:0,signature,include:true,costCents:null,resolution:'none',manualEntry:null});
const log={companyId:'tenant',id,date,supplier:'Fornecedor fictício',reference:'Teste',freightCents:0,otherCents:0,freightIncluded:false,otherIncluded:false,lines:[{id:lineId,especie:'Pinus',diametro:30,comprimento:4,quantidade:1,unitCents:100000}]};
read('company-log-purchase');add('company-log-purchase','confirm',{action:'confirm',purchase:log},'owner',{foreign:403});add('company-log-purchase','cancel',{action:'cancel',purchase:{companyId:'tenant',id,revision:1}},'owner',{foreign:403});
read('company-log-labour');add('company-log-labour','prepare',{action:'prepare',service:{companyId:'tenant',lineIds:[lineId]}},'owner',{foreign:403});
add('company-log-labour','confirm',{action:'confirm',service:{companyId:'tenant',id,date,client:'Cliente fictício',description:'Serviço fictício',reference:'Teste',lines:[{id:lineId,especie:'Pinus',diametro:30,comprimento:4,quantidade:1,precoMaoObra:100,formula:'diametro_quadrado'}],payment:{mode:'credit',dueDate:'2026-11-30'}}},'owner',{foreign:403});
add('company-log-labour','receive',{action:'receive',service:{companyId:'tenant',id,revision:1,paymentId:op,date,amountCents:100}},'owner',{foreign:403});add('company-log-labour','cancel',{action:'cancel',service:{companyId:'tenant',id,revision:1}},'owner',{foreign:403});
const costs={carrier:100,fuel:0,tolls:0,driver:0,maintenance:0,other:0};read('company-transport','?loadId=load-a');add('company-transport','save',{loadId:'load-a',revision:0,mode:'contracted',date,costs});
read('company-shared-trips');read('company-shared-trips','?id='+id);read('company-shared-trips','?loadIds=%5B%22load-a%22%2C%22load-b%22%5D');
add('company-shared-trips','save',{companyId:'tenant',id,revision:0,date,destination:'Destino fictício',truck:'TESTE',driver:'Condutor fictício',loadIds:['load-a','load-b'],costs:{...costs,handling:0},status:'active',acknowledgeExistingExpenses:false},'owner',{foreign:409});
read('company-order-document','?loadId=load-a&orderId=order-a');
for(const action of ['include','remove'])add('company-order-document',action,{companyId:'tenant',operationId:op,action,loadId:'load-a',orderId:'order-a',revision:0,...(action==='include'?{signature,stockAcknowledged:true}:{})},'owner',{foreign:403});
add('company-order-document','copy',{companyId:'tenant',operationId:op,action:'copy',loadId:'load-a',revision:0,signature,percentages:[]},'owner',{foreign:403});
add('company-price-policy','GET',null,'area-read',{method:'GET',areas:['calculator']});add('company-price-policy','save',{enabled:true,limits:{m3:1},revision:0});
for(const action of ['document-returns','settlement','proof-link','origins','source','confirm','list','receipt']){
 const body=action==='confirm'?{action,companyId:'tenant',id,kind:'order',sourceId:'order-a',signature,revision:0,acknowledged:true,refundServices:false,pickupCents:0,date,lines:[]}:{action,companyId:'tenant',id,kind:'order',sourceId:'order-a',revision:1,mode:'reuse'};
 add('company-material-returns',action,body,'owner',{foreign:['origins','receipt'].includes(action)?400:403});
}
for(const action of ['balance','operation','history','refund','confirm-order'])add('company-customer-credit',action,{action,companyId:'tenant',clientId:'client',id,orderId:'order-a',amountCents:100,acknowledged:true,date,method:'cash',reference:'Teste'},['history','refund'].includes(action)?'owner':action==='confirm-order'?'area-write':'area-read',{areas:['clients','budgets','orders'],foreign:403});
add('company-production','GET',null,'area-read',{method:'GET',areas:['production']});
for(const action of ['start','pause','resume','finish','observation','material','planed-material'])add('company-production',action,{action,id:'order-a',revision:1,index:0,text:action==='observation'?'Observação fictícia':'1x5x12x4',stock:'estoque1'},'area-write',{areas:['production'],foreign:409});
for(const action of ['ignore','stock'])add('company-production-surplus',action,{action,companyId:'tenant',orderId:'order-a',itemIndex:0,surplusIndex:0,stock:'estoque1'},'area-write',{areas:['production','stock'],foreign:403});
for(const action of ['context','proposal','clients','list','history'])add('company-crm',action,{action,companyId:'tenant',opportunityId:id,archiveId:signature},'area-read',{areas:['crm','orders','clients'],foreign:403});
for(const type of ['create','edit','move','sent','start','lost','reopen','link','unlink'])add('company-crm','mutate.'+type,{action:'mutate',companyId:'tenant',command:{id:op,opportunityId:id,expectedRevision:0,type,documentId:'order-a',fields:{clientId:'client',name:'Cliente fictício',phone:'49999990000',interest:'Madeira',estimatedCents:10000,assigneeUid:'owner',nextAction:'Retornar',nextDate:'2026-12-26',notes:'Teste'}}},'area-write',{areas:['crm','orders','clients'],foreign:403});
add('company-crm','sync',{action:'sync',companyId:'tenant',opportunityId:id},'area-write',{areas:['crm','orders','clients'],foreign:403});
for(const action of ['context','link-target','page','delta','link'])add('company-customer-history',action,{action,companyId:'tenant',source:'orders',recordId:'order-a',clientId:'client',revision:1},action==='link'?'area-write':'area-read',{areas:['clients','orders'],foreign:403});
add('company-public-quote','read',{action:'read',companyId:'tenant'},'area-read',{areas:['crm'],foreign:403});add('company-public-quote','save',{action:'save',companyId:'tenant',enabled:false,name:'Catálogo fictício',assigneeUid:'owner',productIds:[]},'owner',{foreign:403});
add('compartilhar-documento','create',{action:'create',document:{tipo:'pedido',source:{orderId:'order-a',revision:1}}},'area-write',{areas:['orders'],foreign:409});
for(const action of ['reuse','update','disable'])add('compartilhar-documento',action,{action,revision:1,companyId:'tenant',sourceKey:'transferencia:audit',document:{tipo:'resumo',destino:'transferencia'}},'area-write',{areas:['stock','calculator'],foreign:403});
for(const action of ['resolve-order-promissoria','order-payment-read','order-paid','owner-read','create','confirm-payment','link-payment','save-payment-link'])add('assinatura-promissoria',action,{action,...(['confirm-payment','link-payment','save-payment-link'].includes(action)?{loadId:'load-a'}:{orderId:'order-a'}),date,amountCents:100,acknowledged:true,revision:0},'owner');
add('budget-schema','prepare-or-read',{},'area-read',{areas:['budgets']});
add('platform-watermark','GET',null,'member',{method:'GET'});add('platform-admin','GET',null,'platform',{method:'GET'});
// Registration is a membership-binding operation, not an area permission.
add('company-register','existing-membership',{token:'A'.repeat(43)},'binding');
export const authorizationCases=cases;
