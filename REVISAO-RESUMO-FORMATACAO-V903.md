# Desenho do resumo da Calculadora — PR12

Base: a762d9391f85d30800c1135f01667be584144ddf (V902).

O usuário relatou lentidão desde a implementação da promissória. A inspeção dos pontos de montagem da promissória/compartilhamento não encontrou execução desses documentos a cada peça: os diálogos e consultas são acionados pelos seus botões e interações locais. Isso não estabelece a causa de toda a lentidão; os testes anteriores cobriam principalmente o salvamento e simulavam o renderizador pesado.

## Gargalo medido

Os cinco auxiliares globais `moeda`, `num4`, `num2`, `numCm` e `numM1` chamavam `toLocaleString` com opções a cada célula renderizada. Um resumo extenso repete milhares dessas formatações. A mudança cria cinco `Intl.NumberFormat` reutilizáveis na inicialização e mantém exatamente a conversão `Number(n||0)`, locale pt-BR, casas decimais, agrupamento e arredondamento anteriores. Não há cache de valores do documento; valores novos continuam sendo formatados imediatamente.

A transformação é aplicada no build. Não altera fórmulas, registros, assinatura, PDF da promissória, permissões ou persistência/sincronização. Datas continuam usando os auxiliares anteriores.

## Verificações

- Build completo aprovado, 39 scripts com sintaxe válida.
- Sete arquivos Node: números/formatadores, sincronismo agrupado, latência de lançamento, renderização agendada, preços, lastros/linear e tipos da madeira. Os novos testes comparam resultados com `toLocaleString` para centenas de números, negativos, limiares de arredondamento, entradas textuais, NaN e infinito; validam cinco instâncias reutilizadas e idempotência do build.
- Chromium headless, viewport390x844, agrupamento e renderizador reais, 800 linhas m³ em três espécies: mediana de seis redesenhos **112,4 ms antes / 28,0 ms depois**. O HTML completo do resumo antes/depois foi idêntico, incluindo botões dos blocos, totais por espécie/espessura, quantidade800 e volume59,9400m³. Sem alteração do array de origem; nova renderização inalterada conserva o mesmo nó da tabela.
- Fixture isola a precificação e a validação de regras e não monta autenticação/Firebase nem todos os observadores do app. Portanto, a medida cobre o renderizador, não tempo total do aparelho. Não testado em Android real.
- Chromium: 80 lançamentos de teste continuam sem IDs duplicados, totais incorretos ou perda da medida digitada após callbacks de foco.

Somente PR12/prévia, sem produção/main e sem acesso aos dados da empresa. Próxima conferência no celular: lançar várias medidas, observar se o campo limpa e permanece pronto enquanto o resumo atualiza; identificar o destino e o estágio da demora caso persista.

A fixture antiga de `linear-total.test.mjs` foi atualizada com o dublê do agendador V902, que substituiu a chamada direta ao sender. Sem ele, a fixture extraía o lançamento real mas não fornecia essa nova dependência; três casos falhavam por ReferenceError. Não foram relaxadas as assertivas de quantidades/volume/valor; o relógio e a rede do agendamento têm testes próprios.

O usuário confirmou que demora tanto para limpar quanto para receber os próximos dígitos; a melhora do resumo é relevante para o bloqueio durante a digitação seguinte, mas o aparelho ainda precisa ser conferido após a atualização.
