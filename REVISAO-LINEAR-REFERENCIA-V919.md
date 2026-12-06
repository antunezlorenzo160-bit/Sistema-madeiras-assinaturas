# Referência proporcional para metro linear

Implementação restrita ao cadastro e à calculadora internos. O formulário público permanece para a próxima etapa. Produção não publicada.

Em Cadastro de madeiras → m/linear → tipo/produto, o preço proporcional permite informar largura (cm), comprimento (m) e valor por peça de referência, com varejo e atacado opcional. A calculadora pede a largura e usa o comprimento e a quantidade atuais. Exemplo confirmado: 10 cm × 3 m por R$ 30; 20 cm × 3 m custa R$ 60; 20 cm × 6 m custa R$ 120 por peça. Não há arredondamento intermediário do preço por metro.

Tipos antigos mantêm preço fixo por metro até a ativação explícita da referência. O reajuste percentual geral altera também os preços da peça de referência. Referências inválidas são rejeitadas antes de salvar; reajuste que zeraria a referência é recusado antes de modificar os cadastros selecionados.

Metros físicos continuam sendo metros lineares. Quantidade vazia continua representando metragem total, sem inventar comprimento individual ou peças. CMDP, encaixe e friso preservam as regras anteriores, aplicadas ao preço proporcional. Varejo/atacado automático continua usando o total físico em metros.

Lançamentos preservam largura e uma cópia da referência; documentos existentes não são recotados por uma simples alteração do cadastro. Recotação explícita do CRM aproveita o catálogo atual. Se uma cotação antiga não tiver largura e o tipo passar a exigir referência, é preciso conferir essa medida; nenhuma largura é presumida.

Estoque e custo de produtos lineares com largura conhecida ficam separados por largura. Saldo antigo sem largura não é convertido automaticamente. Compras preservam largura e metragem, mantendo autorização, isolamento por empresa e transação existentes. Documentos e resumos compartilhados exibem a largura quando informada.

## Validação

- Build completo aprovado, com verificação sintática de 39 scripts.
- 16 arquivos de testes aprovados: referência linear, metragem total e lançamento offline real extraído do aplicativo, unidades, preços automáticos, serviços, CMDP, custo médio, compras, recotação CRM, latência, agendamento de sincronização, documentos, interface de compras, lotes offline e totais compartilhados.
- Casos novos cobrem os valores R$ 30/60/120, quantidade, referência congelada, largura obrigatória antes de enfileirar, atacado, reajuste percentual, metragem total, persistência por serialização, separação de estoque/custo e descrição nos documentos.
- Cálculo auxiliar mantém o valor nativo do input e evita alterar classes/textos repetidos. Nenhum novo acesso à rede, sincronização ou renderização geral foi adicionado aos eventos de digitação.
- Testes usam dados fictícios e banco simulado. Nenhum registro Firebase real foi alterado.

Pendente: conferência visual no PC/celular e teste no aparelho real. O teste de navegador foi impedido pelo ambiente ao abrir socket local (PermissionError); não há comprovação de latência no Android. A integração do preço proporcional com o simulador público não faz parte desta etapa, conforme a pausa solicitada pelo usuário.

Prévia: https://deploy-preview-12--famous-marigold-4e370d.netlify.app


## Entrada direta da prévia V920

O usuário abriu o link da prévia e ainda recebeu fotos sem o novo bloco. A causa no aparelho permanece não confirmada. O HTML obtido por HTTP do endereço da PR12 contém LINEAR_REFERENCE_V919 e o campo, enquanto a imagem mostra o texto antigo. Não atribuir isso somente a cache, nem pedir limpeza de armazenamento.

O build agora gera /previa-linear-v919.html, uma cópia idêntica do aplicativo final, no mesmo domínio. Essa navegação não faz parte das rotas / e /index.html atendidas pelo fallback do service worker. Mantém autenticação, empresa, permissões, armazenamento e caminhos relativos existentes. Não faz migrações nem apaga dados. O arquivo só é gerado na prévia; em produção é removido. Recebe Cache-Control de revalidação. O build recusa gerar a entrada se o formulário atualizado não estiver no aplicativo final.

Validação: build completo com 39 scripts; testes da entrada idêntica/recusa de build antigo/produção desabilitada, referência linear, lançamento e sincronização aprovados. Teste Chromium isolado do formulário extraído do HTML servido, a 390 px, exibiu a largura de referência e calculou R$15/m para 10cm × 1m por R$15. Este teste cobre a renderização do formulário; não usa login real nem valida toda a aplicação com Firebase.


## Formulário simplificado por largura V921 (substitui a apresentação anterior)

A pedido do usuário, em m/linear a sequência passa a ser espécie, código da espécie, largura em cm, atacado R$/m e varejo R$/m, com + Nova largura. Não há checkbox de referência, comprimento nem preço por peça no formulário. Produto/código de produto/encaixe/friso continuam editáveis em Produto e serviços (opcional). Produto padrão para novos cadastros sem nome específico: Metro linear. Outro produto continua disponível; nomes repetidos com preços por largura são rejeitados para não vincular preços ao produto errado.

Cada produto guarda até 50 larguras únicas em largurasLinearV921, com preços por metro de varejo/atacado. A largura exata usa o preço cadastrado; larguras adicionais usam proporção da largura cadastrada mais próxima, em empate a menor. A explicação fica junto de + Nova largura e a calculadora informa a base escolhida. O total continua preço por metro × comprimento × quantidade, com regras existentes de CMDP e serviços.

Referências anteriores por peça são exibidas como preço por metro, sem arredondamento intermediário, e passam ao formato por largura ao guardar. Cadastros antigos de preço fixo sem largura são preservados até preencher a largura. Nenhum documento já salvo é recotado automaticamente. Normalização/sincronização mantêm as tabelas; lançamento registra largura e cópia dos preços da tabela. Reajuste geral atualiza todas as larguras, com validação prévia contra referências inválidas.

Validação: build 39 scripts e 14 arquivos de testes aprovados (referência antiga, largura nova, lançamento real offline, preços automáticos, serviços/CMDP, compras/custo médio, CRM, latência/sincronização, documentos e unidade). Chromium isolado do formulário a 390px aprovou largura/atacado/varejo, adicionar segunda largura, leitura dos preços, ausência de comprimento/preço por peça, controles antigos ocultos e seção opcional fechada. Não foi usado login real nem alterados registros Firebase. Integração do simulador público continua fora desta etapa.

## Produto e serviços visíveis por produto V922

Substitui a apresentação recolhida de V921. Cada produto em m/linear começa com Tipo/produto e Código visíveis; seguem suas larguras/preços e os controles de Encaixe, Friso e percentuais, também sempre visíveis. Removido o details Produto e serviços (opcional). O botão passa a + Novo produto. Nome do produto é obrigatório em novas linhas; nomes dos cadastros existentes são mantidos.

Serviços continuam independentes por produto. Não há ativação automática pelo texto Espelho: o vendedor escolhe os serviços para esse produto. Nova largura reutiliza as opções do produto; Novo produto começa com encaixe/friso desmarcados e percentuais zero, usando a rotina original. A edição de um produto existente mantém suas opções e taxas. Não foi alterada a cobrança, preço proporcional, estoque, sincronização ou digitação da calculadora.

Validação: build com 39 scripts e sete arquivos de testes pertinentes aprovados. Chromium em viewport 390px conferiu os campos visíveis sem details, Espelho com serviços 5%/7%, manutenção ao adicionar largura e novo produto Ripa sem serviços. O leitor real do cadastro preservou as duas larguras e os serviços separados nos dois produtos. O teste é isolado do formulário, sem login real/Firebase.

## Largura opcional / produto Padrão V923

Uma única linha com largura vazia passa a representar Padrão, com preços fixos de atacado e varejo por metro. Vale também para produto novo; não é mais restrito a cadastros antigos. O campo indica opcional e tem placeholder Padrão. Preços continuam obrigatórios/validados. Para produtos com várias linhas, todas as larguras devem ser preenchidas; não há mistura implícita de um padrão sem medida com referências numéricas no mesmo produto.

O formato persistido de Padrão reaproveita os preços fixos existentes, com largurasLinearV921 e referenciaLinearV919 nulos. Assim, sincronização, estoque e tabelas de varejo/atacado mantêm suas estruturas anteriores. Produtos numéricos continuam proporcionais e exigindo largura na calculadora.

A calculadora identifica o produto fixo com Padrão no seletor e no aviso, e não pede largura. Um valor de largura remanescente do produto anterior não interfere no preço nem é gravado como medida do produto Padrão. Serviços e larguras numéricas dos demais produtos não são alterados.

Validação: build de 39 scripts; nove arquivos de testes pertinentes aprovados; teste real extraído do lançamento offline confirmou Rodapé padrão R$8/m, 3m × 2 peças = R$48, largura gravada zero mesmo com 20cm remanescentes no input. Chromium isolado em 390px confirmou cadastro novo sem largura, atacado7/varejo8, leitura dos preços fixos e aviso Padrão, preservando os serviços separados de Espelho e Ripa. Nenhum registro Firebase real foi alterado.

## Padrão no campo Largura V925

Padrão passa a ser exibido dentro do campo Largura da calculadora, como leitura fixa. Removido o sufixo automático do seletor Tipo e ocultada a frase anterior abaixo dele. O nome e o código do produto permanecem no seletor.

A apresentação usa um campo de texto somente leitura separado do input numérico existente. O input numérico não muda de tipo, valor ou listeners, e não é usado como medida para produto padrão. Ao selecionar um produto com medidas, o campo numérico reaparece normalmente; em m³ ele também retorna. Preços, metros, serviços e gravação dos itens não foram alterados.

Validação: build 40 scripts; sete arquivos de testes pertinentes aprovados. Chromium isolado do formulário/calculadora confirmou Padrão visível no campo Largura a 390px e 1280px, input numérico oculto sem perder seu valor, e restauração do input numérico ao trocar para produto proporcional e para m³. Sem dados Firebase reais. O mecanismo V924 identifica e disponibiliza esta atualização automaticamente na prévia.
