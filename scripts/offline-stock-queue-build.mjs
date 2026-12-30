import {readFileSync} from 'node:fs';
export function applyOfflineStockQueueV1025(app){
 if(app.includes('// OFFLINE_STOCK_QUEUE_V1025'))return app;
 const replace=(before,after)=>{if(!app.includes(before)||app.indexOf(before)!==app.lastIndexOf(before))throw Error('Offline stock queue anchor changed: '+before.slice(0,90));app=app.replace(before,()=>after);};
 const entry='  async function conferirEDarBaixaCargaV388(grupoId){';
 replace(entry,readFileSync(new URL('../ui/stock-conference-feedback.js',import.meta.url),'utf8')+'\n'+readFileSync(new URL('../ui/offline-stock-queue.js',import.meta.url),'utf8')+'\n'+entry+"\n    const offlineItemsV1025=itensGrupoCargaV388(grupoId,'aguardando_conferencia');\n    if(pendingStockGroupV1025(grupoId)||supportsStockConferenceV1025(offlineItemsV1025))return queuePhysicalStockConferenceV1025(grupoId,offlineItemsV1025);");
 const executor='  async function executarBaixaConferidaCargaV390(grupoId,itens,{ajustes=[]}={}){';
 replace(executor,executor+"\n    if(pendingStockGroupV1025(grupoId)||supportsStockConferenceV1025(itens))return queuePhysicalStockConferenceV1025(grupoId,itens);\n");
 replace('<div class="v392-carga-meta"><span>${esc(dataCargaV392(itens))}</span>', '<div class="v392-carga-meta">${window.__smStockPendingBadgeV1025?.(gid)||\'\'}<span>${esc(dataCargaV392(itens))}</span>');
 // Zero protected rows stay on the server to reject old writes, not as visible stock.
 for(const name of ['Est1','Est2'])replace('let servidor'+name+'=docsParaArray(snap'+name+');','let servidor'+name+'=docsParaArray(snap'+name+').filter(row=>!(row.stockReconciliationProtectedV1025===true&&Number(row.quantidade)===0&&Number(row.volume)===0));');
 for(const anchor of ['function renderCarregamentosV392(){','function atualizarFluxoCargaV388(somenteControles=false){'])replace(anchor,anchor+'window.__smStockUIV1050?.schedule();');
 return app;
}
