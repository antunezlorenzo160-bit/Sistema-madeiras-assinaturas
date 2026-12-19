# V910 — cadastro de madeiras por unidade

A aba Madeiras recebe Unidade (un.), com espécie, tipo/produto, bitola/medidas, qualidade obrigatória 1ª ou 2ª, código opcional, preço positivo por unidade, quantidade inicial inteira, mínimo inteiro e observação. Cada qualidade tem registro, preço e saldo próprios. A mesma combinação de espécie, produto, bitola e qualidade não pode ser duplicada; outras medidas e qualidades são independentes.

Permite criar, editar e excluir pelo cadastro existente. Usa a fila offline durável e as verificações existentes de empresa, plano e funcionário, mantendo a indicação de envio pendente até confirmação. O tipo unidade e a bitola são preservados na normalização/reabertura e na assinatura de sincronização. Uma falha na fila não altera a lista em memória. Valores são renderizados por textContent. A edição conserva metadados anteriores. O painel de unidades só é reconstruído quando selecionado.

Escopo desta entrega: cadastro, preço e saldo inicial por unidade. Não habilita ainda compra, baixa, orçamento, carregamento ou cálculo por unidade; os seletores existentes continuam filtrando seus próprios tipos, para não tratar unidades como m³. Não reclassifica registros existentes nem modifica suas medidas. Quantidades iniciais não geram compra financeira.

Validação: build completo, 39 scripts com sintaxe válida e cinco arquivos de testes Node aprovados. Fixture Chromium usa o formulário e os handlers reais gerados, com persistência simulada: criar 1ª/2ª com preços/saldos diferentes, rejeitar duplicata, editar uma sem alterar a outra, normalizar/reabrir, recusar gravação sem modificar registros e voltar ao cadastro m³. Viewports 320/390/820 px. Teste de digitação nativa e 80 lançamentos nos quatro destinos existentes aprovados (maior duração local observada: 46,6 ms). Dados fictícios; nenhuma gravação Firebase real por ferramentas. Android nativo não testado.

Somente prévia da PR12. Produção não publicada.
