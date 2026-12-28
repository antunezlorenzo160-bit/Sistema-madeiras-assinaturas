# PR 12 — Telas, bloco 4: espécies nos Gráficos

## Escopo e estado

Branch `chatgpt/auditoria-a3`, base `59921fd34bebe4cb952d81306efc366279745ed4`.
Código e testes verificados em `e1aea36cb1e487a15cf6ce0c2a93c71491c44e51`.
Sem merge, publicação, alteração de regras/quotas/endpoints ou acesso ao Firebase real.
A prévia de teste dos blocos 1–3 não foi atualizada por esta tarefa. O procedimento de preparação continua fixado na fonte anterior; este bloco exige nova preparação autorizada após revisão.

## Causa identificada no código

O seletor de espécie era formado somente pelos lançamentos físicos do estoque selecionado e pelas suas movimentações. Uma espécie existente apenas no catálogo não entrava nessa união, portanto não aparecia no filtro ou no gráfico. O saldo inicial no campo estoque do cadastro não é, por si só, uma entrada física com estoque/dimensões identificados.

A causa foi reproduzida com “Teste Muse” e saldo cadastral de 10 m³, sem lançamento físico. Não houve leitura dos registros reais que originaram o relato; esta é prova controlada da condição encontrada no código.

## Comportamento após a correção

- O seletor reúne catálogo da modalidade ativa, lançamentos físicos do estoque selecionado e nomes históricos. Mantém a seleção quando ela ainda existe.
- Espécie apenas cadastrada fica visível no gráfico e na tabela, identificada como “Sem lançamento físico neste estoque”.
- O saldo cadastral aparece como referência geral, sem atribuí-lo ao Estoque 1/2 ou somá-lo novamente ao físico. Quantidade desconhecida aparece como não informada; referência parcialmente conhecida fica qualificada.
- Total físico e barras de estoque continuam derivados dos saldos disponíveis. A linha de catálogo sem físico tem valores físicos zero para apresentação; não cria registro nem movimento.
- 12 m³ físicos e 10 m³ no cadastro permanecem 12 m³ físicos; não viram 22.
- Nomes só históricos continuam selecionáveis sem recriar estoque atual.
- Preservados filtros de modalidade, estoque, datas das movimentações, separação seca/verde e saldos negativos.
- Atualização offline usa as listas já carregadas; não cria consulta, observador ou polling.
- A regra preexistente de abertura por Unidade foi preservada: no Estoque 1, a abertura legada ainda não postada já era exibida pela rotina anterior. O marcador unitOpeningPostedV912 continua evitando contá-la junto com a abertura física postada. As novas referências cadastrais não acrescentam outra quantidade a esse total.

## Implementação

`public/stock-charts.mjs` ganhou dois ajudantes puros:
- stockChartCatalogV1038 normaliza os nomes e referências cadastrais por modalidade, com números finitos;
- stockChartWithCatalogV1038 combina a apresentação das linhas sem modificar entradas, movimentações ou totais físicos calculados.

`ui/stock-charts.js/html/css` usa esses dados no filtro, gráfico e tabela. Os textos explicam a diferença entre cadastro geral e físico.
Os nomes novos não são migrados para registros anteriores; uma eventual mudança de nome no catálogo não reescreve snapshots históricos.

## Evidência anterior à correção

Execução: https://github.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/actions/runs/52380253336
Commit: `88707cc6c802e44b82fd4203c25c348748b2c0e8`.

| Contexto local | Testes | Aprovados | Falhas | Pulados |
| --- | ---: | ---: | ---: | ---: |
| deploy-preview | 215 | 209 | 6 | 0 |
| production | 119 | 113 | 6 | 0 |

As seis falhas eram ausência de espécie/referência cadastral, isolamento visual dessa referência, manutenção da seleção com dados apenas cadastrais e apresentação literal do nome cadastral. Não houve falha de fixture nesta reprodução.
As três provas de controle de nomes históricos, permissão e entrada física inicial já passavam.

## Verificação final

Execução: https://github.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/actions/runs/52380855866

| Contexto local | Testes | Aprovados | Falhas | Pulados |
| --- | ---: | ---: | ---: | ---: |
| deploy-preview | 219 | 219 | 0 | 0 |
| production | 123 | 123 | 0 | 0 |

“production” significa build local do Actions, sem publicação.

Mantidas as regressões dos blocos 1–3. Passaram também as seis provas anteriores de agregação de gráficos, agora incluídas explicitamente nessa matriz.
Treze novas provas: dez de interface compilada e três dos ajudantes puros. Cobrem:
- cadastro de 10 m³ aparecendo com físico zero;
- físico 12 sem duplicação com cadastro 10;
- cadastro sem quantidade informada;
- filtro por modalidade e Estoque 1/2;
- seleção preservada, nova espécie e uso offline sem nova assinatura;
- nome apenas histórico sem estoque fabricado;
- nome com tag maliciosa como texto literal no seletor, gráfico e tabela;
- funcionário sem permissão impedido de abrir o gráfico;
- confirmação real do código de estoque inicial, com banco transacional simulado, chegando ao saldo e histórico de 10 m³ em cada estoque, sem duplicar na repetição;
- abertura por Unidade com marcador de postagem;
- invariância das entradas e totais nas cinco modalidades;
- referência desconhecida/parcial/negativa;
- alinhamento de nomes por produto/qualidade e seleção.

O teste de interface extrai as funções do HTML final usando Acorn e as executa em JSDOM com os módulos puros reais. O carregador de histórico é contado, sem Firebase. A confirmação inicial usa confirmInitialStockV811 e a fixture transacional existente. O render não chama persistência nem altera os registros.

## Revisão A6

Dois sinks existentes mudaram, nenhum novo foi acrescentado:
- gráfico de estoque: `e5cad23d59a85d1bdb7e0335fb86c4ccefc1e16b2e36b2282e33ce3c2d2d7468`;
- tabela de estoque: `950e7169e2c8eff9f71d82a1d8df803b27fadd118d137dd3ed3e7861f4076f08`.

Revisão de fonte: nomes, title/aria-label e rótulos de referência passam por esc; os valores cadastrais novos são números finitos formatados ou texto fixo. As larguras CSS continuam sendo razões entre saldos físicos. A legenda de ausência é fixa. Nenhum handler inline novo ou valor livre interpolado em código.
O seletor já escapava nomes/atributos; foi revista também a nova origem dos nomes do catálogo.
As duas expressões e seus produtores foram registrados no inventário manual, preservando as revisões anteriores. O teste obrigatório A6 permaneceu ativo e inicialmente bloqueou o HTML alterado até a revisão.

- Prévia: 159 sinks, 154 innerHTML; HTML SHA-256 `03598d56d6e52f8523501d0b429666acf73760c1de0d2c353a91609715ddc9cd`.
- Production-build: 153 sinks, 148 innerHTML; HTML SHA-256 `c822f034ee568e5af1550f2c5f8aef01eb34735e8c0a3dac8dc3d22550a46b01`.

## Artefatos

- movement-history-evidence-production: https://github.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/actions/runs/52380855866/artifacts/18086365881
  - SHA-256 do ZIP informado pelo GitHub: `b7337c54214f50495490731dff6a0b349eed992a42b6368af79a36f4ca9b1780`.
- movement-history-evidence-deploy-preview: https://github.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/actions/runs/52380855866/artifacts/18085039194
  - SHA-256 do ZIP informado pelo GitHub: `c3b1bdc2627f79d01f4d38abfc8aa9935e94eddcd51421bf48d6a229c1330730`.

Logs lidos pelo Codex diretamente pela API do GitHub. Os digests dos ZIPs vieram dos metadados do GitHub, sem recálculo de downloads locais.

## Limites e conferência visual pendente

JSDOM e banco simulado não substituem navegador real, sincronização Firebase real e o teste no celular.
Confirmar visualmente uma espécie apenas cadastrada, depois uma entrada física real de teste, a seleção e a troca de estoque/modalidade. Conferir o saldo físico e a referência cadastral separados. Preservar registros anteriores; o Muse tem autorização própria para criar operações fictícias no ambiente de teste.
Um saldo cadastral geral pode não representar a disponibilidade física atual. O bloco torna essa diferença visível, sem resolver divergências de dados automaticamente.
O conjunto dos dados offline pode estar incompleto; a indicação existente de dados disponíveis/sincronização permanece.

Main conferida em `2fe6d17045b0c21d70d37b5a5c8a9aa78944f435`; branch da PR 12 em `15c59b31254a5cbca4dc33febd8ca25612426a53`, intactas.
Os commits desta sequência usam `[skip netlify]`. Nenhum deploy ou alteração de dados de teste foi executado neste bloco.
