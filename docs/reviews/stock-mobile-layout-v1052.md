# Planilhas do estoque cortadas no celular — v1052

Candidato sobre `738430b5992eceb453e5e255d7874f774c0d9b2c`, preservando suas teclas e a separação dos prazos de leitura de respostas. Branch isolada `chatgpt/estoque-planilha-mobile`. Nenhum deploy, merge na main/PR 12 ou alteração de dados da empresa. A prévia publicada continua em f755272.

Lorenzo mostrou o Estoque 1 no celular: conteúdo da planilha normal e do saldo fechado estende-se além da borda direita. A fonte contém `body.estoque-fixo-v477 main` com overflow-x hidden, tabelas com largura mínima e overrides móveis que deixam o overflow das tabelas visível. Essa combinação pode esconder colunas no painel, em especial a última coluna Saldo do estoque fechado.

A mudança é somente CSS e sua inclusão no build existente:

- Em tela até 900px, fixa a largura máxima do main/painéis no espaço disponível, usando min-width zero e border-box.
- Contém tabelas largas em seus próprios wrappers, com overflow horizontal automático e gesto horizontal/vertical preservado.
- Permite quebra dos textos das células da planilha m³ e da nota do saldo fechado.
- Conserva as tabelas, colunas e valores. Não converte a apresentação em cartões nem remove a coluna Saldo.
- Os dois estoques usam o mesmo painel; a correção é compartilhada. Impressão e telas acima de 900px ficam fora das novas regras.

Verificação: pipeline normal compilado localmente em deploy-preview e production. Regressões de apresentação/estoque e inventário HTML: **20/20 em cada contexto**, zero pulados. Nenhum sink HTML novo ou alterado; fingerprints do artefato atualizados após revisar a inclusão de CSS estático. Sem teste novo que apenas reproduza a implementação.

**Limite visual:** Chromium local não conseguiu iniciar, com `setsockopt: Operation not permitted` no Crashpad. Tentativas com permissão adicional não chegaram a produzir evidência e foram interrompidas; não há captura ou medida de layout antes/depois validada. O script de exploração permanece fora do commit. Portanto esta é correção candidata de código, não aprovação visual do resultado.

Após auditoria e atualização autorizada da prévia, conferir no celular real a tabela por peças, m³ fechado e madeira verde nos dois estoques. A página e os painéis devem caber na largura visível; se a tabela for mais larga, todas as colunas devem ser alcançáveis pela rolagem dentro dela. Conferir também nomes longos e avisos de reserva, sem esconder valores e sem mudar os saldos. Não limpar as pendências para fazer esse reteste.
