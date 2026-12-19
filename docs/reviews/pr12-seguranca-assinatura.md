# PR 12 — primeiro lote de correções de segurança

Base: 15c59b31254a5cbca4dc33febd8ca25612426a53.
Branch: chatgpt/seguranca-assinatura-regras.

## Mudanças

- Criar ou recuperar convite de assinatura agora exige orders.write e plano com escrita, dentro da transação, com nova conferência da empresa. Mantém a mesma política já usada para marcar entrega.
- Assinar convite pendente exige previewHash correspondente à projeção atual do pedido. Campo ausente, inválido ou pedido alterado rejeitam antes de qualquer escrita. Comprovantes já assinados permanecem consultáveis e a repetição não sobrescreve a assinatura.
- A configuração employee-rules foi alinhada ao firestore.rules atual. A verificação continua comparando as regras publicadas com a versão esperada e continua bloqueando regras diferentes ou consulta indisponível. Não houve publicação de regras.
- O build offline atualiza também o registro no cabeçalho para revisão 5, preservando o TEMPLATE interno. Não altera filas nem elimina caches ou dados de usuários.

## Verificação

Build local completo: 40 scripts com sintaxe válida.
44 testes passaram em assinatura, comprovante, permissões de produção, separação de permissões e service worker.
Comando (Node 24, sem subprocessos de testes):

    node --test --test-isolation=none tests/delivery-receipt.test.mjs tests/assinatura-entrega.test.mjs tests/delivery-receipt-ui.test.mjs tests/production-check.test.mjs tests/split-employee-permissions.test.mjs tests/offline-startup.test.mjs

Na rodada adicional de employees.test.mjs, passaram os oito testes de permissões, convites e comparação das regras. Falhou o teste antigo “built app validates membership before data and guards user caches, queued writes and navigation”: ele reaplica employee-access ao HTML final e exige igualdade, embora etapas posteriores do build transformem esse HTML. Não foi alterado nem considerado aprovado. A mesma falha ocorreu antes da alteração do service worker. Não declaramos a suíte completa aprovada.

## Limites e pendências

- Sem credenciais neste ambiente para ler regras ou índices efetivamente publicados.
- Nenhum teste escreveu no Firebase ou assinou pedido real.
- Sem teste real de atualização offline em dois aparelhos; testes do worker são simulados.
- Ainda falta auditoria completa de interpolação HTML e concorrência offline do estoque.
- Expiração e limitação de tentativas dos links precisam de solução compatível com links existentes e armazenamento compartilhado; este lote não implementa tais políticas.
- Não houve push, merge, atualização da PR 12 ou publicação. Artefatos gerados no build foram retirados do diff, preservando os arquivos de entrada versionados.
