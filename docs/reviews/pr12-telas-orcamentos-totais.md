# PR 12 — Telas, bloco 3: totais físicos do Orçamento

## Escopo

Branch `chatgpt/auditoria-a3`, base `7dd5c4be009785fd9a265ceba338231460b45962`.
Código/testes verificados em `976f0395a4e7268fb8fbf7318de8f0d18b822678`.
Sem merge, publicação, ativação, acesso ao Firebase ou alteração de dados.
Regras, quotas, endpoints, preços e funções de cobrança não foram modificados.

## Falha reproduzida

`compactBudgetSheetV718` identificava a modalidade pelo texto do subtotal:
- “Subtotal m²” indicava m2;
- “Subtotal m/linear” indicava linear;
- depois o próprio ajuste visual mudava esses textos para “Área total do bloco” e “Metragem total do bloco”.

Se uma atualização parcial da tabela provocasse novo processamento dessas mesmas linhas, os novos textos não eram reconhecidos. O fallback escolhia m3 para todos. Sem item cúbico, o resultado era **0,0000 m³** no lugar de **3,00 m²** e **30,00 m**. Com item cúbico, o seu subtotal era repetido indevidamente nas outras modalidades, inclusive granel.

Prova anterior à correção: execução https://github.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/actions/runs/52322499982 , commit `be7801897841a9500c7a20c9a4b89d7f5dd4a577`.
No job production: 103 testes, 101 aprovados, 2 falhas, 0 pulados. As duas falhas são as atualizações parciais, com os valores incorretos acima nos logs.
Nessa execução, a prévia ainda tinha dependência visual de crédito ausente na fixture; suas cinco falhas não são contadas como reprodução do produto.

O controle de primeira renderização já somava 3 m² / 30 metros corretamente nos cartões e nas linhas. A correção cobre a perda posterior da modalidade nos subtotais. Sem navegador/Firebase reais, não afirmar que esta foi toda a sequência do relato original ou que todos os possíveis zeros da tela tenham essa causa.

## Correção

Mudança de execução limitada a `ui/sheet-totals.js`: quatro linhas adicionadas, uma removida.
A modalidade reconhecida fica em `data-budget-kind-v1037` na própria linha. Nas próximas atualizações, usa esse valor validado contra m3/m2/linear/granel, sem depender do rótulo já alterado. O reconhecimento inicial também aceita “Área” e “Metragem”.

A soma continua usando os itens do orçamento separados por modalidade. Não altera medidas, preços, itens, serviços, desconto, acréscimo ou ações de clique. Não adiciona leitura, gravação, assinatura remota ou nova consulta.
Não migra nem relança registros. Os casos de m³, granel e moeda continuam separados das grandezas m² e metros.

## Verificação final

Execução: https://github.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/actions/runs/52322923212

| Contexto do build local | Testes | Aprovados | Falhas | Pulados |
| --- | ---: | ---: | ---: | ---: |
| deploy-preview | 200 | 200 | 0 | 0 |
| production | 104 | 104 | 0 | 0 |

“production” aqui é um build local do Actions, sem deploy.
Mantidas as provas dos blocos 1/2 e adicionada à mesma matriz a execução de `budget-physical-totals`, `sheet-item-totals` e `budget-extras`.

Seis provas novas:
1. Renderizador real: linhas, subtotais e cartões com 3 m² e 30 m; R$ 210,00 para os preços explícitos da fixture.
2. Atualização parcial depois dos rótulos formatados.
3. Mistura com 2 m³ e 4 m³ a granel sem substituir área/metragem pelo subtotal cúbico.
4. Agrupamento, remoção de itens e orçamento vazio, zerando apenas a grandeza que ficou sem itens.
5. Ajuste visual preserva dados, elemento da linha e ação de clique.
6. MutationObserver real instalado pelo código de `ui/sheet-totals.js`: inserção de outra linha na tabela dispara atualização e mantém 3 m² / 30 m.

As funções de cobrança, agrupamento e renderização são extraídas do HTML final. As dependências físicas e os serviços lineares também usam as funções reais. A fixture não tem Firebase; repricing automático é impedido pelo estado de acesso sem escrita. As apresentações de troca/crédito, fora deste bloco, são stubs. Esses testes não validam o fluxo de crédito ou repricing automático.

As duas primeiras execuções falharam por dependências ausentes na fixture (helpers de lastro/linear e apresentação de troca), antes da reprodução válida. Foram corrigidas sem mudar as asserções do produto. Após a correção funcional, a falha restante foi o fingerprint A6, resolvida após revisão de fonte; o teste de inventário continuou obrigatório.

## Revisão de segurança e artefatos

O valor de modalidade é validado por lista fixa e usado para seleção numérica. O rótulo e resultado continuam via textContent. Nenhum sink HTML novo/alterado e nenhum handler inline acrescentado.
- prévia: 159 sinks, 154 innerHTML;
- production: 153 sinks, 148 innerHTML.
Os hashes completos A6 foram atualizados após revisão da mudança de fonte; snapshots do bloco 2 foram preservados.

HTML prévia: `5ac5d0c9144e7db015de41e0bb0581d0d3a848eb4d07fd538ac2758961cc69c8`.
HTML production: `df5992a64d19c2e31dee14db189dfe46ec12f46217f79e141526a9436ea99a06`.

- movement-history-evidence-production: https://github.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/actions/runs/52322923212/artifacts/18062260628
  - SHA-256 do ZIP informado pelo GitHub: `919e53f1a35cd96826ed84e5a6e7b3db47a5187666ba6731087b0085df360d6b`.
- movement-history-evidence-deploy-preview: https://github.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/actions/runs/52322923212/artifacts/18059379870
  - SHA-256 do ZIP informado pelo GitHub: `8ded9d937a702f006116f36ff1b1bbf1209853ae4389dcd685e96df405251871`.

Os logs foram consultados diretamente pela API do GitHub. Os digests dos ZIPs são metadados do GitHub, não recálculo local de downloads.

## Limites e próximo passo

Conferência visual na prévia ainda pendente. Preservar os registros “Teste Muse”; conferir os itens existentes de 3 m²/30 m, os subtotais, os cartões e uma atualização da tela, sem apagar ou relançar para fazer a prova passar.
A reprodução controlada identifica uma falha concreta de apresentação, mas não localiza dados reais ou confirma todas as condições da ocorrência original.
Gráficos e seu filtro de espécie continuam fora deste bloco.

Main conferida em `2fe6d17045b0c21d70d37b5a5c8a9aa78944f435`; branch da PR 12 em `15c59b31254a5cbca4dc33febd8ca25612426a53`, intactas.
Todos os commits desta sequência usam `[skip netlify]`; nenhuma ferramenta de deploy foi chamada.
