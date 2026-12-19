import {applyCalculatorInputWorkV904} from './calculator-input-work-build.mjs';
import {applyCalculatorNumberFormatV903} from './calculator-number-format-build.mjs';
import {applyLaunchSyncV902} from './launch-sync-build.mjs';
// V901: only changed collections are saved during entry; other document groups keep their prices.
export function applyLaunchLatencyV901(app){
 if(app.includes('// LAUNCH_LATENCY_V901'))return applyCalculatorInputWorkV904(applyCalculatorNumberFormatV903(applyLaunchSyncV902(app)));
 const scoped=(start,end,from,to)=>{
  const a=app.indexOf(start),b=app.indexOf(end,a+start.length);
  if(a<0||b<a)throw Error('Launch latency: missing scope '+start);
  const part=app.slice(a,b);if(!part.includes(from)||part.indexOf(from)!==part.lastIndexOf(from))throw Error('Launch latency: changed anchor '+from);
  app=app.slice(0,a)+part.replace(from,()=>to)+app.slice(b);
 };
 scoped('async function lancar(){','// O número digitado', '      save();\n      atualizarTelasAposLancamento(destino);', '      save([STORAGE.orcamento]);\n      atualizarTelasAposLancamento(destino);');
 scoped('async function lancar(){','// O número digitado', '      movimentos.unshift(mov);save();', "      movimentos.unshift(mov);save([STORAGE.lancamentos,STORAGE.movimentos,eh2?'estoque2_lancamentos_v1':'estoque1_lancamentos_v1']);");
 scoped('function atualizarTelasAposLancamento(destino){','function saldoDimensionalMadeira('," if(destino!=='carga')save();", " // LAUNCH_LATENCY_V901 — budget/stock/load already saved their changed data before this paint.\n if(!['carga','orcamento','estoque1','estoque2'].includes(destino))save();");
 scoped('function repriceLoadsV710(','async function pricePolicyRequestV710(', 'function repriceLoadsV710(checkpoint=false){', 'function repriceLoadsV710(checkpoint=false,onlyGroup=null){');
 scoped('function repriceLoadsV710(','async function pricePolicyRequestV710(', "for(const row of carregamentos){const key=String(row.grupoCargaId||'');if(!groups.has(key))", "for(const row of carregamentos){const key=String(row.grupoCargaId||'');if(onlyGroup!==null&&key!==String(onlyGroup))continue;if(!groups.has(key))");
 scoped('  async function salvarPreCargaSemBaixaV388(','  salvarCargaComBaixa=','    repriceLoadsV710();','    repriceLoadsV710(false,salvo.grupoCargaId);');
 scoped('function renderLancamentos(){','// V377','  repriceLoadsV710();','  repriceLoadsV710(false,sessaoCargaAtual);');
 scoped('  function atualizarFluxoCargaV388(','  // Permite corrigir uma peça','  function atualizarFluxoCargaV388(){','  function atualizarFluxoCargaV388(somenteControles=false){');
 scoped('  function atualizarFluxoCargaV388(','  // Permite corrigir uma peça', '    const painel=garantirPainelCargaV388();if(!painel)return;', '    if(somenteControles)return;\n    const painel=garantirPainelCargaV388();if(!painel)return;');
 scoped('  async function salvarPreCargaSemBaixaV388(','  salvarCargaComBaixa=', '    atualizarFluxoCargaV388();','    atualizarFluxoCargaV388(true);');
 return applyCalculatorInputWorkV904(applyCalculatorNumberFormatV903(applyLaunchSyncV902(app)));
}
