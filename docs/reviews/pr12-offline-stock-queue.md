# Reconciliação de estoque — integração local da fila

Branch: `chatgpt/seguranca-assinatura-regras`. Continuação do núcleo de `f585f5b`.
Nenhum push, merge, deploy Netlify ou alteração do Firebase real foi realizado.

## Comportamento implementado

Conferir uma carga compatível grava uma intenção durável, com empresa, carga,
peças e identificação estável. Offline, a interface mostra a conferência física
pendente; não inventa um saldo remoto nem marca a baixa financeira concluída.
Os rascunhos anteriores da fila são enviados antes do comando.

O endpoint `Netlify/Funtions/company-offline-stock.mjs` autentica o usuário,
confere a versão das regras publicadas e chama o núcleo transacional. O núcleo
exige responsável canônico ativo, empresa correta, e-mail verificado e plano com
escrita. Lê o saldo atual e grava estoque, ajuste, saída, conclusão e recibo em
uma transação. Reenvios retornam o recibo existente sem repetir a operação.

Exemplo: 10 peças registradas, 12 fisicamente carregadas e conferidas → ajuste
automático de +2, saída de 12, saldo zero. O ajuste usa a referência de custo
médio existente; não cria compra, dívida ou pagamento. Sem custo conhecido,
não inventa preço. Movimentos e conclusão usam horário/sequência do servidor.

Há duas fases duráveis no aparelho: enviar a reconciliação e atualizar o cache.
Depois do recibo, a segunda fase faz somente leituras do servidor. Aguarda os
observadores do SDK aplicarem o estoque/carga e salva ambos localmente antes
de apagar a pendência. Falha de conexão ou atualização mantém essa fase para
retomada, sem nova chamada de baixa. Linhas de resumo editadas localmente são
preservadas; só a cópia exata e inalterada da carga confirmada é removida.

## Proteções e arquivos

- `ui/offline-stock-queue.js`: intenção, retomada, atualização do cache e aviso.
- `scripts/offline-stock-queue-build.mjs`: integração nos dois pontos de baixa
  e no render da carga; chamado pelo build existente.
- `ui/offline-sync-batches.js` e `public/offline-sync-batches.mjs`: comandos
  próprios fora de lotes SDK comuns, confirmação protegida pela revisão local.
- `Netlify/Funtions/lib/offline-stock-reconciliation.mjs`: transação e recibo.
- `firestore.rules` / `public/regras-acesso-planos.txt`: registros reconciliados
  não aceitam sobrescrita absoluta antiga. Registros de estoque zerados ficam
  protegidos no servidor e são omitidos na projeção visual. Cargas concluídas
  preservam seus campos físicos, permitindo alterações administrativas previstas.
- `config/employee-rules.json`: fingerprint das regras correspondentes.
- `firebase.json` / `firestore.indexes.json`: índice de registros por
  `madeiraId` e `quantidade`, necessário para consultar somente saldo positivo.
- Guardas de exclusão/diagnóstico reconhecem as duas fases da nova pendência.

## Validação executada

- Build local de prévia e de produção: 41 scripts com sintaxe válida em cada.
- 195 testes direcionados passaram, sem skips, incluindo fila, núcleo, endpoint,
  regras/fingerprint, baixa legada, custo médio, permissões e regressões de
  documentos, promissória, CRM e cópia comercial.
- 41 testes direcionados passaram sobre o build de produção.
- 8 testes passaram no Firestore Emulator, em `127.0.0.1:8180`, projeto fixo
  `demo-stock-audit`: regras reais, negação de escrita antiga/entre empresas,
  transação 10/12, repetição, duas transações concorrentes de 6 sobre saldo 10
  e fila com leituras/observadores reais do Web SDK salvando o cache zerado.
- Demonstração em memória: `node scripts/demo-offline-stock-reconciliation.mjs`.

Logs locais em `/workspace/outputs/offline-integration-final-tests.log`,
`offline-integration-production-tests.log` e
`offline-stock-rules-emulator-final.log`. Não foram utilizados dados reais da
empresa. Não houve teste manual desta etapa em dois celulares físicos nem
aprovação da suíte inteira do repositório. O emulador não prova disponibilidade
do índice em produção. Os testes do endpoint usam autenticação injetada; a
validação das regras e transações usa SDKs reais no emulador.

## Limites e publicação futura

Esta integração cobre cargas em conferência de até 20 linhas de peças m³ com
quantidade inteira, volume compatível e uma única origem Estoque 1 ou 2.
Lastros, volumes fechados, granel, m², metro linear, cargas maiores ou com
origens misturadas continuam no caminho legado. O problema global de
concorrência não está encerrado para essas modalidades.

Filas antigas não são apagadas ou convertidas sem evidência. Escritas legadas
conflitantes em estoque protegido são negadas e preservadas para revisão.
Isso também afeta transferências/ajustes manuais antigos sobre saldo restante
de um registro protegido: precisam de adaptação antes de piloto geral.
Não há dedução automática de que duas cargas diferentes sejam a mesma entrega.

Antes de ativar: revisar compatibilidade das outras funções com o fingerprint
das regras, adaptar os caminhos restantes e coordenar regras globais, índice e
função. Publicar regras compartilhadas apenas para testar uma prévia pode
afetar a versão comercial; não fazer isso sem revisão e autorização. A função
recusa a reconciliação se as regras publicadas não forem as esperadas.

A PR 12 permanece separada. Lorenzo decide a revisão e qualquer publicação.
