# PR 12 — carregamentos e conjuntos de peças em ações HTML

Base: 45cc25c. Branch: `chatgpt/seguranca-assinatura-regras`. Sem atualização da PR 12 ou publicação.

## Mudanças

- Mais 40 atributos de ação tinham argumentos textuais interpolados em JavaScript: conjuntos de peças no resumo/estoque, secagem, serviços do orçamento, produção direcionada, carregamentos, romaneios e cópia comercial. Agora os argumentos ficam em atributos de dados escapados; o handler lê `dataset`.
- As variáveis `gj` e `gidjs` eram aliases escapados para strings JavaScript. Nos novos atributos usamos o `gid` original, evitando enviar barras de escape como parte do identificador.
- Campos numéricos de posição/índice e booleanos calculados preservam seu contrato. As funções de gravação, autorização, baixa e estoque não foram alteradas.
- Os quatro controles do formulário financeiro da carga deixam de receber um fragmento de JavaScript contendo o identificador. O handler é estático e lê grupo, índice e modalidade dos dados do formulário.
- A restauração da cópia comercial atualiza o alvo de exportação em `data-html-*` quando o índice da lista muda, além da compatibilidade com botões antigos. Assim a conversão não faz o PDF apontar para um documento anterior.

Implementação: `scripts/html-load-actions-build.mjs`, aplicada depois das transformações anteriores no `pending-preview-build.mjs`; ajuste de restauração em `ui/commercial-copy-stability.js`. O build verifica as 40 ações e uma lista explícita de expressões conhecidas, falhando se os trechos esperados mudarem.

## Verificação

74 testes aprovados, sem skips, na prévia local:

    SM_SELECT_JSDOM=/workspace/.test-deps/crm-history/node_modules/jsdom/lib/api.js node --test --test-isolation=none tests/html-load-actions.test.mjs tests/html-record-actions.test.mjs tests/html-text-safety.test.mjs tests/commercial-copy-stability.test.mjs tests/directed-load-listing.test.mjs tests/closed-production-display.test.mjs tests/production-check.test.mjs tests/split-employee-permissions.test.mjs tests/load-completion.test.mjs tests/delivery-receipt-ui.test.mjs tests/crm-history-document.test.mjs tests/crm-build.test.mjs tests/promissoria-reminder.test.mjs

Os testes DOM exercitam os 40 handlers efetivos com identificadores contendo aspas, barras e tentativas de criar marcação/código; verificam os argumentos e a ausência de elementos/atributos injetados. Exercitam a atualização financeira nas modalidades original e cópia, além da reindexação real do botão de PDF da cópia comercial.

O teste existente de produção direcionada foi atualizado para verificar o novo atributo de dados e o handler estático, preservando os mesmos índices de peça e todos os testes de volume fechado. Não foi retirada a verificação funcional.

Builds locais de prévia e produção: 41 scripts com sintaxe válida. Sem teste visual em aparelho físico e sem operações no Firebase real. Artefatos gerados são temporários e não entram no commit.

## Limites

O inventário de argumentos textuais com a forma `'${…}'` em handlers não encontra mais ocorrências no HTML gerado; isso não constitui auditoria completa de XSS. Restam geradores de documentos, URLs e outras montagens de HTML que precisam de avaliação própria. Não houve alteração na resolução de conflitos offline.
