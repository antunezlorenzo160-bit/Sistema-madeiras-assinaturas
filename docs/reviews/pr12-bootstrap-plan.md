# A3 — Bootstrap, plano e segurança após vencimento

Implementação local da política aprovada por Lorenzo. Base: `6a8665c7a2f252dbc6fc42bc3e1e94ab576fb996`, branch `chatgpt/seguranca-assinatura-regras`. Sem push, merge, deploy, alteração de IAM ou escrita no Firebase real. Este documento complementa a etapa 2 de revogação: a exigência de escrita continua em `sessions.sync`, mas `sessions.revoke` passa a admitir a exceção de redução descrita abaixo.

## Comportamento

- Prazos preservados: plano pago tem 5 dias de tolerância e mais 30 de consulta; no fim de +35 dias fica em configurações. Teste gratuito termina diretamente em configurações. Controle ausente/desabilitado mantém o comportamento legado; política habilitada inválida falha fechada para operação. Nenhuma fórmula, preço, período ou integração de pagamento foi alterado.
- `company-session`: identidade/empresa derivadas do vínculo, papel efetivo e projeção limitada de campos de membro, acrescidos de capacidades por fase. Não devolve equipe, convites, documentos ou campos administrativos arbitrários. Capacidades de responsável também exigem e-mail confirmado; as capacidades de leitura/escrita representam a janela do plano, não dispensam permissão de área.
- `company-access`: verifica separadamente suspensão administrativa no cadastro privado da plataforma. Suspensão não vira vencimento e não é removida por renovar. O helper mantém a política legada quando não há documento de plano/cadastro privado; não cria empresa ou vencimento retroativo.
- `company-price-policy GET`: leitura vigente e área dependente (`calculator`, `budgets`, `orders`, `catalog`, `stock` ou `loads`). Calculadora não exige abrir Catálogo. Produção isolada e configurações são recusadas. Resposta inclui empresa derivada no servidor. POST conserva responsável, escrita e revisão transacional.
- Equipe: lista completa disponível ao responsável durante a janela de leitura. No fim dela, retorna apenas UID, nome, ativo e revisão dos funcionários; não consulta convites nem retorna e-mail/matriz de permissões. O cliente oculta convites/editor quando não há escrita.
- Nova ação `member.block`: responsável autenticado/confirmado, vínculo e empresa ativos; só funcionário da própria empresa, nunca o próprio responsável. Aceita apenas ação/UID/revisão, revalida em transação, preserva permissões e flags de suspensão, altera exclusivamente ativo/revisão/data e registra auditoria. Revisão concorrente recusa com 409. Payload com reativação, empresa ou permissões é recusado.
- `sessions.revoke`: responsável pode encerrar sessões de funcionário mesmo em consulta/configurações; conserva flag `disabled` já aplicada, marco monotônico, escopo, verificação de regras e feature flag desligada por padrão. `sessions.sync` continua exigindo escrita, pois pode remover `disabled`. A administração global continua separada.
- Renovação: contexto contratual existente permanece acessível ao responsável após expiração e continua negando suspensão/vínculo inativo. Um novo teste confirma que pagamento simulado não altera suspensão nem reativa funcionário bloqueado. Não houve chamada a provedor real.
- Interface: configurações por vencimento mostra renovação e segurança ao responsável; funcionário recebe orientação para procurá-lo. Sem consulta inicial de preços para perfil/fase sem autorização. Resposta de preços após mudança de conta/empresa/fase não é aceita. Sem cache válido, falha de consulta bloqueia lançamento dependente da política; falha transitória preserva último cache confirmado. Uma resposta incompleta não substitui a política por padrão desativado. Snapshots salvos são preservados. Modo consulta não recalcula nem enfileira mutações de orçamento/carregamento.
- Marca d'água: consulta remota deixa de acontecer na abertura/foco; fica nos caminhos de PDF/impressão e é evitada em configurações. Fallback local de marca permanece aplicado em falha. Não foram alteradas as rotinas de cópia comercial nem as fórmulas de precificação.

## Arquivos e fronteiras

| Área | Arquivos |
|---|---|
| Contextos | `Netlify/Funtions/lib/company-access.mjs`, `company-session.mjs`, `company-price-access.mjs`, `employees.mjs`, `session-control.mjs` |
| Handlers | `Netlify/Funtions/company-employees.mjs`, `company-price-policy.mjs` |
| Interface | `public/equipe/app.mjs`, `public/equipe/index.html`, `ui/billing-root.js`, `ui/preview-pricing.js`, `scripts/build-watermark-policy.mjs` |
| Testes | novos `tests/bootstrap-plan.test.mjs`, `tests/bootstrap-plan-ui.test.mjs`; atualização de `company-price-policy`, `payment-confirmation`, `linear-reference` |

As regras e o espelho não mudaram. Esta exceção usa APIs administrativas autenticadas com validação de responsável; não abre escrita direta de membro pelo cliente. Fingerprint local permanece `bbce6dc74fdfff5af38125ffd7e5a3114ede7015382b7b5f8ba10accdd89979a`. Publicado: **SEM EVIDÊNCIA**.

## Validação reproduzível

Construção em cópia isolada com `CONTEXT=deploy-preview`, executando exatamente `build.command` de `netlify.toml`. O `public/index.html` versionado continua sendo fonte-base: o HTML final é gerado pelo build.

```sh
# Na cópia já construída:
SM_SELECT_JSDOM=/workspace/.test-deps/crm-history/node_modules/jsdom/lib/api.js npm test
SM_SELECT_JSDOM=/workspace/.test-deps/crm-history/node_modules/jsdom/lib/api.js node --test --test-isolation=none tests/bootstrap-plan.test.mjs tests/bootstrap-plan-ui.test.mjs tests/company-price-policy.test.mjs tests/payment-confirmation.test.mjs tests/session-control.test.mjs tests/linear-reference.test.mjs tests/employees.test.mjs tests/company-contract.test.mjs tests/company-session.test.mjs tests/billing-access.test.mjs
```

JSDOM externo já instalado; Node v24.19.0. Dependências de testes/CI reproduzíveis continuam pendência de A7; não alegamos instalação limpa. Testes de servidor usam banco/Auth simulados; UI usa JSDOM/VM. Nenhum teste deste passo usa conta ou cliente real. Regras não mudaram e emuladores não foram reexecutados neste passo.

Resultados finais: build completo concluído; suíte ampla **215/215 arquivos**, direcionados **94/94 casos**, zero falhas. A suíte ampla usa isolamento por arquivo: seu contador não representa a soma de todos os casos internos. Logs finais anexos no pacote. Houve uma falha inicial na suíte construída: o cenário isolado de prévia linear não fornecia a nova variável de disponibilidade da política. A fixture foi atualizada sem alterar a fórmula. Logs contra HTML-base também contêm falhas de artefato esperado (listener/âncora de build); os resultados válidos do candidato são os obtidos após construção completa. As tentativas ficam identificadas no pacote.

## Limites e próxima revisão

A3 permanece parcial. IAM `firebaseauth.users.get`, regras/índices publicados, verificação hospedada, implantação coordenada com versões antigas, espelhamento operacional de alterações externas no Auth, rate limiting e negativos dos demais handlers continuam **SEM EVIDÊNCIA** ou pendentes. Não há prova em aparelhos físicos nem autorização de piloto/publicação. Não há mudança no projeto de emissão fiscal ou na demonstração separada.

Leituras de autorização podem aumentar o custo de Firestore por requisição: o novo contexto consulta plano e suspensão privada; ações transacionais repetem as verificações. Não há polling novo. O painel de segurança depende das regras compatíveis e a revogação coordenada continua desligada por padrão. Sem evidência de hospedagem, a aprovação local não autoriza ativá-la.

Muse deve conferir o commit exato, o patch, o fonte tar e o HTML construído. Lorenzo decide separadamente qualquer integração ou publicação. PR 12 continua separada.
