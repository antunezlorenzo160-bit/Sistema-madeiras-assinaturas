# PR 12 — dados cadastrados na montagem de HTML

Branch: `chatgpt/seguranca-assinatura-regras`. Sem publicação ou atualização da PR 12.

## Achados corrigidos

1. O histórico de entregas interpolava o nome do cliente em HTML no fallback e no tratamento de erro. Agora cria um elemento `strong` e atribui `textContent`.
2. A seleção local antiga de usuários interpolava identificador, nome e função em `option`. Agora cria as opções com DOM, atribui `value` e `textContent` e mantém a restauração da seleção existente.
3. O status do usuário entrava diretamente no atributo `class`. Agora o renderer usa somente `ativo` ou `bloqueado`; os outros campos da tabela continuam escapados.
4. Seis ações de PDF do estoque/histórico usavam nomes cadastrados dentro de strings JavaScript em `onclick`. Escape de HTML não protege esse contexto, pois o navegador decodifica as entidades antes de interpretar o JavaScript. Agora o título fica em `data-html-safe-pdf` e um handler estático lê `dataset.htmlSafePdf`. Não há interpolação do título em código.

A transformação fica em `scripts/html-text-safety-build.mjs`, com helpers DOM em `ui/html-text-safety.js`. O build exige os trechos esperados e falha se mudarem; não faz substituição silenciosa em outra área. Aplica às compilações de prévia e produção.

## Testes

25 testes aprovados, sem skips, usando JSDOM para o DOM e banco simulado nos testes existentes. Comando:

    SM_SELECT_JSDOM=/workspace/.test-deps/crm-history/node_modules/jsdom/lib/api.js node --test --test-isolation=none tests/html-text-safety.test.mjs tests/delivery-receipt-ui.test.mjs tests/crm-history-document.test.mjs tests/crm-build.test.mjs

Os testes novos verificam texto literal, número de opções, preservação do identificador/seleção, classes limitadas, ausência de atributos/eventos injetados e acionamento dos seis botões de PDF com apóstrofos e marcação no nome. Exercitam também o renderer real da tabela de usuários extraído do HTML gerado.

Compilação de prévia: 41 scripts com sintaxe válida. Compilação de produção verificada separadamente, sem publicar. Não houve teste visual num aparelho físico nesta etapa.

## Limites da auditoria

Este lote fecha os achados acima, não certifica todos os usos de `innerHTML` como seguros. A inspeção identificou ainda handlers inline com IDs e geradores de documentos que exigem revisão por contexto/origem. Não se deve substituir todos os usos de HTML por texto, pois tabelas, documentos e ícones usam marcação legítima.

Ainda falta revisar integralmente os demais geradores de HTML, URLs e atributos de eventos, incluindo os caminhos de documentos públicos no servidor. Não adicionamos uma CSP geral nesta etapa: ela precisa considerar a interface em iframe, handlers legados, impressão e Firebase para evitar bloquear a operação.

Nenhum dado real foi enviado aos testes e nenhuma gravação foi feita no Firebase. Arquivos gerados localmente foram retirados do diff antes do commit; as correções entram pelo build versionado.
