# Calculadora — tabela da entrada no estoque

Pedido do Lorenzo: trocar os cartões de medidas pela tabela normal.
Base: 4665d07, mantendo o formato anterior dos botões de destino.

O mesmo rascunho de entrada agora aparece em tabela compacta: quantidade,
espessura, largura, comprimento, volume/área e ação. Madeira, tipo/produto e
preço de entrada ficam no cabeçalho do grupo. Linhas com custos distintos
permanecem separadas. Não há novo agrupamento no storage nem soma extra.

Índices de retirada continuam apontando às linhas originais. Totais, payload,
gravação, confirmação atômica e bloqueio de compra confirmada permanecem iguais.
Não houve migração ou operação na empresa de teste.

56/56 testes locais de compra, estoque inicial, interface e inventário HTML,
zero falhas/pulados. Três regressões novas: tabela/índices sem escrita,
botões reais bloqueados após confirmação e nomes não confiáveis escapados.
Chromium local, fixture do renderer real: 393 e 1366 px, quatro medidas,
sem cartões nem overflow horizontal da página. Captura móvel inspecionada.
Não é conferência autenticada no celular do Lorenzo.

A6: um sink passou da montagem de cartões para purchaseTableHtmlV1044.
Revisão específica adicionada: marcação estática, texto e atributo escapados,
números formatados/escapados e índice vindo do array; sem evento inline novo.
159/154 sinks/innerHTML na prévia; 153/148 production. Builds completos gerados.
Sem endpoint, regra, quota ou IAM alterado. Somente site de teste, sem main/PR12.
