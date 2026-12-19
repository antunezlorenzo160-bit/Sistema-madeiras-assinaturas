# V907 — totais por produto nos links compartilhados

Adiciona a seção “Totais por produto” antes dos itens no link do resumo, orçamento e pedido. Agrega dimensões e espécies pelo nome do produto e unidade física, preservando os itens detalhados. Pacotes e peças são somados quando conhecidos; lastros, venda fechada e totais sem contagem física não inventam peças. Unidades diferentes permanecem separadas. Os valores físicos são somados com precisão fixa antes da formatação.

Exemplo conferido: Asualho 8 pk / 48 pç / 9,24 m²; Forro 3 pk / 42 pç / 12,60 m²; Prancha 7 pç / 0,2288 m³. Fontes e estoque não são alterados pela agregação. O processamento ocorre apenas ao criar o documento compartilhado, sem novos eventos de digitação ou sincronização.

Compatibilidade: o campo é opcional e validado no servidor. Links antigos continuam abrindo; gerar novo link para obter os totais. Textos são exibidos via textContent.

Validação: build completo e 39 scripts com sintaxe válida; seis arquivos de testes Node aprovados (totais, pacotes, edição de blocos, digitação, lançamentos e sincronização). Chromium: seção e itens em 320/390/820 px sem transbordamento; links antigos preservados; entrada nativa 1/12/123 preservada; 80 lançamentos em quatro destinos sem aguardar rede, com totais e filas corretos. Maior duração local observada: 66,4 ms no teste de lançamentos. Fixtures usam dados fictícios e rede simulada. Android nativo não testado; dados de clientes não acessados.

Publicação limitada à PR 12, sem alteração de produção.
