export function applyLaunchSyncV902(app){
 if(app.includes('// LAUNCH_SYNC_CALLS_V902'))return app;
 if(!app.includes('// LAUNCH_SYNC_IDLE_V902'))throw Error('Launch sync scheduler missing');
 const scope=(start,end,min=1)=>{
  const a=app.indexOf(start),b=app.indexOf(end,a+start.length);if(a<0||b<a)throw Error('Launch sync scope missing '+start);
  const part=app.slice(a,b),calls=(part.match(/sincronizarOfflineOps\(\)\.catch\(/g)||[]).length;
  if(calls<min)throw Error('Launch sync calls changed '+start);
  // Scheduler returns immediately. Queue writes and persistence stay in their original order.
  app=app.slice(0,a)+part.replace(/sincronizarOfflineOps\(\)\.catch\([^;\n]*\);/g,'agendarSyncLancamentoV902();')+app.slice(b);
 };
 scope('async function lancar(){','// O número digitado',2);
 scope('  async function salvarPreCargaSemBaixaV388(','  salvarCargaComBaixa=');
 scope('async function salvarTransferenciaEntreEstoquesOffline(','// V375');
 scope('function registrarConferenciaMaterialAposLancamento(','const credentialV456=');
 scope('function confirmarUsoProducaoAposLancamento(','function ',1);
 // Policy adoption during a new row is also on the entry path.
 scope('function adoptCurrentLoadPricingV730(','function previewDocumentValueV710(');
 return app.replace('// LAUNCH_SYNC_IDLE_V902','// LAUNCH_SYNC_CALLS_V902\n// LAUNCH_SYNC_IDLE_V902');
}
