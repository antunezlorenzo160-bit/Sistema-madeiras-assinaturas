# Lançamentos rápidos — PR12

Revisão feita sobre `449a63aa7c33b2dd3c3db0c3f999b211ef20bd55`, somente na branch `preview/pendencias-2026-11`.

## Mudança

Cada peça de orçamento provocava dois `save()` completos de oito coleções. Entradas de Estoque 1/2 também faziam essas duas gravações completas. Agora orçamento salva uma vez sua coleção; entrada salva uma vez resumo, movimentos e o estoque escolhido. Pré-carga mantém seu salvamento de resumo e carga. O `save()` completo continua sendo o padrão nos demais fluxos, incluindo transferência e Plaina. A atualização visual não repete a persistência dos destinos já salvos.

A pré-carga e o resumo da Calculadora recalculam preços apenas do grupo atual, incluindo todas as suas espécies para manter a passagem de varejo para atacado. Atualizações sem grupo continuam disponíveis para atualizar todos os documentos abertos; documentos fechados permanecem preservados. A pré-carga atualiza somente os controles imediatos; o painel completo de cargas aguardando conferência é atualizado pelo redesenho agrupado já existente, após liberar os campos.

Não foram adiados o salvamento dos dados nem a inclusão das operações na fila offline. Não houve alteração de autenticação, permissões, regras de preço, baixa de estoque, journal de recuperação ou confirmação de sincronização.

## Validação

- Build Netlify completo aprovado; 39 scripts extraídos com `node --check`.
- Nove arquivos de testes Node passaram: latência, renderização da Calculadora, tipos, preços, lotes de pacotes, armazenamento durável, sincronização em lotes, lastros/linear e baixa em lote.
- Chromium headless: 80 lançamentos reais de função (20 por destino: orçamento, estoque1, estoque2 e carga), dependências do servidor e dados simulados, 4 mil registros em cada estoque e no histórico. Fila com IDs únicos, volume exato, coleções persistidas, largura limpa/quantidade 1, sem apagar a próxima medida nos callbacks de foco. A promessa de sincronização nunca resolve durante esse teste; o lançamento conclui mesmo assim. Renderizações pesadas são dublês, portanto a medição não representa o tempo completo da interface.
- Medição de 20 lançamentos: orçamento reduziu chamadas locais de 320 para 20 e bytes serializados de 309,57 MB para 0,09 MB; entradas de estoque de 320 para 60 e de 309,94 MB para 60,56 MB. Medianas locais aproximadas: orçamento 33,0 → 0,1 ms; estoque1 31,3 → 12,85 ms; estoque2 30,85 → 8,6 ms. São medições de processamento com armazenamento simulado, não de Android/IndexedDB/servidor.
- A carga mantém as mesmas 40 gravações locais nos 20 lançamentos. O teste de digitação usa dublê de precificação; não demonstrou redução temporal da carga por si só. Medição separada das funções reais de preços com 10 mil linhas em 100 grupos abertos: 43,3 → 14,6 ms; operações geradas limitadas ao grupo ativo (100, em vez de 10 mil). Essa é uma medição sintética da precificação, não uma garantia de latência no aparelho.
- Testes legados `performance-browser.py` e `carregamento-montagem-browser.py` possuem extração antiga do TEMPLATE e não executam na base atual. Cópias temporárias adaptadas revelaram outras dependências ausentes nas fixtures. Não foram alterados nem usados como evidência de aprovação.

Nenhum acesso ao Firebase da empresa, nenhuma alteração em dados reais, nenhum merge na main. Conferir no Android: lançar várias medidas em sequência, verificar resumo, guardar/retomar a carga e confirmar que as pendências sincronizam normalmente.
