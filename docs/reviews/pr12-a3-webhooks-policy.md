# A3 — Mercado Pago: limite de repetição e reentrega

Base: `100d8d0`; trabalho em `chatgpt/auditoria-a3`. Código local e testes; sem publicação, merge ou ativação. Main e PR 12 fora do escopo. A3 continua parcial.

## Comportamento implementado

Os dois handlers passam pelo mesmo processamento: POST, verificação existente da assinatura e janela temporal, leitura limitada a 16.000 **bytes**, JSON válido, ID do corpo igual ao ID assinado, orçamento de repetição e confirmação existente. Os algoritmos de assinatura e as funções financeiras não foram alterados.

`PAYMENT_WEBHOOK_RATE_LIMIT_ENABLED` precisa ser exatamente `true` para ligar a quota. Ausente ou outro valor mantém desligada. Quando ligada, `PAYMENT_WEBHOOK_RATE_LIMIT_SECRET` precisa ter pelo menos 32 caracteres e ser provisionado como segredo dedicado. Nenhuma variável foi criada no Netlify.

O bucket transacional permite rajada inicial de 30 entregas e reposição de 30/minuto, por pagamento e modo (`test` ou `live`), separando o contexto de prévia/produção gerado pelo build. Uma única conta recebedora é configurada por modo no aplicativo atual; o ID de pagamento do provedor identifica o recurso. A chave HMAC inclui versão, contexto, modo e ID assinado. O documento armazena apenas `tokens`, `at`, `expiresAt`; não armazena IP, ID do pagamento, credencial ou corpo em texto. Não usa IP/header da borda.

**Não é um teto global, por conta recebedora ou por empresa.** Pagamentos diferentes não dividem quota. Isso reduz repetição do mesmo recurso, mas não limita um volume grande de pagamentos distintos nem a entrada de tráfego não autenticado. Assinaturas inválidas são rejeitadas antes do contador. O teto é inicial, não medido em piloto.

Estouro retorna **503**, `Retry-After` de pelo menos 1 segundo (2 segundos quando o bucket zerado começa a repor) e `Cache-Control: no-store`. Configuração/contador indisponível também retorna 503, com espera sugerida de 60 segundos. Não há 200 para notificação válida de pagamento ainda não processada, fila durável ou promessa de reentrega feita pelo aplicativo. O header é uma sugestão, não prova de que o Mercado Pago o respeita. Tópicos assinados que não sejam `payment` continuam recebendo 200/ignored sem efeito de negócio.

## Idempotência e efeitos financeiros

- O 200 só é construído depois de `confirmTestPayment`/`confirmLivePayment` terminar. Erro de provedor/banco mantém resposta não 2xx.
- Não há cache de “pagamento já visto”. Toda entrega admitida consulta novamente o provedor. Um aviso posterior do mesmo pagamento pode trazer estorno total, parcial ou chargeback.
- As transações financeiras existentes decidem se a confirmação já foi aplicada. O limite não altera valores, destinatário, empresa, plano, permissões, período ou regras de estoque.
- Um commit financeiro seguido de perda da resposta pode ser entregue novamente sem criar outro período. O contador conta tentativas admitidas, inclusive falhas posteriores; reentregas eventualmente podem esgotá-lo.
- Não foi criada trava de execução: até 30 admissões simultâneas podem consultar o provedor; a idempotência financeira depende das transações já existentes. Não há garantia de uma única chamada externa nem garantia irrestrita de ordem entre snapshots diferentes do provedor.

## Evidência local

Testes de biblioteca e wrappers cobrem modos teste/produção, assinatura ausente/inválida/expirada, corpo inválido, divergência de ID, excesso de bytes UTF-8, falta de segredo, concorrência e reposição, erro do contador, erro de confirmação, ausência de ACK antecipado, reenvio após resposta perdida e avisos posteriores de reversão.

O emulador executa o Firestore real localmente: disputa da última vaga, confirmação concorrente de teste sem segundo período/auditoria, aprovação real simulada seguida de duplicata e estorno, e negação de leitura/listagem/reset/forja do contador por anônimo e responsável. API Mercado Pago e Auth reais não são usados. Também reexecuta a regressão dos limites públicos e autenticados com a primitiva compartilhada alterada.

O relatório de execução e o manifesto ao lado identificam comandos, resultados e hashes. Contagens diferenciam arquivos, testes agregadores e subtestes. As regras e o espelho não mudaram; o contador novo é fechado pela negação padrão. Isso foi testado localmente, não comprova regras publicadas.

## Antes de qualquer ativação

1. Lorenzo aprova implantação e ativação separadamente. Confirmar conta recebedora, credenciais, IAM e regras implantadas, sem compartilhar valores secretos.
2. Demonstrar no ambiente isolado hospedado que o Mercado Pago reentrega após 503, incluindo falha do contador, 200 perdido e estorno. Confirmar se cada reentrega vem com assinatura/timestamp novos compatíveis com a janela atual de cinco minutos. **Não se ampliou essa janela por suposição.**
3. A consulta à documentação pública do provedor nesta execução retornou HTTP 403. Portanto, periodicidade, duração máxima e respeito a `Retry-After` estão **SEM EVIDÊNCIA**; não se promete entrega eventual nem confirmação legítima sem atraso se o limitador for ligado. A verificação manual autenticada de pagamento existente continua disponível, com sua política própria A.1.
4. Definir retenção/TTL e orçamento dos contadores. `expiresAt` de dois dias é só um campo: nenhum TTL foi configurado ou comprovado. Cada pagamento distinto pode criar um contador. Rotacionar o segredo de quota muda as chaves e reinicia quotas; exige planejamento operacional.
5. Medir volume legítimo e latência antes de aprovar o teto. Não aplicar esta política por IP compartilhado nem usar ACK antecipado sem uma fila durável e consumidor comprovados.

## Pendências preservadas

O inventário dos demais handlers está em `pr12-a3-handler-policy.json` e as decisões em `pr12-a3-handler-decisions.md`. Novas famílias propostas ali ainda não estão ligadas ao código. Negativos amplos de autenticação não encerram a matriz de autorização por papel/ação. SDK direto fora da fila, hospedado, IAM real, TTL/custo, espelhamento do console do Auth e deploys antigos continuam pendentes das decisões indicadas por Lorenzo.
