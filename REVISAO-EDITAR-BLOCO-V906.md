# Editar bloco no resumo — PR12

Base 8ff812c60fff005169979f4a847db4a93572477d. Usuário confirmou ausência em Estoque1/2 e Carga, não apenas Orçamento.

## Resultado

- Botão Editar bloco aparece nos blocos de peças m³ e m² de orçamento, estoque1/2 e carga. Os botões agora quebram linha em320/390px, sem desaparecer ao lado de títulos extensos.
- O editor seleciona os lançamentos do destino escolhido. Em Carga, prefere as linhas da montagem atual quando o resumo contém estoque ou outras cargas da mesma medida. A trava de edição de carga fechada/baixada continua ativa com explicação para retomar uma montagem; não se permite reescrever venda encerrada.
- m³ permite corrigir espessura e comprimento; m² permite comprimento, sem inventar espessura. Larguras, peças e marcadores de pacote de cada linha são preservados; volume/área e preço cadastrado são recalculados.
- Estoque1/2 valida o saldo físico contra a linha do resumo. Se já houve saída/ajuste ou a entrada tem vínculo de compra/estoque inicial, a edição é recusada com orientação, para não recompor madeira consumida nem dissociar custo da entrada.
- Uma correção manual de estoque grava, em um único commit do journal existente: estoque escolhido, resumo, dois movimentos por linha (saída da medida antiga/entrada da nova) e fila offline. Os outros estoques e o histórico original permanecem; os novos movimentos identificam a correção e o lançamento de origem. Saldos são separados por madeira/unidade. As verificações de plano/permissões e os bloqueios de recuperação/concorrência são mantidos.
- Medidas corrigidas constituem outra chave física para o custo médio; o sistema não usa preço de venda como custo de compra nem altera contas financeiras automaticamente. Por isso entradas vinculadas a compras/estoque inicial exigem correção na origem.

## Verificações

Build completo e39scripts válidos. Sete arquivos Node passaram; a suíte nova cobre os quatro destinos e as duas unidades, commit conjunto, preservação de peças/pacotes/outro estoque, consumo parcial, compra vinculada, carga atual entre linhas mistas, falha de disco/permissão/troca de empresa, separação m²/m³, IDs duplicados, linhas antigas sem destino e submissão repetida.

Chromium: botões e diálogos reais em320/390px, m³/m² nos quatro destinos; ambos botões visíveis, sem overflow; diálogo m² não pede espessura; Cancelar remove o diálogo. Regressão de digitação nativa e80lançamentos rápidos aprovadas; resumo real com800linhas manteve totais e ficou em cerca de27ms mediana no ambiente local. Sem garantia de latência no Android real.

Nenhum dado da empresa ou Firebase foi acessado/alterado. Somente prévia PR12, sem merge na main. Código altera editor acionado por botão e CSS de ações; não acrescenta processamento ao evento de cada tecla.
