# A3 — quotas dos 29 handlers de negócio

Base `82bc3bcf88c5f83020e4e3c38eb4f0ee12e01fdf`, branch `chatgpt/auditoria-a3`. Quotas ligadas **ao código**, mas desligadas por padrão. Nenhuma publicação, ativação ou merge. A3 continua parcial.

## Política vigente nesta revisão

`config/business-rate-policy.json` é a configuração de runtime. O inventário anterior `pr12-a3-handler-policy.json` e o relatório anterior foram preservados como fotografia da etapa 82bc3bc: seus estados “propostos” descrevem aquela base, não esta revisão.

São 29 handlers e 139 famílias: 42 com rajada/reposição de 120/minuto; 74 de 30/minuto; 21 de 20/minuto; 2 de 10/minuto (resgate de convite e preparação do filtro do orçamento). Os valores exatos estão no JSON, sem escolha livre de família pelo cliente. Tetos iniciais, ainda não medidos em piloto.

`BUSINESS_RATE_LIMIT_ENABLED` precisa ser exatamente `true`. A ausência mantém o caminho sem quota e sem novo acesso ao banco. Quando ligada, `BUSINESS_RATE_LIMIT_SECRET` precisa ser um segredo dedicado de pelo menos 32 caracteres. Configuração/banco indisponível falha fechado com 503; esgotamento dá 429 com Retry-After. Nenhuma dessas variáveis foi criada no Netlify. As flags A.1, públicas e de webhook são independentes.

A chave é HMAC do namespace business-v1, contexto de prévia/produção gerado pelo build, UID verificado e família fechada. O corpo não escolhe UID ou empresa da chave; não há quota agregada por empresa. Usa `limitesAutenticadosV1034`, já fechado nas regras, e o mesmo bucket transacional auditado. Os documentos contêm somente tokens, at e expiresAt.

## Pontos de entrada

| Handler | GET | POST |
|---|---|---|
| `company-cash-book` | `cash.read` | opening, movement, cancel |
| `company-crm` | `—` | context, proposal, clients, list, history, mutate, sync |
| `company-customer-credit` | `—` | balance, operation, history, refund, confirm-order |
| `company-customer-history` | `—` | context, link-target, page, delta, link |
| `company-finance` | `finance.read` | save, cancel |
| `company-initial-debt` | `—` | initial-debt.confirm |
| `company-initial-stock` | `—` | initial-stock.confirm |
| `company-load-sale` | `—` | load-sale.save |
| `company-log-labour` | `log-labour.read` | prepare, confirm, receive, cancel |
| `company-log-purchase` | `log-purchase.read` | confirm, cancel |
| `company-material-returns` | `—` | document-returns, settlement, proof-link, origins, source, confirm, list, receipt |
| `company-opening-stock-cost` | `—` | opening-stock-cost.save |
| `company-order-document` | `order-document.read` | include, remove, copy |
| `company-price-policy` | `price-policy.read` | price-policy.save |
| `company-production-surplus` | `—` | ignore, stock |
| `company-production` | `production.read` | start, pause, resume, finish, observation, material, planed-material |
| `company-profit-policy` | `—` | profit-policy.save |
| `company-public-quote` | `—` | read, save |
| `company-purchase-payments` | `purchase-payment.read` | initialize, pay, void, due |
| `company-register` | `—` | register.redeem |
| `company-sale-receipts` | `sale-receipt.read` | initialize, pay, void, due |
| `company-shared-trips` | `trips.read` | trips.save |
| `company-stock-purchase` | `—` | stock-purchase.confirm |
| `company-transport` | `transport.read` | transport.save |
| `budget-schema` | `—` | budget-schema.prepare |
| `platform-watermark` | `watermark.read` | — |
| `platform-admin` | `admin.read` | sessions.revoke, sessions.sync, company.legacy.inspect, company.legacy.recover, payment.live.verify, payment.live.inspect, company.billing_test, company.owner_exemption, company.detail, company.access, trial.save, invitation.create, contract.period.simulate_paid_expiry, contract.period.end_free_test, contract.period.start, plan.archive, plan.delete, plan.renameCurrentToSM, plan.save, plan.removeDuplicates, charge.inspect, charge.verify, charge.test, company.save, subscription.save, watermark.save |
| `assinatura-promissoria` | `—` | resolve-order-promissoria, order-payment-read, order-paid, owner-read, create, confirm-payment, link-payment, save-payment-link |
| `compartilhar-documento` | `—` | reuse, update, disable, create |

## Seleções especiais e isolamento

- CRM `mutate` é separado por cada um dos nove tipos create/edit/move/sent/start/lost/reopen/link/unlink; consultas context/proposal/clients/list/history e sync também ficam separadas.
- Devoluções: proof-link tem famílias próprias para reuse/update/disable. Confirmar devolução não divide quota com consultas nem com desativar link.
- Viagens: listagem, candidatos e relatório GET são separados. POST cancelled usa trips.cancel; salvar viagem ativa usa trips.save.
- Transporte: os seis custos iguais a zero usam transport.clear, separados de transport.save. É classificação de quota, não validação financeira: o normalizador existente continua validando chaves, modo, data e valores depois da admissão.
- Venda da carga: include=false usa load-sale.disable; os demais pedidos usam load-sale.save. As regras comerciais e a cópia comercial não foram alteradas.
- Admin: cada ação tem família própria. company.access separa suspended (block) e active (activate); subscription.save separa canceled, past_due e active/trial. Arquivar/excluir plano e revogar sessões não dividem quota com salvar/criar.
- Orçamento: o servidor resolve vínculo, papel e plano antes de escolher budget-schema.read ou budget-schema.prepare. Um campo do corpo não força o caminho de consulta.
- Algumas entradas post do JSON referenciam a ação geral (ex.: crm.mutate, returns.proof-link, admin.company.access/subscription.save). Esses rótulos são resolvidos obrigatoriamente pelos seletores fechados acima antes do lookup em limits; não são buckets gerais de fallback. Método/ação desconhecido dá 400; rota/configuração de política desconhecida dá 503.

## Integração e preservação

GET é admitido depois de autenticar, antes da leitura funcional. POST que já havia sido interpretado passa o mesmo input ao helper; os demais POSTs fazem a admissão depois do JSON.parse original. Não se clona/consome o corpo duas vezes e não se expande limite de payload. Alguns handlers executam verificações de acesso/regras antes da quota; todas as gravações funcionais permanecem depois dela.

A admissão não concede permissão. Empresa, papel, área, plano, versões e idempotência continuam nas funções existentes. A quota pode ser consumida por uma tentativa que depois será negada por autorização/validação. Uma repetição já idempotente também pode receber 429 antes de alcançar o recibo de negócio; isso atrasa a consulta, sem autorizar nova gravação.

A.1/A.2, os webhooks e o caminho autenticado legado de assinatura-entrega não foram alterados. create/sign avulsos continuam retirados. A escrita direta do SDK fora da fila permanece como estava, aguardando decisão de Lorenzo. Frontend não mudou.

## Prova local

- Build e suíte ampla: 231 arquivos aprovados, sem falhas. O contador da suíte ampla é de arquivos, não o total dos casos internos.
- Direcionados: 634 casos/agregadores/subtestes, sem falhas. Incluem os 139 cenários de quota esgotada nos 29 handlers, variantes de redução/consulta e orçamento read-only, bem como os 414 negativos de autenticação da etapa anterior. Auth é injetado e getAuth/getApp/verificação de regras são simulados nos dispatchers; não se afirma prova de IAM/Auth real.
- O teste de admissão financeira confirma uma gravação válida, repetição idempotente, cancelamento disponível depois de esgotar criação, e membro inativo negado mesmo com quota disponível. As funções de negócio são reais; o banco é simulado.
- Emulador: 13 testes incluindo 4 agregadores e 9 subtestes. Última vaga concorrente aceita um e rejeita outro, cancelamento/outro UID/A.1 preservados, contador privado; regressões pública, autenticada e webhook reexecutadas. Mercado Pago real não foi chamado.
- Dois testes antigos que removem imports ao montar VM/Function receberam os helpers reais como dependências: company-price-policy e budget-active. As asserções de negócio e autorização foram mantidas.
- Fontes de runtime/configuração/testes/runner comparadas byte a byte com a cópia que foi construída/testada. Regras e espelho continuam idênticos; fingerprint bbce6dc7…9979a inalterado.

## Limites e próximos critérios

Não ativar com base apenas nestes logs. Falta comprovar 429 em todos os chamadores do navegador, inclusive preservação de operações pendentes, idempotência do pedido e ausência de repetição automática indevida. A.1/A.2 possuem seus testes próprios; esta alteração não estende automaticamente o tratamento de espera da UI a todos os módulos.

A matriz completa de papéis/áreas/empresas com usuários válidos continua pendente, assim como hospedado, IAM real, TTL/custo dos contadores, espelhamento de revogação do console e inventário de deploys antigos. O campo expiresAt não configura TTL. Alterar segredo ou versão reinicia as chaves e exige decisão operacional. A leitura de dados/permissões necessária antes da quota não é protegida por um teto global de borda.

Main e PR 12 continuam separadas. Muse deve auditar o commit exato; merge, publicação e ativação são decisões posteriores de Lorenzo.
