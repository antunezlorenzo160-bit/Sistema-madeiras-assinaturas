# A3 — Limites autenticados, etapa A.1

Implementação local autorizada por Lorenzo, base `208b0ba4d2b8677657aa82f1507b168b86af6afd`, branch `chatgpt/seguranca-assinatura-regras`. Sem push, merge, publicação, ativação de flags, variáveis em serviço real ou alteração da PR 11. Sem chamadas ao Firebase ou provedor de pagamentos reais. Webhooks e suas integrações não foram alterados.

## Escopo e comportamento

Quatro handlers receberam a política: company-session, company-employees, company-contract (teste) e company-live-payment. Authenticate não foi modificado: ID token com revogação/marcador continua sendo verificado antes da quota. UID da quota vem de identity retornada pelo autenticador; UID, empresa, operationId e cobrança arbitrários do corpo não escolhem o bucket.

A quota é de tráfego, não autorização. Nas rotas desta etapa ela precede a operação de negócio, que conserva vínculo/empresa, responsável, área, plano, revisão, fingerprint e revalidação transacional existentes. Uma requisição autenticada sem permissão pode consumir sua própria quota antes de receber a recusa; isso não concede acesso nem afeta a quota de outra conta. Nenhum parâmetro do cliente escolhe coleção, capacidade ou família não reconhecida.

| Família servidor | Capacidade inicial / reposição por minuto | Uso |
|---|---:|---|
| bootstrap | 120 | Sessão inicial e validação de retomada |
| team.read | 120 | Consulta da equipe |
| invite.create / invite.redeem / invite.cancel / member.update | 10 por ação | Convites de funcionários e edição |
| member.block / sessions.revoke | 20 por ação | Redução de acesso isolada das consultas |
| sessions.sync | 10 | Conferência de Auth; escrita de plano continua exigida |
| contract.read | 120 | Consulta de contratação de teste |
| contract.request | 60 | Registro de escolha do plano de teste |
| checkout.test.create / checkout.live.create | 5 por ação | Criação de checkout, com ambientes separados |
| payment.test.verify / payment.live.verify | 12 por ação | Verificação manual de pagamento |
| payment.live.read | 120 | Consulta de contratação live |

Token bucket tem burst inicial e reposição contínua; esses números não são teto rígido de toda janela móvel de 60 segundos. São valores iniciais não medidos em piloto. Não há teto agregado por empresa que permita a um funcionário consumir o acesso de toda a equipe. Múltiplas contas ainda podem ampliar o tráfego; não há promessa de proteção contra DDoS/teto de custos.

## Módulo compartilhado e configuração

`lib/rate-bucket.mjs` extrai a primitiva transacional já usada pelo limitador público: leitura/validação de contador, reposição sem crédito por relógio retrocedido, 429 com Retry-After e Timestamp de expiração após dois dias. `lib/public-rate-limit.mjs` delega a essa primitiva, mantendo capacidades, identificadores HMAC, coleção, flag e dependência de IP anteriores. O helper de leitura limitada de body permanece no módulo público como antes.

`lib/authenticated-rate-limit.mjs` usa tabela fechada, HMAC dedicado, UID verificado e namespace preview/production derivado de FINANCE_PREVIEW gerado pelo build. Teste/live também têm famílias de pagamento separadas. Contadores em `limitesAutenticadosV1034/{HMAC}` guardam somente créditos/instante/expiração, sem UID/e-mail/token em texto. Não exigem header/IP para limitar o UID autenticado.

Proteção **desligada por padrão**:

- AUTH_RATE_LIMIT_ENABLED=true para ativação futura autorizada;
- AUTH_RATE_LIMIT_SECRET, chave dedicada e aleatória, pelo menos 32 caracteres, a provisionar no servidor. Não reutilizar segredo de assinatura.

Ativada sem configuração/identidade/tabela válida ou com falha de armazenamento: 503, não sucesso nem fallback permissivo. Não consultamos os contadores quando desligada. A flag pública é independente. Nenhuma chave real foi criada/configurada nesta entrega; os valores em testes são sintéticos, identificados como test-only.

Não houve mudança em Rules/espelho/índices. O catch-all existente nega o caminho dos contadores, mas a execução do novo teste no emulador ficou pendente nesta tentativa. Regras publicadas: SEM EVIDÊNCIA. Timestamp expiresAt não ativa TTL; TTL/retenção/custo continuam dependentes de validação e autorização antes de hospedagem. Cada chamada protegida acrescenta uma transação; a verificação de Auth continua custando antes de consumir a quota. Contenção pode resultar em 503 após retries. Borda/IP/IAM não foram alterados.

## Navegadores e preservação de dados

`public/authenticated-access-wait.mjs` trata espera por UID/família em memória, sem guardar tokens ou payload. Antes e depois da resposta, confere a conta capturada contra a atual. 429 gera erro rate-limited com Retry-After, sem confundir com 401/sessionRequired ou permission-denied. 401/503 preservam a semântica dos chamadores. Não há resend automático de mutação.

O helper é integrado na equipe, contratação de teste, pagamento live e raiz do sistema. Para verificação manual de pagamento, requisições simultâneas da mesma conta/família/cobrança no mesmo contexto compartilham a chamada em voo, recebendo respostas clonadas. Não há cache permanente de aprovação: após completar, nova verificação pode consultar de novo. Mutações não são coalescidas automaticamente. Não há coordenação entre abas; o servidor continua aplicando a quota.

O bootstrap é gerado embutido na raiz pelo build, sem exigir um import extra durante a abertura offline. As duas consultas de validação de sessão da fila usam a ponte autenticada do pai, com família bootstrap e UID original. Isso evita tratar 429 como revogação e preserva pendências e pausa existente até validar a mesma conta. Não altera cálculo/baixa/ACK da fila; rate limiting dos envios de estoque/orçamento e agendamento durável de espera são a etapa A.2, não implementada aqui.

Espera em memória se perde ao recarregar, mas os contadores do servidor continuam ativos. Referências incertas de sessão continuam no armazenamento já existente e não são apagadas por 429. Formulários/estado de pagamento não são limpos no tratamento de espera. Os valores e as regras de contratação/pagamento comercial permanecem nos helpers anteriores, sem mudança de preço, termos, cálculo de período, confirmação ou estorno.

## Validação

Build em cópia isolada, CONTEXT=deploy-preview, comando exato de netlify.toml. O public/index.html versionado continua sendo fonte-base; o pacote leva o HTML construído. Resultados finais: **221/221 arquivos da suíte ampla**, zero falhas, e **103/103 casos direcionados**, zero falhas/omissões. O contador amplo é por arquivo, não soma dos casos internos; arquivos de emulador incluem cenários skipped sem a configuração necessária. Logs finais e hashes constam do pacote.

Novos testes do helper: falta de configuração/UID/família, independência de IP/flag pública, identidade privada, concorrência simulada/reposição, separação de ações/contas, parâmetros forjados sem novo bucket, erro de armazenamento, espera por conta/família, troca de conta, coalescência de verificação, respostas independentes e preservação de operação de segurança. A função real de retomada offline foi exercitada com 429: fila e pausa persistem; após a espera, valida a mesma conta e não remove as operações pendentes.

Handlers reais foram carregados com dependências externas substituídas: bootstrap e equipe usam os contextos reais em banco simulado. Nos pagamentos, as chamadas ao módulo de negócio/provedor são spies que conferem contexto de responsável; verificam a posição do limitador e contagem de chamadas, não emissão de cobrança real. Os testes anteriores de company-checkout/live-payments preservam a validação das regras de negócio. Há testes negativos de conta inativa, perfil de consulta, alvo de outra empresa e plano vencido com flag ligada. Quota não permite reativação; bloquear continua admitido como redução de acesso.

Fixtures que executam trechos sem imports receberam o helper real nos testes da raiz, equipe e contratação. A primeira execução contra HTML-base teve a falha de listener já conhecida de artefato não construído (2 em vez de 3); as verificações válidas usam o build completo. Não foi enfraquecida a asserção. Logs de tentativas e resultados finais são separados.

### Emulador — pendente nesta entrega

Novo teste `tests/authenticated-rate-rules-emulator.test.mjs`: disputa real da última vaga, independência de redução/outro UID e recusa de leitura/listagem/escrita ao cliente. Foi escrito, mas **não obteve execução concluída** nesta tentativa. O processo do emulador chegou a informar pronto; a chamada de ferramenta com permissão adicional foi interrompida antes de produzir log de execução. A tentativa posterior, limitada a 20 segundos no sandbox, teve EPERM ao conectar a 127.0.0.1:8180 e terminou por timeout. Isso é restrição de conexão, não recusa de Rules e não teste aprovado.

O cenário fica explicitamente skipped na suíte ampla sem a configuração do emulador. A evidência anterior do emulador público é do commit 208b0ba, não uma reexecução do refactor atual. Concorrência local atual foi exercitada com banco simulado; não apresentamos isso como prova do serviço Firestore nem de regras publicadas.

## Limites e próximos passos

A.1 local apenas. Permanecem: execução do novo cenário em emulador e regressão pública após a extração da primitiva; IAM/hospedagem/TTL/custos; etapa A.2 da fila/reconciliação; restante dos handlers e matriz de negativos; webhooks/reentrega/reconciliação; espelhamento de console e versões antigas. APIs fora dessas quatro rotas e escritas diretas do SDK Firestore não ganharam esse limitador. Sem mudança do fluxo público de assinatura avulsa, demo ou emissão fiscal.

Lorenzo decide ativação/integração/publicação separadamente, após revisão do Muse no commit exato. PR 12 continua separada e A3 continua parcial.


### Reprodução dos testes locais

Após o build completo na cópia isolada:

```sh
SM_SELECT_JSDOM=/workspace/.test-deps/crm-history/node_modules/jsdom/lib/api.js npm test
SM_SELECT_JSDOM=/workspace/.test-deps/crm-history/node_modules/jsdom/lib/api.js node --test --test-isolation=none tests/authenticated-rate-limit.test.mjs tests/authenticated-rate-handlers.test.mjs tests/public-rate-limit.test.mjs tests/public-promissoria-rate.test.mjs tests/company-session.test.mjs tests/bootstrap-plan-ui.test.mjs tests/contract-login.test.mjs tests/session-control-handlers.test.mjs tests/session-controls-ui.test.mjs tests/company-checkout.test.mjs tests/live-payments.test.mjs tests/session-revocation.test.mjs
```

Node v24.19.0, JSDOM externo já instalado. Instalação limpa/CI/dependências de teste reproduzíveis continuam pendência de A7. Não houve reexecução de pagamentos reais nem de regras publicadas. O caso adicional da retomada da fila foi incluído e revalidado em ambas as execuções finais, sem mudar a implementação depois delas.
