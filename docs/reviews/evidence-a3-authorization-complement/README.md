# Evidências — matriz complementar A.1/A.2 e entrega

Base GitHub `df9ca61af5cf888d85d9064e20a6d589b7809514`, árvore `e4634bf19009b06ef0e419f96e21ba330f85e340`. Branch `chatgpt/auditoria-a3`. O candidato é o commit que contém o manifesto; o SHA exato é informado após criá-lo.

Leia `../pr12-a3-authorization-complement.md` e `../pr12-a3-decisoes-lorenzo.md`. As duas decisões expressas foram registradas: SDK direto aceito temporariamente e recuperação atual de token de comprovante assinado mantida para orders.read. Não houve correção de runtime, regra, UI ou variável remota.

## Resultados

- Complemento: 7 handlers, 32 modelos, 197 negativas de papel/empresa, 51 controles permitidos e 14 negativas de login/marco. **272/272**, incluindo dez agregadores com verificações adicionais.
- Inventário cumulativo: 36 handlers privados, 136 modelos, 835 negativas de papel/empresa; três endpoints públicos/provedor fora do modelo de funcionário.
- Suíte ampla final: **233 arquivos** aprovados. Direcionados finais: **1.074 testes** incluindo agregadores/subtestes. Falhas finais zero.
- Código original de autorização/negócio; transporte Auth/IAM/fingerprint/Mercado Pago e banco simulados. Não é prova independente do Muse nem de produção.

As negativas exigem zero tentativas de escrita (até as abortadas), zero commits e zero efeitos no Auth administrativo/provedor. O teste de convite diferencia leitura de configuração autorizada pelo token/e-mail de leitura de dados de negócio de outra empresa. O contrato de recuperação de recibo permite gravações auxiliares de token para um pedido já assinado, conforme decisão de Lorenzo; não é tratado como requisição negada.

## Reprodução

Faça o build em cópia descartável para não sobrescrever o HTML-base:

```sh
CONTEXT=deploy-preview bash -c "$(python -c 'import tomllib; print(tomllib.load(open("netlify.toml","rb"))["build"]["command"])')"
SM_SELECT_JSDOM=<caminho-local-jsdom>/lib/api.js npm test
node --test --test-isolation=none tests/authorization-a1-a2-matrix.test.mjs
SM_SELECT_JSDOM=<caminho-local-jsdom>/lib/api.js node --test --test-isolation=none \
  tests/authorization-a1-a2-matrix.test.mjs tests/authorization-role-matrix.test.mjs \
  tests/company-contract.test.mjs tests/company-checkout.test.mjs \
  tests/company-session.test.mjs tests/employees.test.mjs \
  tests/session-control-handlers.test.mjs tests/session-control.test.mjs \
  tests/live-payments.test.mjs tests/offline-dispatch-rate.test.mjs \
  tests/offline-stock-endpoint.test.mjs tests/delivery-receipt.test.mjs \
  tests/assinatura-entrega.test.mjs
node scripts/audit-authorization-coverage.mjs
```

Substitua `<...>`. Node 24.19.0 e JSDOM local externo foram usados. A matriz nova não precisa de JSDOM/Firebase/emulador reais. A instalação limpa/CI é pendência A7, não uma execução alegada aqui. O gerador é somente leitura; deve produzir coverage.json no commit candidato.

## Integridade e limites

Os quatro arquivos novos/alterados de teste/fixture foram comparados byte a byte com a cópia construída/testada. Nenhuma alteração de runtime, configuração de produto, regra ou interface. Fingerprint bbce6dc7…9979a inalterado; regras publicadas seguem SEM EVIDÊNCIA. Nenhum emulador foi reexecutado nesta etapa.

O fixture semeia um recibo já assinado com imagem-placeholder sintética; não se afirma validação PNG nesse teste. A criptografia de token usa as funções existentes com chave/IV exclusivamente sintéticos de fixture. Flags de pagamento/revogação são temporárias no processo local, com transporte falso, restauradas ao final; não são ativação no Netlify. Não há chave privada, token real ou conta de serviço real no pacote.

O log inicial de três falhas é preservado em initial-fixture-failures.log: uma asserção de leitura de configuração do convite e a classe do erro do mock de fingerprint, mais um agregador. Foram corrigidos no teste sem alterar runtime nem relaxar asserções de escrita. Logs finais são build-preview, full-preview, targeted-preview e matrix-source.

manifest.json contém caminho relativo à raiz, tamanho e SHA-256; não inclui a si próprio. O diff do GitHub contra a base é o patch. Manifestos anteriores pertencem aos seus commits originais. As fontes de teste novas dependem da base auditada, sem a integrar na main ou na PR 12.

O recorte local solicitado está coberto. A3 continua pendente das provas operacionais/hospedadas: Auth/IAM reais, regras/índices publicados, cliente/navegador e borda, reentrega do provedor antes de ativar quota, TTL/custo, console Auth e deploys antigos. Nada publicado, mesclado ou ativado; piloto continua dependendo de aprovação de Lorenzo.
