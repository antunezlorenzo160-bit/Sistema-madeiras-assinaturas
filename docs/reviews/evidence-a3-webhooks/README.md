# Evidências locais — A3 webhooks e inventário

Repositório: `antunezlorenzo160-bit/Sistema-madeiras-assinaturas`.
Base: `100d8d0ac628f26e1691464cbbde085ad24e1c6d`. Candidato: o commit nesta branch que contém este manifesto. O SHA exato será informado após o commit, sem inventar uma referência circular dentro dele.

## Leitura do Muse

1. Conferir o diff do candidato contra a base e o `manifest.json` (caminhos relativos à raiz do repositório; tamanho e SHA-256; manifesto não inclui a si próprio).
2. Ler `../pr12-a3-webhooks-policy.md`, `../pr12-a3-handler-decisions.md` e o JSON do inventário. Famílias propostas dos demais handlers **não foram implementadas**. A3 permanece parcial.
3. Conferir logs e `execution-summary.json`. São resultados locais relatados e preservados, não execução independente do Muse ou prova do hospedado.

Resultado: build aprovado; 228 arquivos da suíte ampla; 496 testes direcionados incluindo subtestes; 10 no emulador incluindo agregadores e subtestes; falhas zero. Os 414 negativos de autenticação abrangem 35 handlers e 138 combinações de método/ação, com Auth injetado. Não equivalem à matriz completa de autorização por papel/área/empresa.

Os `PERMISSION_DENIED` no log do emulador são negações esperadas, verificadas com `assertFails`. Nenhum projeto real foi acessado. Não houve implantação de regras, Netlify, merge ou ativação. Main e PR 12 não fazem parte do diff. Revisar o commit exato antes de qualquer aprovação.

## Comandos executados

O build foi executado em cópia descartável contendo HEAD mais os arquivos alterados, sem sobrescrever o HTML-base versionado. Os arquivos de runtime e testes desta alteração foram comparados byte a byte com essa cópia após os testes.

```sh
CONTEXT=deploy-preview bash -c "$(python -c 'import tomllib; print(tomllib.load(open("netlify.toml","rb"))["build"]["command"])')"
SM_SELECT_JSDOM=<caminho-local-jsdom>/lib/api.js npm test
SM_SELECT_JSDOM=<caminho-local-jsdom>/lib/api.js node --test --test-isolation=none \
  tests/a3-handler-auth-negative.test.mjs \
  tests/payment-webhook-rate.test.mjs tests/payment-webhook-handlers.test.mjs \
  tests/payment-confirmation.test.mjs tests/live-payments.test.mjs \
  tests/authenticated-rate-limit.test.mjs tests/authenticated-rate-handlers.test.mjs \
  tests/public-rate-limit.test.mjs tests/crm-sharing-authorization.test.mjs
SM_FIRESTORE_EMULATOR_JAR=<jar-local-v1.19.8> \
SM_FIRESTORE_TEST_DEPS=<diretorio-local-das-dependencias-de-teste> \
SM_WEBHOOK_AUDIT_LOG_DIR=<diretorio-local-para-logs> \
python scripts/test-payment-webhook-emulators.py
```

Os trechos `<...>` são caminhos a substituir, não comandos literais para copiar sem ajuste. Node 24.19.0 e Java 21.0.12.1 usados. Dependências de emulador e JSDOM foram fornecidas fora do repositório; versões registradas no resumo. Não se afirma instalação limpa/CI reproduzível sem preparar essas dependências. Esse ponto A7 continua pendente.

O script de emulador só inicia localhost:8180, usa projetos `demo-*` e encerra o processo no final. A reexecução registrada nos logs usou esse script versionado, além da execução inicial equivalente. Testes do provedor usam dados/segredos sintéticos.

## Limites da evidência

SEM EVIDÊNCIA: provedor real reentregando 503, respeito a Retry-After, renovação da assinatura temporal na reentrega, IAM real, regras publicadas, TTL/custo e execução hospedada. Não ligar a proteção com base apenas nestes logs. SDK direto permanece como estava, aguardando decisão de Lorenzo.

Os logs completos da execução inicial de desenvolvimento ficaram fora deste commit; não houve falhas nesses testes iniciais. Os logs anexados correspondem à rodada final do código entregue. Não foi anexado HTML gerado: nenhum ajuste de tela faz parte desta alteração.
