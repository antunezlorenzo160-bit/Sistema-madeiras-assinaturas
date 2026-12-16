installSearchSelectV1016(document,{
 context:()=>String(empresaV456)+':'+String(authV456.currentUser?.uid||''),
 describeOptions:select=>{
  const clients=new Map(listaClientesV492().map(client=>[String(client.id),client]));
  return option=>{const client=clients.get(String(option.value));if(!client||!String(option.textContent).includes(client.nome))return null;
   return {title:client.nome,detail:[client.telefone?'Telefone: '+client.telefone:'',client.documento?'CPF/CNPJ: '+client.documento:'',[client.cidade,client.uf].filter(Boolean).join(' / ')].filter(Boolean).join('\n'),search:[client.nome,client.telefone,client.documento,client.cidade,client.uf].filter(Boolean).join(' ')};
  };
 }
});
