# PR 12 — documentos públicos e link de cobrança

Base: 8ef2b08. Branch: `chatgpt/seguranca-assinatura-regras`.

## Leitura e achados

- A página `public/documento-compartilhado/app.mjs` monta os campos com criação de elementos e `textContent`. Os campos testados não exigiram mudança de produção.
- `public/promissoria-document.mjs` escapa os textos exibidos e limita a logomarca a data URLs de imagens JPEG/PNG/WebP em base64. Os campos testados não exigiram mudança no gerador.
- O servidor de promissórias já valida o endereço de cobrança como URL HTTPS sem usuário/senha e com hostname contendo ponto.
- A página pública da promissória verificava somente o prefixo `https://`. Acrescentamos `public/payment-link-url.mjs` para aplicar no navegador a mesma política do servidor e usar a URL normalizada. Isso é defesa adicional para respostas/registros antigos; a leitura não demonstrou uma falha na validação atual de criação no servidor.
- Quando o endereço é inválido ou a nota já está paga, o botão continua oculto e sem `href`. Endereços válidos preservam o fluxo de pagamento existente.
- Os cabeçalhos versionados das duas páginas incluem `no-store`, `no-referrer`, `DENY` e `nosniff`. Não foi feita consulta à configuração efetivamente publicada.

Não alteramos valores, parcelas, créditos, geração da promissória, consentimento ou assinatura, regras de cobrança, destinos de pagamento cadastrados, validade dos links ou o servidor.

## Validação

31 testes passaram, sem skips:

    SM_SELECT_JSDOM=/workspace/.test-deps/crm-history/node_modules/jsdom/lib/api.js node --test --test-isolation=none tests/public-document-security.test.mjs tests/promissoria-credit-display.test.mjs tests/promissoria-parcelas.test.mjs tests/shared-document-product-totals.test.mjs tests/shared-document-packets.test.mjs tests/credit-document-summary.test.mjs tests/budget-extras.test.mjs

Os testes novos exercitam:

- URLs executáveis, HTTP, relativas, malformadas, com credenciais e acima do limite; preservação de HTTPS válido.
- O renderer real da página da promissória, inclusive remoção do `href` anterior e bloqueio de pagamento de nota paga.
- O app público de documento compartilhado com resposta simulada contendo marcação maliciosa em cliente, produto, medidas, serviços, acertos e totais. Os dados aparecem como texto; não surgem scripts, imagens ou handlers extras.
- O gerador real da promissória com textos contendo marcação e logo inválida, sem modificar o snapshot.

Compilações locais de prévia e produção passaram com 41 scripts de sintaxe válida. Os dois módulos alterados/novos da página pública também passaram por `node --check`. Os testes usam JSDOM e respostas simuladas; não houve teste visual em aparelho físico, acesso a documentos reais ou escrita no Firebase.

## Limites

Este lote cobre os campos e URLs acima. Não certifica todos os geradores de HTML, integridade dos dados de origem, regras publicadas ou toda a API de documentos. A auditoria geral e os testes de concorrência offline permanecem em aberto.

Sem push, alteração da PR 12, merge ou publicação.
