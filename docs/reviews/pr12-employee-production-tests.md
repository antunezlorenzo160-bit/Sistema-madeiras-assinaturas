# Revisão dos testes de funcionários e montagem de carga

Branch `chatgpt/seguranca-assinatura-regras`. A demonstração permanece separada
em `chatgpt/acesso-demonstracao`; não foi misturada nesta correção.

## Causas confirmadas

Dois arquivos de teste tinham três cenários reprovados:

- `tests/employees.test.mjs` e `tests/employee-load-access.test.mjs` exigiam que
  repetir `applyEmployeeAccess` sobre o HTML finalizado preservasse exatamente
  todo o arquivo. Essa etapa atualiza os auxiliares de funcionários antes dos
  decoradores da prévia, que depois acrescentam, por exemplo, Consulta do cliente.
  Repetir somente essa etapa sobre o resultado final não é repetir o pipeline.
  O fonte HTML rastreado não contém `PENDING_PREVIEW_V710`; a construção normal
  parte desse fonte e aplica os decoradores na ordem definida.
- O cenário de salvar/guardar/continuar uma carga executava funções reais da
  tela, mas sua VM não carregava mais todos os auxiliares necessários:
  `closedOrderLoadMetaV930`, `priceLoadServices` e o agendador de envio.

Investigando a repetição da etapa, apareceu também um defeito pequeno no builder
`production-calculator-build.mjs`: reaplicá-lo acrescentava novamente os campos
`cmdpPedido` e `comprimentoCobradoPedido`. As expressões repetidas eram iguais,
mas o objeto gerado acumulava propriedades duplicadas.

## Correção

O builder agora só acrescenta os campos de comprimento quando a atribuição ainda
não está presente. Não altera sua expressão, os valores, preços ou cálculos.
Um teste exige que reaplicar a preparação da calculadora preserve o HTML e que
essa atribuição apareça uma única vez, inclusive após os decoradores da prévia.

Os testes de funcionários verificam repetibilidade da própria etapa de acesso,
mantendo as verificações de guardas e marcadores no artefato final. Não foram
removidas as asserções de escopo por empresa, rascunho, autoria, impedimento de
fechamento/baixa/exclusão e proteção dos campos administrativos.

A VM do fluxo de carga carrega o auxiliar real de pedido de volume fechado, o
cálculo real dos serviços e o armazenamento local simulado que esse auxiliar
consulta. A fronteira de agendamento de rede é simulada e deve ser chamada uma
vez ao lançar a peça. Enfileirar continua verificando a política real de escrita
de funcionário; salvar, guardar e continuar preservam o autor autenticado.

Nenhuma permissão de funcionário ou regra do Firestore foi alterada. Nenhuma
gravação em empresa real foi realizada. Esta etapa não testa dois funcionários
físicos simultâneos nem migra as demais modalidades de baixa offline.

Na validação comercial, o teste de exibição de volume fechado também buscava
incondicionalmente o auxiliar de aplainados, exclusivo da prévia. A VM agora
carrega esse auxiliar somente quando a função existe no artefato. As asserções
de exibir 5 m³, largura mista e 12 peças comuns permanecem iguais nos dois
contextos. Isso não habilita aplainados na versão comercial.

## Validação

Os três arquivos inicialmente focados passaram em 25 testes. A rodada ampliada
cobre também navegação e entrada do funcionário, produção compartilhada,
conferência, aplainados, medidas, permissões separadas, pedido de volume fechado,
exibição de produção e agrupamento do envio durante digitação.

Passaram 77 testes na prévia e 54 testes direcionados no build de produção,
sem skips. Os dois builds validaram a sintaxe de 41 scripts. A rodada comercial
não inclui os cenários específicos de aplainados/medidas da prévia; não declarar
que toda a suíte de prévia foi aprovada em produção.

Logs locais: `/workspace/outputs/employee-review-tests.log` e
`/workspace/outputs/employee-review-build.log`.

Dois dos nove arquivos anteriormente pendentes foram corrigidos. Os outros sete
continuam para investigação. Não há aprovação da suíte inteira, push, merge,
alteração da PR 12 ou publicação.
