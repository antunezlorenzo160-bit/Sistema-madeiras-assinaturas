# A6 — saídas HTML e proposta de CSP

Dados cadastrados podiam entrar como marcação em descrições de peças, previsões de entrega antigas, consulta vazia da espécie e alguns identificadores de ações. Este lote escapa esses valores na saída e move os identificadores restantes para `data-*`. Os cálculos, preços, persistência, autorizações e operações de estoque não foram alterados. A cópia comercial conserva seus produtores, valores e ações; somente o `value` de percentual recebe escape HTML.

Base remota: `23822a2d96b64c64f18f053879689152a6ea0714`, branch `chatgpt/auditoria-a3`. O checkout local tinha SHA de metadados diferente (`ca5c33f`), mas a mesma árvore `a59b7e4df9a914dd03c4866af4cbf20da4e69173`. O novo commit remoto usa o pai remoto correto e a árvore local testada. Não foi criado PR, feito merge, deploy ou ativação. Main e PR 12 continuam fora deste lote.

## Inventário e contrato da revisão

`scripts/audit-html-security.mjs` usa Acorn sobre todos os scripts do HTML compilado, incluindo o TEMPLATE decodificado. Não conta menções em comentários ou strings. Inclui escritas em `innerHTML` (inclusive `+=`), `outerHTML`, `srcdoc`, `insertAdjacentHTML`, `createContextualFragment` e `document/doc.write`. `store.write` é armazenamento e não entra como DOM. Não encontramos `outerHTML=` nem `createContextualFragment` neste artefato.

| Artefato | innerHTML | insertAdjacentHTML | srcdoc | document.write | Total |
|---|---:|---:|---:|---:|---:|
| Prévia | 152 | 2 | 2 | 1 | 157 |
| Produção | 146 | 2 | 2 | 1 | 151 |

A contagem não caiu: as correções são nas expressões e nos produtores, mantendo a marcação necessária para tabelas, documentos e ícones. A diferença entre prévia/produção já existe no build e foi revisada separadamente; não se transporta a revisão cegamente entre variantes.

`pr12-a6-sink-review.json` contém classificação manual, origem, justificativa, produtores relevantes e SHA-256 de cada expressão (157 da prévia e 3 expressões adicionais diferentes em produção). Classes: `fixed`, `escaped-output`, `typed-output`, `reviewed-markup`, `dom-serialization`. `typed-output` significa dados convertidos por Number/formatadores, ou contadores/enums locais, não uma autorização para interpolar qualquer string numérica. `reviewed-markup` significa produtor local rastreado, não HTML livre aceito do banco. Exemplos: cabeçalho empresarial escapa nome/endereço e restringe logo raster base64; documentos de pedido/carga escapam campos livres e IDs; estoque agrega quantidades numericamente.

O SHA do HTML inteiro também está fixado em `pr12-a6-artifacts.json`: mudança em produtor, helper ou script exige nova revisão, mesmo que a expressão final `host.innerHTML=html` permaneça igual. Fonte novo/desconhecido faz o inventário falhar como PENDING. Não é análise automática de taint nem prova matemática de ausência de XSS. A conclusão da inspeção é: **nenhuma saída dinâmica sem tratamento identificada no recorte integral deste HTML**, sujeita à revisão independente do Muse.

Superfícies externas conferidas separadamente: `public/toras.mjs` monta formulário literal; `public/assinar-promissoria/app.mjs` usa o produtor `promissoriaSheet`; `public/promissoria-document.mjs` gera a impressão a partir desse DOM. As outras telas públicas examinadas usam criação de DOM/textContent em vez de novos sinks HTML. O inventário lexical complementar está nas evidências; não constitui análise completa do backend nem de dependências externas/Firebase.

## Correções por contexto

- `scripts/xss-output-contexts-build.mjs`, executado no fim do build da interface em prévia e produção, escapa descrições de produto/bitola no estoque e nas peças da carga, espécie na consulta vazia da calculadora, quantidades textuais, datas e vencimento do serviço de toras, referências/rótulos de serviço, parcelas do recebimento e campos de histórico de compras de toras. Prefixos de formulários derivados de IDs salvos também são escapados.
- O resumo por unidade tinha um `onclick` construído por concatenação, que não era encontrado pela transformação anterior de templates. Agora usa `data-html-unit-ids` escapado e handler estático.
- `ui/planed-stock.js` tinha escape HTML de ID dentro de uma string JavaScript. Agora usa `data-planed-entry-id` e `data-planed-stock`, preservando os argumentos originais do clique.
- `public/promissoria-document.mjs` escapa também o número e a quantidade de parcelas. Os demais campos já eram escapados; logo continua restrito a raster base64.
- As âncoras do build validam as ocorrências esperadas e distinguem a previsão do pedido na prévia e na produção. Alteração inesperada interrompe o build; não existe sanitização geral de HTML que apague tabelas ou ações legítimas.

Não foram alterados: funções Netlify, regras/índices Firebase, filas, contadores/quota, decisões do A3, formatação de preços, funções de original/cópia, service worker ou configurações Netlify.

## Testes e resultado

Build completo executado em cópias isoladas, com `CONTEXT=deploy-preview` e `CONTEXT=production`; ambos passaram. Os artefatos gerados não substituem o HTML-base versionado.

- Suíte de prévia no candidato final: **235/235 arquivos**, fail 0, skipped 0.
- Verificação direcionada em produção: **69/69 testes**, fail 0, skipped 0: 66 cenários de dados, 1 contrato do build e 2 de inventário.
- Payloads: `<script>`, `onerror`, quebra de aspas de JS, quebra de atributos, fechamento de textarea/SVG e nome normal com acentos/ampersand/aspas. Cobrem cliente, telefone/endereço/observação, produto/bitola, datas/vencimento, IDs, parcelas, histórico de toras e chaves de SVG.
- Os renderizadores reais são extraídos do HTML construído; os testes conferem texto literal, ausência de nós/atributos injetados e os argumentos de cliques. Dependências de domínio são simuladas; não há banco real. JSDOM usa `outside-only`: não afirmamos execução automática de scripts por JSDOM; verificamos a ausência estrutural e acionamos os handlers legítimos. Chromium complementa a prova de execução.
- Regressões existentes de documentos, cópia comercial, estoque, produção e promissórias passaram na suíte; não foram enfraquecidas ou removidas.

Logs iniciais estão preservados: fixtures DOM faltavam globals e usavam `tr` dentro de `div`; corrigidos com globals de teste e `tbody` válido. O build inicialmente detectou que a produção tem texto de data diferente e foi corrigido com âncora específica. Uma data condicional adicional do serviço de toras foi encontrada na revisão final; foi escapada, recebeu teste e a suíte completa foi reexecutada. Os resultados finais se referem às execuções após essas correções de fixture e de build.

Acorn 8.19.2, JSDOM 26.1.0 e Playwright Core 1.62.1 declarados como devDependencies. Nesta execução foram usadas as instalações locais existentes via `SM_AUDIT_ACORN`, `SM_SELECT_JSDOM` e `SM_AUDIT_PLAYWRIGHT`; não foi provada instalação limpa/CI/lockfile nesta etapa. A7 continua separado.

## CSP proposta, não ativada

`docs/security/csp-report-only-proposal.json` **não é consumido** pelo build nem pelo Netlify. `public/_headers` e `netlify.toml` não mudaram. Report-only precisa de cabeçalho HTTP; não foi colocado meta CSP que finja aplicar report-only.

Duas propostas explícitas:

1. **Compatibilidade:** origens do próprio site, SDK em `www.gstatic.com`, conexões Google de Auth/Firestore/instalação, imagens raster/data/blob, frames próprios, worker próprio. Mantém `unsafe-inline` para scripts/eventos/estilos legados. **Não é barreira eficaz contra XSS inline**; apenas proposta inicial de inventário de origens.
2. **Diagnóstico de migração:** remove permissão inline de scripts/eventos/estilos, sempre em report-only no ensaio. Mede o que uma política futura restritiva quebraria. Para a restrição real: migrar eventos para listeners, resolver scripts inline via hash/nonce compatível com iframe/prints e revisar estilos dinâmicos antes de aprovar aplicação.

Não há fonte remota de fontes/CDNs além do SDK no HTML principal examinado; namespaces SVG/OpenXML não são downloads. Origem de navegação WhatsApp não é origem de script. Redirecionamentos reais de pagamento/Firebase e eventuais recursos carregados pelo SDK ainda precisam ser observados em ambiente isolado hospedado. Política final das páginas públicas deve preservar suas restrições já existentes de enquadramento.

### Medição local em Chromium

`scripts/measure-csp-local.mjs` serve somente em loopback e aplica os cabeçalhos **Report-Only** às respostas locais. Requisições externas do browser são bloqueadas; não faz login, pagamentos nem chamadas reais ao Firebase. Usa dados sintéticos e produtores reais de estoque aplainado/formulários de pagamento.

Chromium **154.0.8037.57**, artefato final da prévia com hash do manifesto:

- 2 execuções, compatibilidade e diagnóstico; ambas executam os scripts e cliques legítimos; nenhum payload executa, nenhum elemento/atributo ativo aparece, IDs chegam intactos.
- Compatibilidade: **0 relatórios no recorte observado**.
- Diagnóstico: **11 relatórios**: 3 na fixture (script, evento e estilo inline); 8 no login real local (6 scripts, 1 bloco de estilo e 1 atributo style). Todos com disposição `report`, sem bloquear a interface.
- Inventário estático da prévia: 7 scripts externos à interface, 34 scripts no app, 320 blocos de estilo, 275 atributos de eventos nos tipos enumerados. Contagens estáticas não são número de violações executadas: o navegador pode agrupar relatórios e o app autenticado completo não foi aberto.
- Primeira tentativa do servidor local falhou com `listen EPERM`; a execução com permissão adicional de rede passou. Log final preservado; a primeira falha de loopback está identificada como registro narrativo, pois seu log bruto foi sobrescrito pela segunda execução.

**SEM EVIDÊNCIA hospedada**: headers reais, login Auth/IAM, todos os fluxos autenticados, emissão/retorno Mercado Pago, impressão completa em aparelho, offline/SW e navegação real mobile. Não fechamos esses pontos com o ensaio local. CSP restritiva continua dependendo de aprovação e validação próprias.

Não foi escolhido coletor de relatórios de produção. Mesmo sem `report-sample`, relatórios podem conter URL do documento e tokens; ativação futura exige redigir URLs/tokens antes de armazenar, limitar corpo/retenção e definir custos. Nenhuma telemetria foi enviada a terceiros.

## Evidências e reprodução

Pasta: `docs/reviews/evidence-a6-xss-csp/`. Manifesto cobre fontes alteradas, relatório, inventários, patch e logs. Os hashes dos dois HTMLs estão no resumo do artefato; os HTMLs de 5 MB não são duplicados no Git. O Muse pode conferir fontes e patch direto no commit da branch de auditoria.

Após instalar as dependências e Chromium, executar o build **numa cópia isolada** (o build modifica seus arquivos de saída):

```sh
CONTEXT=deploy-preview sh -c '<comando build.command de netlify.toml>'
node scripts/audit-html-security.mjs public/index.html
node --test tests/*.test.mjs
node --test --test-isolation=none tests/xss-output-contexts.test.mjs tests/html-security-inventory.test.mjs
SM_AUDIT_CHROMIUM=/usr/bin/chromium node scripts/measure-csp-local.mjs public review/a6-csp-local
```

Para produção, partir novamente do HTML-base e executar com `CONTEXT=production`; a compilação de prévia já pronta não é uma entrada válida para trocar de contexto. Comandos exatos usados nesta execução estão em `commands.txt` das evidências.

A6 está pronto para auditoria do código/inventário e da medição local; não constitui aprovação de publicação. Critério de fechamento hospedado permanece pendente caso Lorenzo/Muse exijam prova do app completo sob CSP report-only no ambiente isolado.
