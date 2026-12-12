# Romaneio geral da viagem no padrão compacto

O romaneio agora usa o cabeçalho da empresa já configurado no sistema, com logotipo e dados do emitente, faixa verde de identificação, data em formato brasileiro, rota, caminhão e motorista. O volume total e a quantidade de carregamentos ficam no cabeçalho. A impressão espera as imagens e fontes carregarem e revalida a empresa ativa antes de abrir o documento.

As tabelas seguem cinco colunas físicas: peças/lastros, espessura, largura, comprimento e volume. Medidas iguais são agrupadas por cliente, espécie, produto e espessura; larguras, comprimentos e tipos de quantidade distintos continuam separados. Clientes com o mesmo nome mas carregamentos diferentes não são mesclados. Somam-se quantidades e volumes originais antes da formatação; não há recálculo de estoque ou volume a partir das medidas impressas. Quantidade desconhecida fica como traço. Lastros são identificados como Lstr.

O documento reutiliza a paginação compacta em duas colunas. Repete cabeçalho, identificação dos clientes nas continuações e numeração das páginas; informa o volume do cliente e subtotais dos grupos. A projeção do relatório mantém produto e indicadores de lastros/volume fechado para a apresentação física. Não inclui preço, custo de compra, gastos, lucro ou rateio financeiro.

Validação: build completo e sintaxe de 40 scripts aprovados; 53 testes aprovados em quatro arquivos, incluindo agrupamento sem cruzar clientes, medidas distintas, métricas decimais, lastros, dados sem quantidade, entrada imutável, paginação longa, cabeçalho, espera do logotipo, troca de empresa e o fluxo de viagens/financeiro existente. Chromium gerou PDFs reais em A4 e Carta com 221 linhas agrupadas em quatro páginas: nome da empresa, os dois clientes, última medida e 6,0480 m³ preservados; nenhum texto fora da folha e nenhum custo privado impresso. Dados apenas fictícios, sem acesso ao Firebase real.

Somente prévia da PR 12. Pedidos, estoque, vendas, despesas e registros já guardados não foram alterados. A quantidade de páginas de uma viagem real depende da variedade de medidas e do tamanho dos dados do cabeçalho.

## Ajuste da quebra de página

Após a captura enviada pelo usuário, a distribuição em grid foi substituída por colunas nativas balanceadas de impressão. Os wrappers intermediários não criam mais caixas independentes, e cada página lógica permanece junta quando cabe na folha. Fonte, dados e agrupamento foram preservados.

A regressão em Chromium cobre também um romaneio curto com 31 linhas de medidas, três clientes, cinco blocos de espécie/espessura e cabeçalho alto com logotipo. Ele permanece em uma única folha física em A4 e Carta, partindo de janelas de 390 e 1280 pixels. O teste longo de 221 linhas continua com a paginação correta, sem perda ou texto fora da folha.

## Área de face, peso estimado e metros lineares da viagem

O cabeçalho agora apresenta os três totais da carga inteira, sem adicionar colunas por peça. A área de face usa largura em metros × comprimento × quantidade real; os metros lineares usam comprimento × quantidade real. O peso estimado usa volume físico × densidade já registrada na referência congelada do item. Não consulta preços nem busca densidade por nomes semelhantes, e não preenche referências ausentes automaticamente.

O relatório autenticado calcula essas métricas com os itens originais da empresa ativa e retorna somente os agregados, sem expor as referências de peso individuais. O documento aproveita esse resultado; para relatórios antigos ainda em memória, calcula apenas o que estiver disponível. Quantidades técnicas de volume fechado e lastros não são convertidas em peças para inventar área ou metros lineares. Totais sem dados ficam Não informado; totais com parte dos itens conhecidos ficam identificados como parciais.

Build de 40 scripts e 56 testes aprovados. Testes cobrem conversão de cm, soma antes do arredondamento, densidades diferentes por item, informações ausentes, volume fechado/lastros, imutabilidade, relatório real com banco simulado e preservação dos totais financeiros. PDFs reais em A4/Carta validam os novos rótulos e mantêm o caso curto com 31 linhas e três clientes em uma folha, com logotipo, em janelas de celular e PC. Nenhum dado real foi alterado.

## Impressão direta sem aba de documento intermediária

O botão antes abria uma nova janela com o HTML do romaneio e depois chamava a impressão. Essa janela visível foi substituída por um iframe fora da área da tela, dedicado somente à impressão. O documento, os totais e o formato de papel não mudaram. A área oculta espera imagens e fontes, chama a impressão uma vez e é removida ao finalizar. Uma nova tentativa também remove uma área anterior que o navegador não tenha sinalizado como encerrada. Cliques repetidos durante a preparação são ignorados.

Empresa, autorização e relatório são revalidados antes de imprimir. Se a viagem mudar durante a preparação, a impressão é cancelada e a área removida. Nenhum fluxo de promissória, pedido, estoque, entrega ou cobrança é chamado.

Build de 40 scripts e 57 testes aprovados. Chromium com o botão compilado, em 390 e 1280 pixels: nenhuma nova aba, navegação ou documento visível; uma chamada por clique, conteúdo do romaneio correto, limpeza e nova tentativa. O diálogo nativo foi simulado nesse teste; o uso real da tela de impressão do Android deve ser conferido no aparelho. Os PDFs gerados continuam usando o mesmo HTML já validado em A4 e Carta.
