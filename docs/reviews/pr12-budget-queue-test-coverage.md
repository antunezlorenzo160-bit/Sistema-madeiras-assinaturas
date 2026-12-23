# Recuperação da cobertura de sincronização dos orçamentos

## Causa da falha

`tests/budget-queue.test.mjs` recortava o sender pelo texto antigo
`async function sincronizarOfflineOps(){`. A função atual recebe
`{automatic=false}`. O limite final do recorte ficava inválido, a função não
era carregada no contexto VM e seis cenários falhavam com `ReferenceError`.
Isso não demonstrava falha da sincronização: os cenários não chegavam a rodar.

## Alteração

Somente o teste foi atualizado. O recorte usa os limites identificados do
módulo e exige sua presença antes de executar. Compara o sender extraído com
o arquivo fonte, aceitando somente o comentário conhecido acrescentado pelo
build de latência. O helper transacional também é conferido contra o build,
incluindo as guardas de funcionário e plano; a VM executa essa versão protegida.
As funções reais de agrupamento e acknowledgement são importadas, sem cópia
alternativa do algoritmo.

As asserções anteriores foram mantidas: exclusão remota não é revertida,
transação repete a leitura numa alteração concorrente, edição local mais nova
não perde sua pendência, reabertura explícita continua possível e falhas de
envio preservam a fila. Foi acrescentado cenário que nega a escrita na guarda
antes de qualquer leitura transacional, mantendo a pendência.

Nenhum código operacional, permissão, regra de estoque, cálculo, serviço ou
cópia comercial foi alterado nesta etapa.

## Validação

Build de prévia: 41 scripts com sintaxe válida. Passaram 35 testes direcionados
de fila de orçamento, sender comum, nova fila de estoque e endpoint. O build
de produção também validou 41 scripts e os mesmos 35 testes passaram. Não houve
escrita na empresa real: cenários em memória e contextos VM.

Um dos 13 arquivos de teste reprovados na revisão anterior está corrigido.
Os outros 12 continuam pendentes de investigação. Não declarar aprovação da
suíte inteira com base nesta execução direcionada.

Logs locais: `/workspace/outputs/budget-queue-review-tests.log` e
`/workspace/outputs/budget-queue-review-build.log`.

Branch `chatgpt/seguranca-assinatura-regras`; PR 12 separada. Sem push, merge,
publicação Netlify ou atualização do Firebase.
