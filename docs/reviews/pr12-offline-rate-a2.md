# A3 — A.2: tráfego da fila oficial e reconciliação

Base `d9738286df5b3f5d2a0d66f40ed377086b3c184e`, branch `chatgpt/seguranca-assinatura-regras`. Implementação local autorizada por Lorenzo. Sem push, merge, atualização de PR, deploy, ativação, credenciais reais ou alteração da versão hospedada. A candidata continua vinculada à PR 12 e separada da versão principal. A3 permanece parcial; não publicar.

## Escopo e limite essencial da solução

| Caminho | Controle deste ajuste | Limite da prova |
|---|---|---|
| Reconciliação via company-offline-stock | Quota obrigatória na API, por UID verificado, antes da operação de negócio | Não muda o recorte de reconciliação de peças m³ já existente |
| Lotes e transações de orçamento da fila oficial | Admissão de tráfego compartilhada no servidor antes de cada grupo | As gravações continuam usando o SDK e as Rules anteriores |
| Cliente modificado gravando direto pelo SDK | Permissões, plano, sessão e proteções de estoque das Rules existentes | **Não há quota obrigatória global do Firestore nem obrigação nas Rules de passar pela nova admissão** |
| Após 429/limite nativo do SDK | Pausa local persistente, prazo e retomada manual com mesma conta/empresa | Não depende apenas de um timer ou da memória do helper HTTP |

Não apresentamos a admissão como um token que autoriza gravar dados. O servidor não executa os writes genéricos com Admin SDK, não aceita saldos completos para reconciliar e não substitui a transação de orçamento. Isso preserva as Rules e evita criar um proxy administrativo de escrita sem repetir todas as restrições por documento/campo.

A.2 cobre o protocolo da fila oficial e a quota da API de reconciliação. Impedir que um cliente alterado contorne a admissão e grave diretamente exigiria outro desenho coordenado de Rules/gateway/migração dos emissores; **não foi implementado**. O teste de emulador demonstra esse limite explicitamente. Muse deve avaliar esse recorte, sem encerrar por inferência uma proteção universal das escritas SDK.

## Servidor

Foram acrescentadas duas famílias fechadas ao limitador autenticado: offline.dispatch e offline.reconcile, cada uma com capacidade inicial/reposição de 120 créditos por minuto por UID/contexto. São token buckets, não teto rígido em toda janela móvel. Compartilham a infraestrutura A.1: HMAC, coleção privada limitesAutenticadosV1034, flags e expiração lógica. Não usam UID ou empresa arbitrários do corpo como chave. As famílias de equipe/segurança/bootstrap/pagamento permanecem isoladas.

Novo handler company-offline-dispatch recebe apenas companyId, kind, count e nomes das coleções. Não recebe nem grava os documentos da fila. Autentica, deriva a empresa e papel pelo company-session, exige fase com escrita e permissão da coleção. Aceita até 100 operações por grupo, até 12 coleções conhecidas e coerentes com a quantidade; kind budget exige exatamente uma operação de sm2_orcamento_itens. Coleção desconhecida, metadados inválidos, conta inativa, outra empresa, papel insuficiente ou plano sem escrita são recusados. Depois da autorização, consome uma quota e devolve confirmação vinculada a UID/empresa.

O limite conta uma requisição de admissão por grupo; não é uma contagem exata de writes internos ou retries do SDK. O cliente oficial mantém lotes de até 100 e transações individuais de orçamento. A confirmação não dispensa as Rules na gravação seguinte; a quota privada não carrega payload, UID ou token em texto.

company-offline-stock mantém autenticação, fingerprint publicado e reconcileOfflinePiecesV1024. Acrescenta a quota offline.reconcile antes de chamar o helper de negócio. Até reenvio de operação já confirmada pode receber 429 temporário; quando admitido, o recibo idempotente anterior é recuperado sem nova baixa. O algoritmo de ajuste automático, custo, movimentações, recibos e proteção de estoque/carga não foi alterado.

AUTH_RATE_LIMIT_ENABLED permanece desligada por padrão; AUTH_RATE_LIMIT_SECRET dedicada continua necessária para futura ativação. Nenhuma variável foi configurada no serviço real. Ativado sem configuração válida: 503 fail-closed. Sem flag, a admissão ainda valida sessão/plano/permissões, mas não consome contador.

**Dependência nova mesmo com quota desligada:** o cliente novo consulta o novo handler de admissão. API, IAM do autenticador e bundle devem ser implantados de forma coordenada após aprovação. API ausente/indisponível não libera silenciosamente o lote: a fila é preservada. Clientes antigos que não consultam o handler não recebem esse controle; inventário de versões antigas continua pendente.

## Cliente e pausa persistente

A ponte na raiz confere UID e empresa antes/depois da requisição de admissão. O remetente verifica novamente a identidade e escrita depois da espera, antes de chegar ao SDK. A reconciliação usa o helper HTTP autenticado somente no endpoint correspondente; os demais fluxos financeiros não ganharam outro limitador ou mudança de valores.

Em 429, erro rate-limited ou resource-exhausted do SDK, a fila registra offline_rate_pause_v1035 com UID, empresa, retryAt e manual=true no armazenamento local e solicita flush. O prazo vem do Retry-After; sem valor disponível, usa 60 segundos. A mensagem é de espera, sem interpretar 429 como revogação. Erros definitivos de sessão conservam a pausa de sessão separada.

Não há timer de resend ao expirar. Sincronização em background, retorno de conexão, novas digitações e chamadas comuns de sincronizarOfflineOps continuam bloqueadas pelo latch, inclusive após reabrir o app. A fila não é limpa nem suas revisões trocadas. Grupos anteriores já confirmados continuam reconhecidos; o grupo recusado e os seguintes permanecem.

O botão **Enviar pendências** aparece junto ao status comum de sincronização durante a pausa, permitindo retomada também a quem não acessa cargas. Aguarda eventual gravação da pausa em andamento, respeita o prazo, exige a conta/empresa originais, conexão e bootstrap validado no servidor com membro ativo e escrita vigente. Só então limpa a pausa de forma persistida e inicia uma tentativa explícita. O botão anterior na conferência de carga continua válido. Chamadas simultâneas não iniciam outra tentativa enquanto a anterior ainda confirma sua própria pausa/ACK.

Estado de pausa corrompido falha fechado. Falha de armazenamento conserva o bloqueio em memória, mostra que a pausa não pôde ser gravada e não reconhece operações pendentes. Não prometemos persistência física se o navegador/armazenamento falhar ou for apagado; não se deve repetir a baixa para contornar essa condição.

Se a baixa já foi confirmada, a fase refresh-stock-v1025 conserva serverReceiptV1025 e operationId. Uma quota atingida na atualização local pausa a leitura; a retomada usa o recibo, sem chamar de novo a reconciliação de negócio. Não houve reconstrução de material faltante nem alteração de fórmulas/cópia comercial.

## Validação do candidato

- Build completo em cópia isolada, CONTEXT=deploy-preview e build.command de netlify.toml.
- Suíte ampla: **224/224 arquivos**, zero falhas. Esse contador é por arquivo; cenários de emulador ficam omitidos nessa execução sem suas variáveis, e foram executados separadamente.
- Direcionados: **111/111 casos**, zero falhas/omissões, com JSDOM.
- Emuladores: **17/17 testes**, zero falhas/omissões, incluindo testes principais e cenários internos. Auth de entrada do novo handler é substituído no teste; transações Firestore e Rules usam SDKs reais contra emulador local.

Cobertura: 429 antes do primeiro lote e no segundo, revisões anteriores reconhecidas uma vez, orçamento e quota nativa do SDK, reabertura com latch, nenhuma retomada por relógio/input/background, conta/empresa diferentes, escrita/plano recusados na retomada, armazenamento falhando, pausa corrompida, troca de conta durante admissão, botão comum e serialização da retomada durante flush. Reconciliação confirmada seguida de quota na leitura local conserva recibo e não repete a baixa.

No servidor: quotas compartilhadas, metadados/quantidade/coleções inválidos, tenant forjado, conta inativa, empregado sem permissão, orçamento permitido sem papel de dono, plano vencido e falta de segredo. Repetir a mesma reconciliação não repete os efeitos de estoque, embora consuma quota de tráfego.

No emulador: duas instâncias do handler disputam a última vaga, uma aceita e outra 429, sem writes de negócio pela admissão; contadores privados são inacessíveis ao cliente; um write SDK autorizado em estoque normal continua possível após a quota da fila esgotar (limite explícito do desenho). Regressões de estoque reconciliado/carga, limites autenticados e públicos também passaram. Logs PERMISSION_DENIED/evaluation error são recusas esperadas por assertFails, não falhas da execução.

Os testes de regressão que executam o remetente sem a raiz receberam o hook de admissão e o getter de armazenamento nas fixtures; não foram reduzidas as verificações de fila, transação, revisão ou número de commits. O teste anterior de flush ao colocar a tela em background foi preservado.

### Tentativas e reprodução

Os logs anteriores incluem execuções contra HTML-base com âncoras ausentes, o cenário de flush em background durante o desenvolvimento e uma tentativa de emulador após o servidor temporizado já ter encerrado (ECONNREFUSED). O runner final inicia servidor e testes na mesma chamada, com permissão de rede local e limites de 15 segundos para início/60 para testes; encerra o processo no finally. Logs finais foram obtidos depois da última alteração de código/testes.

Nenhum Firebase/Netlify/Mercado Pago real foi acessado. Os projetos de emulador começam com demo-. Node v24.19.0 e JSDOM externo já instalado; instalação limpa/CI/dependências de teste continuam pendência de A7.

Comandos após construção:

```sh
SM_SELECT_JSDOM=/workspace/.test-deps/crm-history/node_modules/jsdom/lib/api.js npm test
SM_SELECT_JSDOM=/workspace/.test-deps/crm-history/node_modules/jsdom/lib/api.js node --test --test-isolation=none tests/offline-dispatch-rate.test.mjs tests/offline-rate-pause.test.mjs tests/offline-stock-endpoint.test.mjs tests/offline-stock-queue.test.mjs tests/offline-stock-reconciliation.test.mjs tests/offline-sync-batches.test.mjs tests/launch-sync.test.mjs tests/billing-access.test.mjs tests/budget-queue.test.mjs tests/authenticated-rate-limit.test.mjs tests/company-session.test.mjs
FIRESTORE_EMULATOR_HOST=127.0.0.1:8180 SM_FIRESTORE_TEST_DEPS=/workspace/.test-deps/firestore-audit METADATA_SERVER_DETECTION=none node --test --test-isolation=none tests/offline-dispatch-rules-emulator.test.mjs tests/offline-stock-rules-emulator.test.mjs tests/authenticated-rate-rules-emulator.test.mjs tests/public-rate-rules-emulator.test.mjs
```

## Pendências e ordem seguinte

Regras/espelho/índices, fingerprint e algoritmo de reconciliação não mudaram. Publicado/IAM real/TTL/custo/borda/espelhamento de console/inventário de deploys antigos continuam SEM EVIDÊNCIA ou aguardam decisão de Lorenzo, conforme combinado. Não ativamos TTL: expiresAt não apaga contadores sozinho.

O recorte de peças m³ da reconciliação segue limitado às condições já auditadas; modalidades/caminhos legados não foram migrados para esse algoritmo. Escritas SDK fora da fila oficial não estão sob cota obrigatória; uma estratégia para isso exigiria decisão e revisão próprias.

Na sequência solicitada: política de webhooks/reentrega sem perder pagamento ou estorno; inventário/decisão dos demais handlers; negativos amplos por handler/ação. Webhooks não foram editados nesta etapa. A3 continua parcial. Muse revisa o commit exato; nenhuma integração/publicação está autorizada por este pacote.
