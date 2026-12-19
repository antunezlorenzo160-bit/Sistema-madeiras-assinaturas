# V981 — Nome da madeireira e apresentação externa da devolução

O link e o PDF do comprovante passam a usar o nome configurado em `lerEmpresaDocumentoV421`, a mesma fonte dos outros documentos. O backend limita o nome a 150 caracteres e utiliza o nome registrado da empresa como alternativa. Mantém-se o título Comprovante de devolução, sem repeti-lo como nome da empresa.

A cópia pública omite identificação dos estoques internos (Retorno/Origem/Destino: Estoque 1/2). A condição disponível é apresentada ao cliente como Material aprovado. As medidas, peças, condição em avaliação/danificado, situação e valores dos acertos permanecem. O PDF usa o mesmo termo público e coloca o nome da madeireira na primeira linha. O painel interno ainda conserva o estoque de retorno para conferência operacional.

Ao reabrir o compartilhamento de um link V980, uma migração de apresentação preserva o endereço, acertos, totais e data do conteúdo original, alterando apenas nome/identificação interna. O histórico registra a mudança e incrementa a revisão. Links desativados permanecem desativados. O visualizador também omite estoques de cópias antigas na apresentação; para adicionar o nome configurado ao link antigo, basta reabrir Compartilhar link no sistema. Nenhum reembolso ou estoque é movimentado.

Verificação: 5 casos de domínio e 3 de interface aprovados, incluindo novo nome, omissão do estoque, migração sem alterar valores/data/token e cabeçalho do PDF. 6 suítes pertinentes aprovadas; build completo e sintaxe dos 40 scripts, mais checagem do visualizador público. Dados de teste simulados; ferramentas não alteraram registros Firebase reais. Sem teste visual no Chromium.
