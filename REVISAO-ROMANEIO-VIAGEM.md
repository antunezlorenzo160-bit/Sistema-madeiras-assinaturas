# Romaneio geral da viagem no padrão compacto

O romaneio agora usa o cabeçalho da empresa já configurado no sistema, com logotipo e dados do emitente, faixa verde de identificação, data em formato brasileiro, rota, caminhão e motorista. O volume total e a quantidade de carregamentos ficam no cabeçalho. A impressão espera as imagens e fontes carregarem e revalida a empresa ativa antes de abrir o documento.

As tabelas seguem cinco colunas físicas: peças/lastros, espessura, largura, comprimento e volume. Medidas iguais são agrupadas por cliente, espécie, produto e espessura; larguras, comprimentos e tipos de quantidade distintos continuam separados. Clientes com o mesmo nome mas carregamentos diferentes não são mesclados. Somam-se quantidades e volumes originais antes da formatação; não há recálculo de estoque ou volume a partir das medidas impressas. Quantidade desconhecida fica como traço. Lastros são identificados como Lstr.

O documento reutiliza a paginação compacta em duas colunas. Repete cabeçalho, identificação dos clientes nas continuações e numeração das páginas; informa o volume do cliente e subtotais dos grupos. A projeção do relatório mantém produto e indicadores de lastros/volume fechado para a apresentação física. Não inclui preço, custo de compra, gastos, lucro ou rateio financeiro.

Validação: build completo e sintaxe de 40 scripts aprovados; 53 testes aprovados em quatro arquivos, incluindo agrupamento sem cruzar clientes, medidas distintas, métricas decimais, lastros, dados sem quantidade, entrada imutável, paginação longa, cabeçalho, espera do logotipo, troca de empresa e o fluxo de viagens/financeiro existente. Chromium gerou PDFs reais em A4 e Carta com 221 linhas agrupadas em quatro páginas: nome da empresa, os dois clientes, última medida e 6,0480 m³ preservados; nenhum texto fora da folha e nenhum custo privado impresso. Dados apenas fictícios, sem acesso ao Firebase real.

Somente prévia da PR 12. Pedidos, estoque, vendas, despesas e registros já guardados não foram alterados. A quantidade de páginas de uma viagem real depende da variedade de medidas e do tamanho dos dados do cabeçalho.
