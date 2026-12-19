# PR 12 — identificadores em ações HTML

Base deste lote: 57a8c47. Branch: `chatgpt/seguranca-assinatura-regras`.

## Correções

- 24 atributos de ação em catálogo, orçamento, pedido e produção colocavam `m.id` ou `o.id` diretamente em strings JavaScript. A transformação move os identificadores para atributos `data-html-safe-record-id`, escapados para HTML. O código de clique/alteração fica estático e lê `dataset`.
- A transformação preserva o nome das funções, argumentos fixos (inclusive urgência), valor digitado na ordem da fila e a atualização da produção após concluir uma Promise.
- O identificador HTML `orcGuardado_…` do cartão é escapado sem alterar o identificador armazenado.
- O botão de PDF do pedido lê o alvo e o título de atributos de dados. Nem o nome do cliente nem o identificador são interpolados em JavaScript.
- A tela de produção mantém sua função local `escProd`; as demais áreas usam `esc`. Não é acrescentada uma dependência de renderização à tela de produção.

Código: `scripts/html-record-actions-build.mjs`, aplicado ao fim da transformação da interface pelo `pending-preview-build.mjs`, em prévia e produção. O build falha se mudar a quantidade de ações ou os trechos conhecidos. Não há alteração de dados persistidos, funções de autorização ou chamadas ao servidor.

## Validação

56 testes passaram, sem skips, na compilação de prévia:

    SM_SELECT_JSDOM=/workspace/.test-deps/crm-history/node_modules/jsdom/lib/api.js node --test --test-isolation=none tests/html-record-actions.test.mjs tests/html-text-safety.test.mjs tests/delivery-receipt-ui.test.mjs tests/crm-history-document.test.mjs tests/crm-build.test.mjs tests/closed-production-display.test.mjs tests/production-check.test.mjs tests/split-employee-permissions.test.mjs tests/load-completion.test.mjs tests/promissoria-reminder.test.mjs

Os testes novos acionam cada handler real extraído do HTML gerado com quatro identificadores contendo aspas, símbolos e tentativas de inserir marcação/código. Conferem a função chamada e os argumentos, ausência de atributos/elementos extras, valor da fila, urgência e atualização assíncrona da produção. O PDF recebe o identificador original do cartão e o nome literal do cliente.

Builds locais de prévia e produção: 41 scripts com sintaxe válida cada. Os testes DOM desta etapa foram executados em JSDOM, não num aparelho físico. Nenhum teste usou registros reais do Firebase.

## Escopo restante

Esta é a continuação da auditoria, não uma certificação de todos os geradores de HTML. Ainda há outros identificadores de agrupamentos/carregamentos e conjuntos de peças em handlers inline, além de geradores de documentos públicos e URLs a revisar. O lote não muda a política de concorrência offline.

Nada foi publicado, enviado à branch da PR 12 ou mesclado. Os artefatos do build são temporários e não entram no commit.
