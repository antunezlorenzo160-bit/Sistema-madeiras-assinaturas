import {readFileSync} from 'node:fs';

export function applyInterfacePolishV1041(app){
 if(app.includes('// INTERFACE_POLISH_V1041'))return app;
 const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
 const replace=(from,to)=>{
  if(app.split(from).length!==2)throw Error('Interface polish anchor changed: '+from.slice(0,90));
  app=app.replace(from,()=>to);
 };
 const start=app.indexOf("$('btnSalvarMadeira').addEventListener('click',async()=>{");
 const end=app.indexOf("\n$('btnCancelarEdicao')",start);
 if(start<0||end<start)throw Error('Wood save handler not found.');
 let handler=app.slice(start,end);
 const tail=handler.indexOf('  if(!conexaoOnline()||offlineOps().some(op=>op.nome===COL.madeiras)){');
 if(tail<0||!handler.endsWith('});'))throw Error('Wood persistence boundary changed.');
 handler=handler.slice(0,tail)+'  await salvarMadeiraComRetornoV1041(obj,id);\n});';
 app=app.slice(0,start)+read('ui/interface-feedback.js')+'\n'+handler+app.slice(end);
 replace("const atual=destino===tela||(destino==='madeiras'&&tela==='cadastro')||(destino==='cadastro'&&tela==='cadastro')||(destino==='movimentacoes'&&tela==='estoque'&&document.getElementById('estoqueHistoricoPainel').classList.contains('ativo'))||(destino==='pedidos'&&tela==='orcamento'&&orcSubaba==='guardados');",
         "const atual=destino===destinoMenuV1041(tela,orcSubaba,document.getElementById('estoqueHistoricoPainel').classList.contains('ativo'));");
 // Keep the welcome logo, removing only the watermark behind working screens.
 replace("logoFundoTelasV541.style.setProperty('display',inicio?'none':'block','important');",
         "logoFundoTelasV541.style.setProperty('display','none','important');");
 // Append after the legacy overrides: the large template has styles after </html>.
 app+='\n<style id="interface-polish-v1041">'+read('ui/interface-polish.css')+'</style>\n';
 return app;
}
