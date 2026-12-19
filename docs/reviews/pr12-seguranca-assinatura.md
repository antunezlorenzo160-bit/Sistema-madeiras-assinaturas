# PR 12 — primeiro lote de correções de segurança

Base: 15c59b31254a5cbca4dc33febd8ca25612426a53.
Branch: chatgpt/seguranca-assinatura-regras.

## Correção de escopo confirmada pelo Lorenzo

O fluxo vigente confirma a entrega pela assinatura da promissória. O caminho avulso encontrado no primeiro levantamento era legado. A exigência de previewHash daquele caminho foi substituída pela retirada das ações avulsas, não será implantada como um novo fluxo de assinatura.

- Ações `create` e `sign` de assinatura-entrega respondem 410 sem autenticação, acesso ao banco ou escrita; orientam usar a promissória.
- A função de assinar entrega avulsa e a geração de convites avulsos foram retiradas do servidor.
- `mark-delivered` mantém a autorização transacional de pedidos e plano, apenas registra entrega e pendência para a promissória, sem criar token ou link.
- A consulta `preview` atende apenas comprovantes assinados; links pendentes antigos não exibem os dados do pedido.
- O build retira o botão e a função de reabrir assinatura avulsa, retira o envio público daquela assinatura e mantém o formulário legado oculto/inativo por compatibilidade com referências da visualização antiga.
- Comprovantes antigos continuam consultáveis. Comprovantes novos vêm da assinatura/aceite de entrega da promissória; o compartilhamento usa token apenas de leitura.
- Ajustes aplicados às compilações de prévia e produção, sem publicação.

Validação deste ajuste: 29 testes aprovados de entrega, comprovante, bloqueio de ações antigas, promissória, crédito e CRM; build de prévia e produção com 40 scripts de sintaxe válida cada. Os testes de entrega usam promissoriaDelivery real com banco em memória, incluindo marcar entregue → confirmar pela promissória → compartilhar comprovante apenas de leitura. Nenhum pedido real foi alterado.

## Mudanças do primeiro lote (histórico, anterior à correção de escopo)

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
- Expiração e limitação de tentativas devem ser avaliadas no fluxo ativo da promissória; o fluxo avulso foi retirado. Este lote não modifica a validade dos comprovantes antigos nem a política da promissória.
- Não houve push, merge, atualização da PR 12 ou publicação. Artefatos gerados no build foram retirados do diff, preservando os arquivos de entrada versionados.
