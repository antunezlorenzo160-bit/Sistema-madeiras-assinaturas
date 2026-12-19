# Comprimentos no orçamento interno de volume fechado

O orçamento compacto do celular oculta a coluna Comprimento e combina as medidas numa só célula. As linhas comuns já repetiam ali o comprimento; as de volume fechado não. Os três valores continuavam salvos (como demonstrado no link compartilhado), mas não eram exibidos na tela interna.

A linha de volume fechado agora reutiliza o mesmo span responsivo da linha comum: mostra o comprimento junto às medidas no layout compacto e mantém a coluna original no PC e na impressão. Não altera peças, agrupamento, valores ou dados salvos, nem o link compartilhado.

O total visual por espécie também deixa de contar linhas de volume fechado como peças ou de multiplicar seu comprimento pela quantidade técnica 1. Para volumes fechados, informa Volume fechado, volume e valor. Num grupo misto, quantidades e metros lineares conhecidos são sinalizados como parciais. Área calculada a partir de peças também respeita essa ausência de quantidade. Peso por densidade e volume permanece válido.

Build completo com 40 scripts aprovado. Onze testes aprovados em três arquivos, incluindo 1+2+2 m³, R$ 12.500,00, ausência de 3 peças/12 metros lineares inventados, grupo misto parcial e preservação dos dados. Chromium com o ramo compilado e os estilos reais da aplicação confirma comprimentos 4 m, 5 m e 3 m visíveis em 390 e 1280 pixels, sem perda de largura mista, volumes ou preços.

Somente exibição e totais visuais. Nenhum registro real ou estoque acessado. Publicação apenas na prévia da PR 12.
