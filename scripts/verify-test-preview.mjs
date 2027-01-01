import {readFileSync,writeFileSync,readdirSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {parseExpressionAt} from 'acorn';
import {TEST_PROJECT,TEST_SITE,REVIEWED_COMMIT} from './prepare-test-preview.mjs';
import {sinksOf} from './lib/html-security-audit.mjs';
const root=new URL('../',import.meta.url),html=readFileSync(new URL('public/index.html',root),'utf8');
const start=html.indexOf('const TEMPLATE=')+'const TEMPLATE='.length,app=JSON.parse(html.slice(start,parseExpressionAt(html,start,{ecmaVersion:'latest'}).end));
for(const marker of ['MOVEMENT_HISTORY_V1035','STOCK_SEARCH_SUMMARY_V1036','budgetKindV1037','stockChartCatalogV1038','stockChartWithCatalogV1038','ORDERS_CONFIRMATION_V1039','pedirConfirmacaoPedidoV1039','CALCULATOR_DESTINATION_V1040','calcAbrirOrcamentoV1040','INTERFACE_POLISH_V1041','empresaOrigemDocumentosV1042','BUDGET_PRICE_GUARD_V1043','validarPrecoM2CalculadoraV1043','CLOSED_STOCK_V1046','closedStockChoiceV1046','closedStockUseV1046','closedStockSourceV1046','renderClosedStockV1046','closedVolumeM3V1046','STOCK_CONFERENCE_FEEDBACK_V1050','stockFeedbackConfirmV1050','closedStockRefusalV1050','stockClosedShortageV1050','priceDiagnosticV1050','prepararProximaToraV1048','ENTRY_KEYS_V1051','stock-mobile-layout-v1052','requestDiagnosticV1051','RECORD_CONNECTION_REOPEN_V1054','calcKeyboardNoticeV1054','CLOSED_STOCK_SPECIES_HEADING_V1053'])if(!app.includes(marker))throw Error('Correção ausente: '+marker);
for(const name of ['firebaseConfig','config']){
 const text=name==='firebaseConfig'?app:html.slice(parseExpressionAt(html,start,{ecmaVersion:'latest'}).end);
 const pattern=new RegExp('const '+name+'\\s*=\\s*'),match=pattern.exec(text);
 if(!match)throw Error('Configuração ausente: '+name);
 const at=match.index+match[0].length,config=JSON.parse(text.slice(at,parseExpressionAt(text,at,{ecmaVersion:'latest'}).end));
 if(config.projectId!==TEST_PROJECT)throw Error('Projeto incorreto em '+name);
}
function scan(dir){
 for(const file of readdirSync(dir)){const path=new URL(file,dir);if(statSync(path).isDirectory())scan(new URL(file+'/',dir));else if(/\.(?:html|mjs|js|json|webmanifest)$/.test(file)&&readFileSync(path,'utf8').includes('estoque-madeiras-cc4d7'))throw Error('Referência de produção no arquivo '+path.pathname);}
}
scan(new URL('public/',root));
const backend=readFileSync(new URL('Netlify/Funtions/lib/platform-auth.mjs',root),'utf8');
if(!backend.includes("if (account.project_id !== '"+TEST_PROJECT+"')")||backend.includes("if (account.project_id !== 'estoque-madeiras-cc4d7')"))throw Error('Servidor não foi isolado no projeto de teste.');
if(!html.includes('// FRESH_ACCESS_STARTUP_V11')||!html.includes('Acesso offline • revisão 11'))throw Error('Correção de primeiro acesso ausente.');
if(!readFileSync(new URL('Netlify/Funtions/lib/finance-context.mjs',root),'utf8').includes('FINANCE_PREVIEW=true'))throw Error('Namespace financeiro não é o de prévia.');
const reviewed=new Set(Object.values(JSON.parse(readFileSync(new URL('docs/reviews/pr12-a6-sink-review.json',root),'utf8'))).map(row=>row.sha256));
const sinks=sinksOf(html);
if(sinks.some(sink=>!reviewed.has(sink.sha256)))throw Error('Saída HTML mudou; revisão de fonte necessária antes do deploy.');
const purchase=readFileSync(new URL('Netlify/Funtions/lib/stock-purchase.mjs',root),'utf8');
if(!purchase.includes('unavailablePurchaseTypeV1041')||!purchase.includes('m3TypeChoicesV829(wood.bitolas,line.espessura,wood.tiposGeraisM3)'))throw Error('Bloco 7 ausente no backend.');
if(!app.includes("document.addEventListener('wheel'"))throw Error('Proteção de rolagem ausente.');
if(!app.includes('.linear-width-row-v921 label,'))throw Error('Correção dos campos lineares ausente.');
if(!app.includes('linesHost.innerHTML=purchaseTableHtmlV1044(draft.lines)'))throw Error('Tabela de entrada ausente.');
if(!app.includes('beginLaunch(){if(active()){dismissed=false;armed=true;'))throw Error('Correção do foco ausente.');
if(!app.includes('launchValues=new Map(Array.from('))throw Error('Correção da limpeza ausente.');
if(!app.includes('purchaseLaunchNoticeV1045'))throw Error('Aviso de lançamento ausente.');
if(!app.includes("status.textContent='Limites de preço consultados.';")||app.includes("status.textContent='Limites da empresa atualizados.';"))throw Error('Aviso de consulta incorreto.');
const reconcile=readFileSync(new URL('Netlify/Funtions/lib/offline-stock-reconciliation.mjs',root),'utf8');
for(const marker of ['closedStockOriginV1046','purchaseVolumeUnits(model.volume)','Saldo de m³ fechado insuficiente'])if(!reconcile.includes(marker))throw Error('Baixa fechada ausente no servidor: '+marker);
if(!purchase.includes('closedVolumeM3V1046')||!purchase.includes('stockReconciliationProtectedV1025:true'))throw Error('Entrada fechada sem proteção do servidor.');
const toras=readFileSync(new URL('public/toras.mjs',root),'utf8');
for(const marker of ['LOG_ENTRY_FLOW_V1048','prepararProximaToraV1048','instalarAtalhosToras'])if(!toras.includes(marker))throw Error('Fluxo de toras ausente: '+marker);
if(!html.includes('RESPONSE_BODY_DEADLINE_V1051'))throw Error('Leitura com prazos separados ausente.');
const title='Prévia TESTE — blocos 1–9 — '+REVIEWED_COMMIT.slice(0,7);
if(!html.includes('<title>'+title+'</title>')||!app.includes('<title>'+title+'</title>'))throw Error('Título não identifica os blocos 1–9.');
const manifest={environment:'test-only',projectId:TEST_PROJECT,siteId:TEST_SITE,reviewedSourceCommit:REVIEWED_COMMIT,blocks:[1,2,3,4,5,6,7,8,9],corrections:['linear-catalog-fields','budget-price-guard','purchase-summary-table','calculator-width-focus','calculator-width-reset','calculator-single-outline','purchase-launch-notice','closed-volume-stock','optional-pieces-from-closed','price-policy-consultation-notice','stock-conference-feedback','stock-closed-shortage-review','preserved-queue-error-feedback','price-policy-diagnostic','toras-entry-flow','entry-keyboard-contract','separate-response-deadlines','stock-mobile-table-containment','stock-species-headings','record-db-reopen-before-transaction','keyboard-navigation-while-launch-disabled'],loginRevision:11,serverProjectId:TEST_PROJECT,htmlSha256:createHash('sha256').update(html).digest('hex'),sinks:sinks.length,generatedAt:new Date().toISOString()};
writeFileSync(new URL('public/sm-preview-version.json',root),JSON.stringify(manifest,null,2)+'\n');
console.log(JSON.stringify(manifest,null,2));
