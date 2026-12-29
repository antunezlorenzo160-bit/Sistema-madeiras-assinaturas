// COMPANY_DOCUMENT_FIELDS_V1042: copy only; saved values and document precedence stay intact.
export function applyCompanyDocumentFieldsV1042(app){
 if(app.includes('id="empresaOrigemDocumentosV1042"'))return app;
 const replace=(from,to)=>{
  if(app.split(from).length!==2)throw Error('Company document field anchor changed: '+from.slice(0,80));
  app=app.replace(from,()=>to);
 };
 replace('Identificação da empresa emitente. Estes dados poderão aparecer automaticamente nos documentos e PDFs.',
  'Cadastro principal da empresa. O CNPJ e a inscrição estadual abaixo são usados nos cabeçalhos dos documentos comerciais e no bloco Dados da empresa ativa copiado para o emissor.');
 replace('<div><label>CNPJ</label><input id="empresaCnpj"',
  '<div><label for="empresaCnpj">CNPJ da empresa — cadastro principal</label><input aria-describedby="empresaOrigemDocumentosV1042" id="empresaCnpj"');
 replace('<div><label>Inscrição estadual</label><input id="empresaIe"',
  '<div><label for="empresaIe">Inscrição estadual da empresa — cadastro principal</label><input aria-describedby="empresaOrigemDocumentosV1042" id="empresaIe"');
 replace('<div class="grid"><div><label>Nome da empresa</label><input id="empresaNome"',
  '<p class="note" id="empresaOrigemDocumentosV1042">Para corrigir os dados da empresa, edite este cadastro e salve. Na preparação fiscal de um carregamento, uma IE específica pode substituir a IE principal somente na seção fiscal. Essa informação não altera este cadastro nem os cabeçalhos comerciais.</p><div class="grid"><div><label>Nome da empresa</label><input id="empresaNome"');
 replace("['ieEmitente','Inscrição estadual do emitente']",
  "['ieEmitente','IE para este carregamento (seção fiscal)']");
 replace('O resumo reúne os dados do carregamento, cliente, empresa ativa e transporte.',
  'Preparado para o seu emissor. O CNPJ vem do cadastro principal da empresa. A IE preenchida aqui vale para a seção fiscal deste carregamento; em branco, a simulação usa a IE principal. Dados já salvos e preferências podem conter outra IE: confira antes de copiar. O bloco Dados da empresa ativa e os cabeçalhos comerciais mantêm a IE principal. Este formulário não altera o cadastro da empresa.');
 replace('Usar configuração do emitente nos próximos</button>',
  'Guardar preferências fiscais neste aparelho</button>');
 return app;
}
