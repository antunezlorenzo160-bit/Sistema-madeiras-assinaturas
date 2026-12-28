# Telas — bloco 5: Pedidos

Somente branch de trabalho `chatgpt/auditoria-a3`. Sem merge, deploy ou ativação.
Base: `ac9a3d99e160537df63f396e47b3e1e5c004904a`.
Implementação: `f06d7cc4aa21fb2cc8b47f63b9a633fab3ad386e`.
Código e testes verdes: `0a20642263d7f75b26a40c567e1c593d8ac4f91d`.

## Problemas e correção

A confirmação de orçamento em pedido chamava a janela interna de data,
depois `prompt()` para a posição e `confirm()` para aceitar a compra.
O bloco substitui essa sequência por um único diálogo dentro do sistema,
com cliente, data prevista, posição e confirmação explícita. Trocas recebem
o título “Confirmar troca”. Valores de cliente entram por `textContent`.

As validações de larguras e comprimentos continuam antes da confirmação.
A data continua obrigatória para confirmar uma compra; guardar um orçamento
continua aceitando entrega em branco. A fila continua separada por data,
com posição limitada à quantidade de confirmados naquela data mais um.
A posição 1 mantém a prioridade alta. A quantidade é recalculada no envio.

Cancelar ou pressionar Escape fecha o diálogo sem gravar, consumir exceções
ou usar crédito. O foco volta ao controle anterior. O formulário valida data
e posição antes de concluir. Uma trava por pedido evita duas confirmações
simultâneas; ela é liberada mesmo quando a gravação falha. Um pedido já
confirmado/entregue não é confirmado novamente por esse fluxo.

A alteração preserva o trecho responsável por gravar o pedido, confirmar
crédito/troca, consumir exceções e ajustar a ordem. Nenhuma dessas operações
foi movida para antes da aceitação.

A lista anteriormente desenhava a mensagem de vazia antes da primeira
aplicação dos dados do servidor. Agora:
- sem registros locais e aguardando sincronismo: “Carregando pedidos…”;
- com registros locais: continuam visíveis com “Atualizando pedidos…”;
- sem conexão: explica que são dados deste aparelho;
- falha de sincronismo: informa a falha e a preservação dos dados locais;
- primeira resposta aplicada, mesmo vazia e sem mudanças: libera a mensagem
  normal de lista vazia.

Receber apenas o snapshot de pedidos não encerra o carregamento: o estado
muda depois da aplicação dos dados pela rotina existente de sincronismo.
Não foram adicionados observadores, consultas, polling ou tentativas.
A entrada na aba Pedidos também solicita o desenho da lista.

## Validação automatizada

[Actions 52389475958](https://github.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/actions/runs/52389475958),
commit `0a20642263d7f75b26a40c567e1c593d8ac4f91d`:
- deploy-preview: **249/249**, zero falhas e zero pulados;
- production: **137/137**, zero falhas e zero pulados;
- build completo executado uma vez por contexto, sem deploy.

São 10 testes novos dedicados ao bloco, executando funções compiladas e
eventos DOM em jsdom: cliente literal e ausência de prompt/confirm nativos;
cancelamento/Escape; dados inválidos; fila por data; mudança de data e
chegada concorrente; clique repetido e nova tentativa após falha; pedido
confirmado em outro fluxo; estados de lista; primeira aplicação vazia e
reinício/erro dos observadores; confirmação de crédito/troca após aceite.

A matriz inclui também os testes existentes de entrega opcional ao guardar
orçamento. Na prévia, acrescenta os testes existentes de interface de crédito
e trocas. As regressões anteriores de Movimentações, Estoque, Orçamento e
Gráficos continuam incluídas.

A primeira rodada não foi um teste vermelho anterior à correção do produto:
apontou o fingerprint antigo do artefato e dependências ausentes no contexto
simulado do novo teste de sincronismo. O teste foi completado com fila offline,
conjunto de confirmações e espera da função assíncrona. A segunda rodada é a
evidência verde acima. Avisos jsdom de testes existentes não equivalem a
validação visual de navegador.

### Artefatos da execução

- [movement-history-evidence-production](https://github.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/actions/runs/52389475958/artifacts/18089243225) — `sha256:e39983b0979632e23ccf329c921ddddb0c1aa14c951472388607ef0c714fab46`.
- [movement-history-evidence-deploy-preview](https://github.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/actions/runs/52389475958/artifacts/18087394335) — `sha256:d27496399f156ba99b49df7fd52d34e42b3185af37768c5901a3b173ca3ae646`.

Artefatos sujeitos à retenção de 14 dias do workflow.

## Revisão A6

O diálogo e os avisos novos usam criação de elementos e `textContent`.
Nenhum novo sink HTML e nenhum fingerprint de sink alterado:
- preview: 159 sinks, 154 innerHTML;
- production: 153 sinks, 148 innerHTML.

A revisão considera também os produtores: o nome vem do resolvedor existente
de cliente; data passa pelo normalizador existente; posição é número inteiro
validado; os estados de sincronismo têm textos fixos. O renderer anterior
continua responsável pelas linhas e seus escapes já revisados.

Fingerprints completos do HTML compilado atualizados em
`docs/reviews/pr12-a6-artifacts.json`, preservando os anteriores:
- preview: `1c559af42ccd08c05a2bd4bbac9437e214d8828e7fbc5d0fa5012627aa2a7d71`;
- production: `6b49152ae00e5042f30de1dc8e11fd06b8baf3299292a5a49a4c0e34ac75b4fb`.

## Limites e verificação manual pendente

Não houve teste operacional em navegador conectado ao Firebase real.
Os testes de gravação usam fronteiras simuladas; não provam uma venda real,
uma confirmação financeira real nem a aparência no celular.

A prévia publicada continua nos blocos 1–3, commit `3dd7bc2`; não contém
blocos 4–5. O problema de login em navegador novo permanece separado e
sem causa confirmada. Nenhuma mudança da prévia foi feita neste bloco.

Quando houver prévia preparada e login funcionando, conferir:
1. Pedidos em navegador novo: carregamento antes da resposta e lista após ela.
2. Com dados locais e rede lenta/ausente: registros preservados e aviso correto.
3. Um orçamento fictício: cancelar sem virar pedido; reabrir e confirmar.
4. Duas datas e posições distintas: ordem e prioridade após sincronizar/recarregar.
5. No celular: diálogo, teclado, foco e Escape/Cancelar quando disponível.
6. Crédito/troca fictícios somente no ambiente de teste, sem pagamentos reais.

Registros “Teste Muse” existentes devem ser preservados. Pendência 7
(mensagem de mudança da espessura) e demais telas ficam fora deste bloco.

Regras, quotas e endpoints intactos. Main permanece
`2fe6d17045b0c21d70d37b5a5c8a9aa78944f435`; branch da PR 12 permanece
`15c59b31254a5cbca4dc33febd8ca25612426a53`, conferidas após os commits.
Todos os commits deste bloco incluem `[skip netlify]`.

Este relatório não é aprovação para produção.
