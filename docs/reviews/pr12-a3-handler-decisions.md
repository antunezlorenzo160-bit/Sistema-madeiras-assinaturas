# A3 — inventário e decisões por handler

Base de leitura: `100d8d0`. Branch de trabalho: `chatgpt/auditoria-a3`. Nenhuma alteração na main ou na PR 12.

## Escopo e estado

São 39 endpoints HTTP e um módulo auxiliar (`assinatura-imagem.mjs`, validador PNG, sem handler). O JSON ao lado contém o inventário das famílias e 138 combinações privadas de método/ação para os negativos de autenticação. Não é uma configuração de produção nem uma matriz completa de permissões por papel.

Decisão desta etapa: manter as políticas A.1/A.2 existentes; adicionar somente a política opt-in dos dois webhooks; separar as demais famílias abaixo para implementação posterior. **As famílias propostas ainda não estão ligadas aos handlers.** A3 permanece parcial.

## Decisões de separação

| Handler | Famílias | Estado |
|---|---|---|
| `company-cash-book` | `cash.read`, `cash.opening`, `cash.movement`, `cash.cancel` | Separar; implementação pendente |
| `company-contract` | `contract.read`, `contract.request`, `checkout.test.create`, `payment.test.verify` | Já ligado à política autenticada opt-in A.1/A.2 |
| `company-crm` | `crm.read`, `crm.mutate`, `crm.sync` | Separar; implementação pendente |
| `company-customer-credit` | `credit.read`, `credit.refund`, `credit.apply` | Separar; implementação pendente |
| `company-customer-history` | `customer-history.read`, `customer-history.link` | Separar; implementação pendente |
| `company-employees` | `team.read`, `invite.create`, `invite.redeem`, `invite.cancel`, `member.update`, `member.block`, `sessions.revoke`, `sessions.sync` | Já ligado à política autenticada opt-in A.1/A.2 |
| `company-finance` | `finance.read`, `finance.save`, `finance.cancel` | Separar; implementação pendente |
| `company-initial-debt` | `initial-debt.confirm` | Separar; implementação pendente |
| `company-initial-stock` | `initial-stock.confirm` | Separar; implementação pendente |
| `company-live-payment` | `payment.live.read`, `checkout.live.create`, `payment.live.verify` | Já ligado à política autenticada opt-in A.1/A.2 |
| `company-load-sale` | `load-sale.save` | Separar; implementação pendente |
| `company-log-labour` | `log-labour.read`, `log-labour.prepare`, `log-labour.confirm`, `log-labour.receive`, `log-labour.cancel` | Separar; implementação pendente |
| `company-log-purchase` | `log-purchase.read`, `log-purchase.confirm`, `log-purchase.cancel` | Separar; implementação pendente |
| `company-material-returns` | `returns.read`, `returns.proof-link`, `returns.confirm` | Separar; implementação pendente |
| `company-offline-dispatch` | `offline.dispatch` | Já ligado à política autenticada opt-in A.1/A.2 |
| `company-offline-stock` | `offline.reconcile` | Já ligado à política autenticada opt-in A.1/A.2 |
| `company-opening-stock-cost` | `opening-stock-cost.save` | Separar; implementação pendente |
| `company-order-document` | `order-document.read`, `order-document.include`, `order-document.remove`, `order-document.copy` | Separar; implementação pendente |
| `company-price-policy` | `price-policy.read`, `price-policy.save` | Separar; implementação pendente |
| `company-production-surplus` | `production-surplus.ignore`, `production-surplus.stock` | Separar; implementação pendente |
| `company-production` | `production.read`, `production.start`, `production.pause`, `production.resume`, `production.finish`, `production.observation`, `production.material`, `production.planed-material` | Separar; implementação pendente |
| `company-profit-policy` | `profit-policy.save` | Separar; implementação pendente |
| `company-public-quote` | `catalog-admin.read`, `catalog-admin.save` | Separar; implementação pendente |
| `company-purchase-payments` | `purchase-payment.read`, `purchase-payment.initialize`, `purchase-payment.pay`, `purchase-payment.void`, `purchase-payment.due` | Separar; implementação pendente |
| `company-register` | `register.redeem` | Separar; implementação pendente |
| `company-sale-receipts` | `sale-receipt.read`, `sale-receipt.initialize`, `sale-receipt.pay`, `sale-receipt.void`, `sale-receipt.due` | Separar; implementação pendente |
| `company-session` | `bootstrap` | Já ligado à política autenticada opt-in A.1/A.2 |
| `company-shared-trips` | `trips.read`, `trips.candidates`, `trips.report`, `trips.save` | Separar; implementação pendente |
| `company-stock-purchase` | `stock-purchase.confirm` | Separar; implementação pendente |
| `company-transport` | `transport.read`, `transport.save` | Separar; implementação pendente |
| `budget-schema` | `budget-schema.read`, `budget-schema.prepare` | Separar; implementação pendente |
| `platform-watermark` | `watermark.read` | Separar; implementação pendente |
| `platform-admin` | `admin.read`, `admin.security.revoke`, `admin.security.sync`, `admin.company.read`, `admin.company.write`, `admin.plan.write`, `admin.payment.live.verify`, `admin.payment.live.inspect`, `admin.payment.test.verify`, `admin.payment.test.inspect`, `admin.payment.test.create`, `admin.watermark.save` | Separar; implementação pendente |
| `assinatura-promissoria` | `promissoria.owner-read`, `promissoria.resolve`, `promissoria.create`, `promissoria.order-paid`, `promissoria.confirm-payment`, `promissoria.link-payment`, `promissoria.save-payment-link` | Separar; implementação pendente |
| `compartilhar-documento` | `document-share.reuse`, `document-share.update`, `document-share.disable`, `document-share.create` | Separar; implementação pendente |
| `assinatura-entrega` | `delivery.mark-delivered`, `delivery.receipt-link` | Manter avulsa retirada e consulta pública; separar operações autenticadas remanescentes |
| `public-quote` | `catalog`, `quote` | Manter política pública existente |
| `mercadopago-webhook` | `webhook.test` | Implementado nesta etapa, desligado por padrão |
| `mercadopago-live-webhook` | `webhook.live` | Implementado nesta etapa, desligado por padrão |

## Regras para as próximas implementações

- Identidade e empresa sempre vêm do servidor; nenhuma família é escolhida livremente pelo corpo. Cada combinação de handler/ação precisará de mapeamento fechado.
- Consultas ficam separadas de gravações. Cancelar, bloquear, revogar, estornar e reduzir acesso não dividem bucket com criação, listagem ou edição.
- Compras, recebimentos, devoluções, produção, caixa e vendas mantêm famílias distintas. Não adotar quota única por empresa que permita um funcionário bloquear a equipe.
- Candidatos iniciais, ainda não implementados/medidos: consultas 120/min por UID/família; gravações comuns 30/min; confirmações financeiras/estoque 20/min; preparação de migração e resgate de convite 10/min. A tabela A.1 existente e os 30/min dos webhooks não mudam por esta proposta.
- `budget-schema` pode consultar ou preparar dados: separar preparação com escrita da consulta. `company-shared-trips` tem listagem, relatório e candidatos na mesma rota GET: separar as três.
- No CRM, `mutate` contém comandos internos: conferir cada comando antes de decidir se precisa de família própria. O inventário enumera ações HTTP, não todos os comandos internos.
- Histórico de clientes: `context`, `page`, `delta`, `link-target` consultam; `link` grava. Devolução: `proof-link` possui modos `reuse/update/disable`; separar os modos na implementação.
- Admin: leituras, alterações de empresa/plano, sessões e consultas/criação de pagamento têm famílias próprias. A lista de famílias agrupa algumas alterações administrativas; o mapeamento de cada ação ainda precisa ser codificado e testado.
- Assinatura/promissória e compartilhamento têm ações privadas além da política pública existente; esta ainda não equivale a uma quota por UID nessas ações. Não restaurar create/sign avulsos retirados.
- Recebimento de pagamento e estorno não podem ser descartados como duplicados por ID do pagamento. Reprocessamento conserva idempotência de negócio.
- Antes de ligar novas quotas no navegador, comprovar pendências preservadas em 429 e ausência de repetição automática. Somente A.1/A.2 possuem esse tratamento testado hoje.

## Negativos ampliados e limites

Os negativos novos executam os dispatchers originais de 35 handlers privados nas 138 combinações listadas, injetando o resultado do autenticador: sessão ausente (401), revogada (401 com sessionRequired) e serviço indisponível (503). São 414 verificações e um teste agregador; os imports das funções de negócio permanecem reais, e o teste exige rejeição antes de banco/serviços.

**Isto não prova o Firebase Auth real, IAM, nem autorização de um usuário autenticado por empresa/papel/área em todas as ações.** Os testes anteriores de permissões, CRM, compartilhamento, sessões e plano continuam necessários; a matriz completa de usuários válidos com permissão insuficiente segue pendente. As ações públicas e os webhooks têm seus próprios testes, sem serem artificialmente submetidos ao login.

A escrita direta SDK fora da fila não foi alterada. A decisão sobre fechar esse caminho continua com Lorenzo. Também ficam fora: ativação, hospedado, IAM, TTL, espelhamento do console e inventário de versões antigas.
