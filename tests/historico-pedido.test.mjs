import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {aplicarHistorico} from '../scripts/historico-pedido.mjs';

test('preserva o envio de 5 m³ ao dividir em três comprimentos',()=>{
 const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
 const start=html.indexOf('const TEMPLATE=')+15;
 let end=start+1;
 for(;end<html.length;end++){
  if(html[end]==='\\')end++;
  else if(html[end]==='"')break;
 }
 const app=JSON.parse(html.slice(start,end+1));
 const saida=aplicarHistorico(app);
 assert.equal(aplicarHistorico(saida),saida);
 const trecho=saida.slice(saida.indexOf('function instalarHistorico()'),saida.indexOf('function htmlPlanilhaOrcamentoGuardado('));
 const janela={},fila=[];
 const o={id:'1',status:'pendente',etapasVenda:[],itens:[{comprimento:5,volume:5}]};
 const api=Function('window','orcamentosGuardados','confirm','enfileirarOffline','COL','save','renderOrcamentosGuardados','esc',trecho+'return etapasPedido;')(janela,[o],()=>true,(...args)=>fila.push(args),{},()=>{},()=>{},String);
 api.registrar(o,'Orçamento criado');
 janela.marcarEnvioVenda('1');
 assert.equal(fila.length,1);
 const novo={...o,itens:[2,3,4].map((comprimento,i)=>({comprimento,volume:[1,2,2][i]}))};
 api.registrar(novo,'Orçamento atualizado',Date.now(),o);
 novo.status='confirmado';
 api.registrar(novo,'Pedido confirmado');
 assert.equal(novo.etapasVenda.length,4);
 assert.equal(novo.etapasVenda[1].itens[0].comprimento,5);
 assert.match(api.historico(novo),/Orçamento enviado.*5 m³ em 1 comprimento .*5 m³ em 3 comprimentos/);
 assert.doesNotMatch(api.historico(novo),/Marcar como enviado/);
 assert.doesNotMatch(api.historico({criadoEm:1,confirmadoEm:2}),/Orçamento enviado|m³/);
});
