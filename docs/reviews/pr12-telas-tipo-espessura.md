# Telas — bloco 7: tipo da espessura na confirmação de compra

Branch separada: `chatgpt/logica-espessura-bloco7`.
Base: `cf16664b3c8d705562be3b4f1c96e82924e35e35`.
Commit de implementação/testes: **19a85fe1fc2b6641565634f23d0ea84d425cacfd**.
Sem merge, deploy ou alteração da prévia.

## Organização com a conversa de layout

Lorenzo autorizou esta conversa a continuar a lógica enquanto outra conversa
ajusta as telas. Foi usada uma cópia isolada em
`/workspace/ajuste-espessura-bloco7`, com branch própria, preservando
`chatgpt/auditoria-a3` e os arquivos da interface.

Arquivo de runtime alterado:
`Netlify/Funtions/lib/stock-purchase.mjs`.

Não foram alterados HTML, CSS, helpers de montagem ou código de UI.
Os demais arquivos alterados são testes e o workflow que os executa.
O ajuste não está automaticamente integrado ao trabalho visual.

## Causa concreta reproduzida

A mensagem “O tipo desta espessura mudou no cadastro. Confira a compra.”
vinha da confirmação de descarregamento/compra. A mesma rotina também
valida o estoque inicial.

A Calculadora já consultava:
`m3TypeChoicesV829(bitolas, espessura, tiposGeraisM3)`.

O servidor consultava só:
`m3TypeChoicesV829(bitolas, espessura)`.

Assim, um tipo geral válido da espécie, como “Caibro”, podia ser exibido
pelo seletor e recusado na confirmação por não ter uma exceção específica
naquela faixa de espessura.

Um teste novo, executado localmente antes da correção, reproduziu a falha:
**20 aprovados e 1 falha**, com o erro original, sem mudar o produto.
A evidência local está em `/workspace/evidencias-bloco7/antes.tap`.
Isso prova uma falha concreta; não identifica a sequência exata dos
registros reais do relato original do Muse.

## Correção e mensagem

O backend passa os tipos gerais canônicos do cadastro da própria empresa
ao mesmo resolvedor que a Calculadora já usa. Mantém a recusa de um tipo
ausente dos tipos gerais e das opções da faixa aplicável.

Não aceita tipo livre fornecido pelo cliente, não troca o tipo sozinho,
não altera preços e não escreve no cadastro.

Quando a recusa é legítima, a resposta informa:
- número do item;
- nome da madeira no cadastro;
- espessura em cm;
- tipo informado no item;
- tipos atualmente disponíveis para aquela espessura;
- orientação para conferir o cadastro e substituir somente aquele item
  na lista antes de confirmar.

Exemplo:
“Item 2 — Garapeira — espessura 2,5 cm.
Tipo no item: ‘Prancha’. Cadastro atual: ‘Tábua’, ‘Forro’.”

A mensagem compara o item enviado com o cadastro atual. Não afirma conhecer
um histórico de alteração do cadastro que não foi consultado. Se não
existirem tipos disponíveis, isso é dito explicitamente. Listas extensas
mostram até cinco opções e a quantidade restante; textos são limitados
e espaços/controles são normalizados.

A resposta continua HTTP 400 no mesmo formato `{error: mensagem}`.
A interface existente já mostra esse texto por `textContent` e preserva
o rascunho após uma recusa definitiva. Nenhuma nova tela foi adicionada.

## Persistência e autorização

A leitura do catálogo continua na transação existente, dentro da empresa
confirmada pelo contexto autorizado. Não foram adicionadas consultas,
regras, permissões, quotas, endpoints ou campos de requisição.

As validações físicas, custos, condições de pagamento e IDs idempotentes
continuam presentes. Uma recusa não grava estoque, movimentos ou financeiro.
Uma confirmação repetida continua retornando o recibo existente, mesmo se
o cadastro for alterado depois; não recria estoque já consumido.

Itens legados sem tipo explícito mantêm o comportamento anterior.
Estoque inicial usa a mesma correção, sem criar uma compra financeira.

## Validação local e GitHub

[Actions 52428286331](https://github.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/actions/runs/52428286331),
commit **19a85fe1fc2b6641565634f23d0ea84d425cacfd**:
- **362/362 deploy-preview**;
- **250/250 production-build**;
- zero falhas e zero pulados;
- build completo executado uma vez por contexto, sem deploy.

As mesmas suítes passaram localmente em cópias de build separadas.
O Git tree testado localmente e o publicado têm o mesmo SHA:
`4e9f9e8da953e517614ea3b9a3b16a7a9d986e08`.

Foram adicionados 7 testes: 6 no backend e 1 integrado à UI:
1. Tipo geral aceito em espessuras abaixo, na faixa e acima da regra específica.
2. Tipo removido explica item 2, espessura, escolha e opções atuais; zero escritas.
3. Cadastro sem tipos informa esse estado e continua recusando tipo obsoleto.
4. Tipos gerais em texto legado e retry após mudança posterior do cadastro.
5. Estoque inicial com tipo geral válido, sem compra financeira; inválido sem escrita.
6. Mensagem limitada mesmo com muitos nomes longos.
7. Fluxo real de confirmação/erro até um elemento DOM: nomes com tags ficam
   como texto; duas linhas e seus IDs são preservados após o 400; a nova
   tentativa mantém a identidade; após correção simulada do cadastro, confirma
   uma vez e não duplica a operação.

A matriz passou a incluir também os testes existentes de UI da compra e
do seletor m³, além dos testes anteriores dos blocos 1–6.

Os bancos, identidade e fronteira HTTP desse teste são simulados; o DOM
usa jsdom. Não houve compra ou mudança de cadastro no Firebase real.
A conferência visual e a operação no navegador continuam pendentes.

## A6

Nenhum sink HTML ou artefato HTML compilado mudou:
- deploy-preview: `d0eee238e5790cc60b27220bd50358e244e0f5fc77dc912ad9c0e616fae20e33`,
  159 sinks / 154 innerHTML;
- production: `bfbfa9852c450fce6291042f2490dbf5d30d0e5c7b6455df0e9720703f6d47e8`,
  153 sinks / 148 innerHTML.

Os novos textos do backend chegam ao produtor existente de texto simples.
O teste DOM comprova que nomes com `<img>`/`<svg>` não viram elementos
na mensagem de erro. Não foi necessário mudar fingerprints ou desativar
a revisão de segurança.

## Artefatos

- [movement-history-evidence-production](https://github.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/actions/runs/52428286331/artifacts/18106745270) — `sha256:a2d9d1abfdbe224ab062d434e38c1d77766cb1f4dc7f8ac1c7f8a5949605df81`.
- [movement-history-evidence-deploy-preview](https://github.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/actions/runs/52428286331/artifacts/18104519654) — `sha256:fc40c3599a226ef86d803d6c2e42a4a9401312d166dda5ea46ea1a9518c81c04`.

Retenção do workflow: 14 dias.

## Passagem para a conversa de telas e para o Muse

Commit a integrar: **19a85fe1fc2b6641565634f23d0ea84d425cacfd**.
Branch: `chatgpt/logica-espessura-bloco7`.

Integrar à branch de trabalho visual preservando as alterações dela e
reexecutar a validação depois da integração. O commit contém apenas o
módulo de backend, seus testes e a atualização da matriz de CI.

Para testar na prévia, é necessário preparar uma fonte revisada que
inclua este commit. O preparador anterior está fixado em **3a0173a** e
não inclui automaticamente esta correção. Manter a revisão 11 do login,
o isolamento frontend/backend de teste e a validação estrita do manifesto.
Não trocar a fonte por “main” ou referência variável.

Conferência operacional proposta, usando somente registros fictícios novos
desta rodada (“Teste Codex — tipo da espessura”):
1. Cadastrar tipo geral e confirmar compra fictícia com esse tipo.
2. Montar duas linhas; alterar somente o cadastro fictício desta rodada
   para tornar o tipo da segunda linha indisponível.
3. Confirmar e conferir mensagem, identificação correta do item e lista preservada.
4. Corrigir/substituir somente o item indicado e confirmar uma vez.
5. Reabrir e conferir estoque, movimento e financeiro sem duplicação.

Preservar os registros anteriores “Teste Muse” e não alterar cadastros reais.
Os demais itens do backlog continuam fora deste bloco.

## Branches preservadas

Conferidas após publicar a branch separada:
- `chatgpt/auditoria-a3`: `cf16664b3c8d705562be3b4f1c96e82924e35e35`;
- `main`: `2fe6d17045b0c21d70d37b5a5c8a9aa78944f435`;
- branch da PR 12: `15c59b31254a5cbca4dc33febd8ca25612426a53`.

Commits usam `[skip netlify]`. Não foi feita alteração no site de teste,
na produção ou na branch da outra conversa por este trabalho.
