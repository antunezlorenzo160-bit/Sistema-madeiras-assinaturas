# A3 — Limites de tráfego dos acessos públicos

Implementação local aprovada por Lorenzo, base `42cdf35a9ad14d90c5e4302fbcb55ec9082a1287`, branch `chatgpt/seguranca-assinatura-regras`. Sem push, merge, deploy, credencial nova em serviço real ou mudança de IAM/Rules/índices. A PR 12 continua separada. Esta entrega não encerra A3.

## Implementado

`Netlify/Funtions/lib/public-rate-limit.mjs` usa token bucket em transação do Firestore. Instâncias usam o mesmo documento de contador, não uma quota em memória. Cada bucket começa com sua capacidade e repõe créditos continuamente durante 60 segundos; portanto a tabela não significa teto rígido em toda janela móvel de 60 segundos. O burst inicial é a capacidade, seguido da reposição. Relógio retrocedendo não gera créditos, e Retry-After inclui a diferença de relógio.

| Família | Capacidade inicial / reposição por minuto | Identidade |
|---|---:|---|
| Entrada dos três handlers POST mistos | 600 | IP + nome do handler |
| Catálogo público | 120 | IP + família |
| Envio de orçamento | 30 | IP + família |
| Documento compartilhado | 120 | IP + família |
| Comprovante antigo | 120 | IP + família |
| View da promissória | 120 | IP + família |
| Status de pagamento | 60 | IP + família |
| Assinatura/confirmação, entrada comum | 60 | IP + família de mutação |
| Assinar | 10 | IP + token válido existente + ação |
| Confirmar entrega | 10 | IP + token válido existente + ação |

Os handlers mistos de promissória, compartilhamento e comprovante recebem uma quota de transporte antes de ler/interpretar JSON, inclusive em ações autenticadas que compartilham a rota. Não é um limitador geral do autenticador nem dos outros handlers de negócio. A quota específica da ação pública é aplicada antes de ler seus dados caros. Para assinar/confirmar, há uma leitura inicial para verificar a existência/validade do token antes de criar seu contador específico; a transação de negócio ainda revalida o documento. Token aleatório inexistente não cria bucket individual por token. Entradas fora do formato podem consumir apenas a quota de transporte; não há criação de documento de negócio.

As quotas originais do contato/orçamento continuam: 20/h/IP, 5/dia/telefone e 200/dia/empresa. Continuam em janelas fixas e na transação original; recibo idempotente não consome novamente quota de negócio. Retry-After passa a respeitar o limite efetivamente excedido, incluindo a virada de dia de America/Sao_Paulo, sem alterar preços/cálculos. O limitador de tráfego pode temporariamente recusar até um reenvio idêntico; quando aceito, ele recupera o resultado já registrado sem duplicação.

## Configuração e ativação — não executadas

O recurso fica **desligado por padrão**. Nenhuma variável foi configurada na hospedagem.

- `PUBLIC_RATE_LIMIT_ENABLED=true`: liga o limitador.
- `PUBLIC_RATE_LIMIT_SECRET`: chave exclusiva do servidor, pelo menos 32 caracteres, a provisionar com aleatoriedade adequada. Não reutilizar DELIVERY_SIGNATURE_SECRET; este ajuste não altera tokens/assinaturas existentes.
- `PUBLIC_RATE_LIMIT_TRUST_NETLIFY_IP=true`: declaração operacional de que o header de conexão foi comprovado como controlado pelo provedor. Não é prova automática dessa propriedade.

Ligado sem chave, declaração de confiança, IP válido ou acesso ao armazenamento: 503 temporário, sem liberar silenciosamente as ações protegidas. Desligado: não consulta os contadores. Limites de bytes e tratamento de espera do navegador permanecem presentes, independentemente da flag. Não habilitar na hospedagem antes da prova isolada da origem do IP, IAM, custo e comportamento da borda.

O IP vem exclusivamente de `x-nf-client-connection-ip`, rejeita lista/valor ausente/unknown e normaliza IPv6 e IPv4 mapeado. Não há fallback para X-Forwarded-For de cliente. A confiança depende do Netlify real e de possíveis caminhos que contornem o proxy: **SEM EVIDÊNCIA** hospedada.

## Dados, privacidade, custo e retenção

Contadores em `limitesPublicosV1032/{HMAC}`. O ID deriva de namespace/família/IP/token/ação com chave dedicada. O conteúdo guarda apenas créditos, instante e expiração; não guarda IP/token/telefone/assinatura em texto. Não altera estoque, cliente, crédito, financeiro ou fila offline. As Rules existentes negam acesso direto a esse caminho pelo catch-all. Não foram modificadas Rules nem fingerprint.

Cada requisição aceita pode consumir duas ou três transações de quota, além das leituras de negócio. Quotas compartilhadas por IP podem afetar NAT/redes compartilhadas; quotas por token/IP podem ser contornadas por rede distribuída. Contenção de documento pode resultar em 503 temporário após retries do Firestore. Não há garantia contra DDoS, ataque distribuído ou limite máximo de custos. Proteção de borda é requisito operacional separado, ainda não implementado/provado.

O contador recebe expiresAt em Date, após dois dias, e o algoritmo continua válido sem exclusão automática. **TTL não foi configurado nem publicado.** Antes de ativação real, autorizar e comprovar TTL/retenção/custo; sem TTL ou rotina aprovada, documentos antigos permanecem. Os contadores antigos do CRM continuam como estavam, sem migração de hashes/retenção.

## Respostas e interfaces

429 inclui Retry-After calculado; JSON mantém no-store. Falha do limitador retorna 503, nunca sucesso de assinatura. A API antiga continua sem criação/assinatura avulsa; este ajuste não a reabre. O helper de imagem PNG não mudou.

Bodies passam por leitura limitada em bytes, com cancelamento do stream ao exceder o teto. Content-Length serve apenas para recusa antecipada e não substitui a contagem real. Tamanhos: orçamento 64.000 bytes, compartilhamento 150.000, promissória/comprovante 650.000. O limite da plataforma antes da função continua dependendo do provedor. O teto em bytes pode recusar texto multibyte que cabia no antigo teto de caracteres; é uma restrição intencional aprovada.

`public/public-access-wait.mjs` mantém espera apenas por caminho de endpoint, sem token/body, e respeita Retry-After numérico ou HTTP-date, com fallback de 60 segundos e máximo de um dia. Durante espera não envia novas requisições; não faz resend automático de assinatura/entrega/contato. A tentativa continua sob controle do usuário, com payload original preservado. A checagem periódica do pagamento continua a cada 15 segundos quando visível; durante a espera ela falha localmente sem fetch e informa a mensagem. Não há limpeza do desenho no tratamento de erro. O caminho público de comprovante usa o helper por import dinâmico no build, sem alterar o registro autenticado de entrega.

Sem alteração nas fórmulas de preço, cópia comercial, campos de PDF ou lógica da fila offline. Webhooks não receberam esse limitador: precisam de política própria que preserve reentrega e reconciliação. Outros handlers autenticados continuam pendência separada de A3.

## Validação e limites da evidência

Build completo em cópia isolada, `CONTEXT=deploy-preview`, comando de netlify.toml. Suíte final: **218/218 arquivos**, zero falhas. Direcionados: **66/66 casos**, zero falhas/omissões. O contador amplo é por arquivo e não representa todos os casos internos; arquivos de emulador contêm cenários explicitamente omitidos sem configuração. Testes finais e hashes dos 18 arquivos de código/testes alterados constam no pacote. Testes locais simulam Firestore/Auth e exercitam handlers reais com substituição apenas de dependências externas. Não houve chamada a Firebase/Netlify/provedor real.

Cobertura nova: concorrência na última vaga com banco simulado, reposição e relógio retrocedido, IPv6 canônico/mapeado, configuração/IP/família inválidos, falha de armazenamento, contador malformado, separação de famílias/tokens, privacidade dos dados, limite de bytes/stream, Retry-After, nenhum resend automático, handler real de compartilhamento excedido, handler real da promissória com assinatura única apesar de retry/429, polling independente da assinatura, token inexistente sem bucket individual, quota diária de orçamento e reenvio idempotente.

Uma fixture de segurança de documento público foi atualizada para injetar o novo helper real de espera ao executar a interface sem imports no JSDOM. A falha inicial e a correção ficam registradas, sem reduzir a verificação de escape de dados. Não confundir a execução parcial sem JSDOM (cenários omitidos) com a execução final completa com JSDOM.

Teste de regras/transações reais foi escrito em `tests/public-rate-rules-emulator.test.mjs`, mas **não executado**: ambiente recusou abrir socket do emulador (`java.net.SocketException: Operation not permitted`). Há log da tentativa. Sem dependências/host do emulador, esse cenário fica explicitamente skipped. Isso não é prova de concorrência no Firestore real, TTL ou permissões publicadas. Não foi pedido acesso ao ambiente real como alternativa.

A3 continua parcial: prova hospedada de IP/header/borda, IAM, contadores/TTL/custo, execução do novo teste em emulador, limites dos handlers autenticados/webhooks, espelhamento de console, versões antigas e negativos amplos permanecem pendentes. Revisão local do Muse e aprovação expressa de Lorenzo antes de integrar/publicar/ativar.


### Comandos executados na cópia construída

```sh
SM_SELECT_JSDOM=/workspace/.test-deps/crm-history/node_modules/jsdom/lib/api.js npm test
SM_SELECT_JSDOM=/workspace/.test-deps/crm-history/node_modules/jsdom/lib/api.js node --test --test-isolation=none tests/public-rate-limit.test.mjs tests/public-promissoria-rate.test.mjs tests/shared-document-handler.test.mjs tests/assinatura-entrega.test.mjs tests/public-quote.test.mjs tests/public-document-security.test.mjs tests/delivery-receipt.test.mjs tests/session-revocation.test.mjs tests/session-control-handlers.test.mjs
```

Node v24.19.0 e JSDOM externo já instalado. Instalação limpa/dependências de teste/CI continuam pendência de A7; este pacote não transforma testes simulados em prova do hospedado. A alteração final de Retry-After em relógio retrocedido foi revalidada na suíte inteira e no teste que espera sete segundos, incluindo um segundo de diferença entre relógios.
