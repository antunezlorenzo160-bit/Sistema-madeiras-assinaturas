import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';import {crmSuggestedWood} from '../public/crm.mjs';
test('preparing CRM budget selects Cedrinho through original change handler without launching an item',()=>{
 const events=[],fields={};for(const id of ['orcCliente','orcTelefone','calcMadeira'])fields[id]={value:'',options:[{value:''},{value:'cedro'}],dispatchEvent:e=>events.push([id,e.type])};
 const context={window:{},parent:{__smEmployeeCan:()=>true},orcamento:[],orcamentoGuardadoEmEdicao:null,madeiras:[{id:'cedro',nome:'Cedrinho'}],crmSuggestedWood,$:id=>fields[id],Event:class{constructor(type){this.type=type;}},document:{querySelector:()=>({dispatchEvent(){}})},abrirInicioDestinoV492:tab=>events.push(['nav',tab])};vm.createContext(context);vm.runInContext(readFileSync(new URL('../ui/crm-core.js',import.meta.url),'utf8'),context);
 const row={id:'op',interest:'1 m³ de cedrinho',contact:{name:'Cliente teste',phone:'5549999990000'}};context.window.__smCrmCoreV913.startBudget(row);assert.equal(fields.calcMadeira.value,'cedro');assert(events.some(([id,type])=>id==='calcMadeira'&&type==='change'));assert.equal(context.orcamento.length,0);
 fields.calcMadeira.value='';context.madeiras.push({id:'second',nome:'Cedrinho'});fields.calcMadeira.options.push({value:'second'});context.window.__smCrmCoreV913.startBudget(row);assert.equal(fields.calcMadeira.value,'');
 context.orcamento.push({id:'existing'});assert.throws(()=>context.window.__smCrmCoreV913.startBudget(row),/orçamento em andamento/);
});
