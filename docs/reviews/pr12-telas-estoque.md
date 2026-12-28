# PR 12 — Telas, bloco 2: Estoque

## Escopo e estado

Implementação na branch `chatgpt/auditoria-a3`, partindo de `b3ce6b3fb8074c9a4d28a0807f6b420aa0cb0bd4`.
Código e testes verificados em `eafdd3d6beece184030f036a354a226b156cc423`.
Sem merge, deploy, ativação ou acesso ao Firebase. Nenhuma regra, quota, endpoint ou registro de cliente alterado.

## Diagnóstico no código

O formulário do cadastro grava a quantidade inicial em `madeira.estoque`.
A planilha visível e o resumo superior usam `estoque1Lancamentos` / `estoque2Lancamentos`.
Assim, um saldo de 10 m³ apenas no cadastro não entra na planilha física. Isso é uma diferença demonstrável entre fontes; não é prova de qual campo contém os 10 m³ do registro real do Lorenzo, que não foi lido nesta tarefa.

O saldo do cadastro não identifica estoque, dimensões ou vínculo com entradas já existentes. Somá-lo automaticamente às entradas poderia duplicar o estoque. A apresentação agora mostra separadamente:
- saldo físico de todas as medidas da espécie no estoque e modalidade selecionados;
- saldo geral do cadastro, explicitamente sem separação por estoque e sem soma ao físico.

Uma entrada inicial confirmada pelo servidor chega ao resumo físico com 10 m³, sem nova compra financeira, regravação ou migração de dados. Um saldo apenas cadastral fica visível, mas não se transforma em peças disponíveis.

## Busca e interface

A busca usa normalização de acentos, maiúsculas e espaços repetidos. Filtra as planilhas e as linhas do novo resumo, com contagem por espécie sem duplicar a espécie presente nos dois.
O filtro é reaplicado sincronamente ao concluir a renderização, inclusive nos retornos antecipados por modalidade. Há um listener delegado, instalado uma única vez, que atende também um campo de busca substituído no DOM.

A busca antiga já tinha um MutationObserver; portanto, ausência de observador não é uma causa confirmada. A falha exata relatada com os registros reais continua dependendo da conferência visual. O teste de busca com espaços repetidos verifica uma limitação concreta da normalização anterior.

O resumo físico soma todas as espessuras, sem confundir o total da espécie com a bitola ativa. Mantém separação de estoque 1/2, modalidade, madeira verde e aplainados. Nenhuma dimensão é inventada.

## Evidências automatizadas

Execução: https://github.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/actions/runs/52319949284

| Contexto do build local | Testes | Aprovados | Falhas | Pulados |
| --- | ---: | ---: | ---: | ---: |
| deploy-preview | 183 | 183 | 0 | 0 |
| production | 87 | 87 | 0 | 0 |

São builds locais no Actions; o nome `production` não significa publicação.
Mantidas as regressões do bloco 1, navegação, histórico sob demanda, fila offline, compras, estoque inicial, gráficos e inventário A6.
Adicionadas nove provas de busca/resumo, além de executar as três provas de beneficiados e, na prévia, a prova de aplainados.
A fixture antiga de beneficiados ganhou `getElementById` retornando null, pois a função real passou a consultar o painel ativo; as asserções existentes foram mantidas.

A prova de integração usa o código real `confirmInitialStockV811`, banco transacional simulado, registro físico resultante e as funções extraídas do HTML final. Confirma repetição idempotente e nenhuma escrita pela apresentação.
Há uma prova com o renderizador real de Estoque vazio: o saldo cadastral de 10 m³ permanece visível mesmo no retorno “Nenhum lançamento”.

Primeira execução, 52319292646: prévia 177 testes, 170 aprovados/7 falhas; production 82 testes, 75 aprovados/7 falhas. Seis falhas apontavam apresentação/busca ainda ausentes; uma era fixture com identificador inválido, corrigida para UUID. Não declarar as sete como sete regressões reais.
Execuções intermediárias também corrigiram uma asserção que dependia da ordem alfabética das espécies e exigiram a revisão dos hashes A6.

## Revisão A6

Nenhum sink HTML novo ou alterado:
- prévia: 159 sinks, 154 innerHTML;
- production: 153 sinks, 148 innerHTML.

Os textos novos de espécie e saldo usam `createElement`, `textContent`, `dataset` e `replaceChildren`, sem HTML dinâmico ou código inline. A prova com nome contendo uma tag maliciosa preserva o texto sem criar elemento executável.
O hook preserva o corpo e os sinks do renderizador anterior. O novo build roda antes da geração dos artefatos de release/cache.
O inventário A6 permaneceu obrigatório: após revisão dos produtores e da saída DOM, os hashes completos foram atualizados e os do bloco anterior preservados como snapshots nomeados.

Hashes do HTML:
- prévia: `8ad11a28a0ba36cacc12cd4dccad90724f700136d9dc69a496bfc056acce8b45`;
- production: `5aba229e592fdd8e901dc6ad1c0116534391d3c50bf0f2e9912a6e5e78e3d70b`.

## Artefatos

- movement-history-evidence-production: https://github.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/actions/runs/52319949284/artifacts/18061395211
  - SHA-256 do ZIP informado pelo GitHub: `bb3f8f387bab7f8e00e768f545a77a5d17bb764db87d2ab620b47abaa359a2c2`.
- movement-history-evidence-deploy-preview: https://github.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/actions/runs/52319949284/artifacts/18059982928
  - SHA-256 do ZIP informado pelo GitHub: `a07f9d44a97ed45d32c57f3f2b8ca28574d238c0df3e971d16e63bab5686d949`.

O conteúdo dos logs foi consultado pelo Codex via API do GitHub. Os hashes dos ZIPs são metadados retornados pelo GitHub; o Codex não baixou os ZIPs para recalcular o digest.

## Limites e conferência pendente

Não houve navegador nem consulta ao Firebase real. Preservar os registros “Teste Muse” e a entrada existente do Lorenzo; não apagar ou relançar para fazer o teste passar.
Na próxima prévia autorizada, verificar busca “Teste Muse”, troca de espécie/bitola/estoque e os dois saldos. Confirmar se os 10 m³ reais estão no cadastro, em entradas físicas ou em ambos.
O resumo não resolve automaticamente eventual divergência de dados; torna as duas fontes visíveis sem inventar vínculo entre elas.
Orçamentos e filtros dos Gráficos continuam em blocos posteriores.

Main conferida em `2fe6d17045b0c21d70d37b5a5c8a9aa78944f435`; branch da PR 12 em `15c59b31254a5cbca4dc33febd8ca25612426a53`, sem alteração nesta tarefa.
Todos os commits desta sequência usam `[skip netlify]`. Nenhuma chamada de deploy foi feita.
