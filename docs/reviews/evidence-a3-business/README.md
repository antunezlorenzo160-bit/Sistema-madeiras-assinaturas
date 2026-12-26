# Evidências — quotas dos 29 handlers

Base: `82bc3bcf88c5f83020e4e3c38eb4f0ee12e01fdf`. Branch: `chatgpt/auditoria-a3`. Candidato: o commit que contém este manifesto; o SHA exato é informado depois de criado o commit.

Leia `../pr12-a3-business-rates.md`, `config/business-rate-policy.json` e os pontos de chamada nos 29 handlers. São 139 famílias; proteção **desligada por padrão**. A3 permanece parcial. Nada publicado, mesclado ou ativado; main e PR 12 fora do diff.

Resultados locais preservados: build aprovado, 231 arquivos na suíte ampla, 634 testes direcionados incluindo agregadores/subtestes, 13 no emulador incluindo agregadores/subtestes; falhas zero. Não são execução independente do Muse nem prova hospedada. O reporter da suíte ampla conta arquivos; os emuladores foram executados separadamente.

## Reprodução

Execute o build em uma cópia descartável do commit para não sobrescrever o HTML-base versionado:

```sh
CONTEXT=deploy-preview bash -c "$(python -c 'import tomllib; print(tomllib.load(open("netlify.toml","rb"))["build"]["command"])')"
SM_SELECT_JSDOM=<caminho-local-jsdom>/lib/api.js npm test
SM_SELECT_JSDOM=<caminho-local-jsdom>/lib/api.js node --test --test-isolation=none \
  tests/business-rate-limit.test.mjs tests/business-rate-handlers.test.mjs \
  tests/a3-handler-auth-negative.test.mjs tests/company-price-policy.test.mjs \
  tests/budget-active.test.mjs tests/authenticated-rate-limit.test.mjs \
  tests/authenticated-rate-handlers.test.mjs tests/public-rate-limit.test.mjs \
  tests/shared-document-handler.test.mjs tests/crm-sharing-authorization.test.mjs \
  tests/payment-webhook-rate.test.mjs tests/payment-webhook-handlers.test.mjs \
  tests/session-control-handlers.test.mjs
SM_FIRESTORE_EMULATOR_JAR=<jar-local-v1.19.8> \
SM_FIRESTORE_TEST_DEPS=<diretorio-local-de-dependencias> \
SM_BUSINESS_AUDIT_LOG_DIR=<diretorio-local-para-logs> \
python scripts/test-business-rate-emulators.py
```

Substitua os caminhos `<...>`; não são comandos prontos para copiar literalmente. Node 24.19.0, Java 21.0.12.1 e emulador Firestore 1.19.8 usados. Dependências de teste continuam externas à instalação principal: JSDOM e o conjunto com @firebase/rules-unit-testing 4.0.1, firebase 11.10.0 e @google-cloud/firestore 7.11.0. Não se afirma CI/instalação limpa sem preparar essas dependências (A7 pendente).

O emulador usa localhost:8180 e projetos demo-*. Os erros PERMISSION_DENIED no log são negações esperadas com assertFails. Auth, verificação de regras/IAM e Mercado Pago são simulados nos testes; nenhuma empresa real foi usada. O script encerra o emulador ao terminar.

Os arquivos de runtime, configuração, testes e runner foram comparados byte a byte com a cópia construída/testada. As regras e o espelho não mudaram. Os dois testes VM/Function antigos receberam os helpers reais como dependências; as asserções foram mantidas.

## Integridade e limites

`manifest.json` lista caminhos relativos à raiz, tamanho e SHA-256; não inclui a si próprio. O diff do GitHub contra a base é o patch desta etapa. Os manifestos das etapas anteriores descrevem seus commits originais; devem ser conferidos nesses commits, não usados como manifesto do candidato atual.

Os logs finais são integrais (incluindo espaços finais emitidos pelo SDK). As execuções iniciais de desenvolvimento passaram e ficaram fora deste pacote; a tentativa interrompida antes de iniciar o emulador não foi contada como prova. A rodada final posterior consta em emulator-tests.log.

SEM EVIDÊNCIA: ambiente hospedado, IAM/Auth reais, regras publicadas, TTL/custo, comportamento de todos os chamadores do navegador em 429 e matriz completa de autorização por papel/área/empresa. SDK direto não mudou. Ativação, publicação e merge continuam dependendo de Lorenzo.
