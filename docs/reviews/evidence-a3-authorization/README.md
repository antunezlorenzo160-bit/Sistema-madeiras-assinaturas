# Evidências locais — A3 autorização por papel/área/empresa

Base GitHub `b569f165d77403edd9756e83b1f87901c4551bad`; árvore-base `57b763e7943f278df455bf850fbddace31702c3e`. Branch `chatgpt/auditoria-a3`. O candidato é o commit que contém este manifesto, cujo SHA será informado após a criação.

Leia `../pr12-a3-authorization-matrix.md` e `coverage.json`. Há **638 recusas em 104 modelos nos 29 handlers**, com zero chamadas de escrita e zero commits. Controles positivos são discriminados; não se afirma uma matriz universal para todas as ações/estados. O inventário cobre os 39 endpoints e aponta os dez sem novos cenários nesta etapa, distinguindo autenticação de usuário, token público e webhook.

Resultados finais: build aprovado, 232 arquivos na suíte ampla, 843 testes direcionados incluindo agregadores/subtestes; a suíte nova sozinha tem 700. Falhas finais zero. Nenhum runtime, regra, interface ou flag foi alterado. Nenhuma publicação, merge ou ativação; SDK direto não mudou. A3 permanece parcial.

## Reprodução

Execute o build em cópia descartável do commit para preservar o HTML-base versionado:

```sh
CONTEXT=deploy-preview bash -c "$(python -c 'import tomllib; print(tomllib.load(open("netlify.toml","rb"))["build"]["command"])')"
SM_SELECT_JSDOM=<caminho-local-jsdom>/lib/api.js npm test
node --test --test-isolation=none tests/authorization-role-matrix.test.mjs
SM_SELECT_JSDOM=<caminho-local-jsdom>/lib/api.js node --test --test-isolation=none \
  tests/authorization-role-matrix.test.mjs tests/crm-sharing-authorization.test.mjs \
  tests/company-finance.test.mjs tests/employee-shared-production.test.mjs \
  tests/company-price-policy.test.mjs tests/stock-purchase.test.mjs \
  tests/customer-credit.test.mjs tests/material-returns.test.mjs \
  tests/company-session.test.mjs tests/shared-document-handler.test.mjs \
  tests/purchase-payments.test.mjs tests/sale-receipts.test.mjs \
  tests/order-document.test.mjs tests/bootstrap-plan-ui.test.mjs
node scripts/audit-authorization-coverage.mjs
```

Substitua o caminho `<...>`. Node 24.19.0 e JSDOM local externo foram usados. A suíte nova em si não depende de JSDOM, Firebase real nem emulador. A instalação limpa/CI continua pendente no A7. O gerador imprime JSON somente leitura; sua saída deve coincidir com coverage.json no commit exato.

## O que é real e o que é simulado

Auth compartilhado (parser, checkRevoked solicitado, marco e realm/vínculo), dispatchers e funções de autorização/negócio são os fontes originais. Transporte Firebase Admin/Auth, verificação de fingerprint hospedado e banco são simulados. A variável de conta de serviço no teste contém só o identificador público de projeto exigido pelo código; cert/getFirestore são substituídos, sem chave privada ou conexão real. O verificador sintético não prova criptografia/revogação de token no provedor.

O fixture rastreia até chamadas de escrita abortadas; cada negação exige mapa intacto e zero tentativas de escrita. Recusas B→A também exigem ausência de leitura de documentos de A. Os dois casos de mismatch com HTTP 400 só são aceitos após o corpo idêntico funcionar para o dono A com 200. Rede externa é proibida na matriz.

Os quatro arquivos novos de teste/fixture foram comparados byte a byte com a cópia construída/testada. O inventário e o relatório não afetam runtime. Regras e fingerprint continuam inalterados; publicado segue SEM EVIDÊNCIA. Não houve reexecução de emulador nesta etapa.

## Resultados intermediários preservados

- initial-matrix-failures.log: 5 casos com expectativas/fixtures incorretas e 2 agregadores falhos. O relatório explica os códigos de tenant mismatch e a dependência clients.read; não houve alteração de runtime.
- html-base-targeted-failure.log: 1 falha na asserção de listeners de iframe ao executar o HTML-base em vez do gerado. O arquivo construído passou; não se alterou a asserção.
- Logs finais: build-preview, full-preview, targeted-preview e matrix-source. Não são execução independente do Muse.

`manifest.json` lista caminho relativo à raiz, tamanho e SHA-256; não inclui a si próprio. O diff do candidato contra a base é o patch. Manifestos antigos pertencem aos seus commits originais, não à revisão corrente.

As lacunas constam em coverage.json e no relatório. Auth/IAM reais, publicação de regras, hospedado, UI em 429 e restante operacional não foram provados. Main e PR 12 seguem separadas, sem autorização de publicação por estes resultados.
