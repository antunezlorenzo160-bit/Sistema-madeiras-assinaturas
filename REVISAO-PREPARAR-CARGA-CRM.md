# Preparar carga de pedido com volume fechado no CRM

Na janela Peças solicitadas pelo site, atendimentos abertos vinculados a um pedido confirmado agora oferecem Preparar carga para os itens de volume fechado. Quando há mais de um item, cada opção identifica madeira e volume. O atalho consulta os itens atuais do pedido vinculado, sem converter a simulação antiga em outra venda.

A calculadora abre em m³ de peças com espécie, comprador, espessura e comprimento do pedido. A largura fica vazia se não foi definida; o vendedor lança larguras e quantidades reais. O seletor de quantidade volta para Peças. Uma nota identifica o pedido e o volume comercial solicitado. Não é exigido Material usado nem finalizar produção para esse atalho.

Preparar só guarda um contexto local por empresa e sessão de carga. As peças só são criadas pelo botão de lançamento existente. Cada peça guarda `pedidoOrigemCargaV930`, com pedido, índice do item, cliente e volume solicitado. Esse vínculo é separado de `producaoPendenteV388`: não inventa medidas de material usado nem marca conferência ou atendimento de produção. A listagem aproveita o cliente desse vínculo. Salvar, fechar e baixar continuam usando os fluxos existentes, com conferência de estoque real e journal de baixa. O pedido comercial, preço, CRM, pagamentos e entrega não são alterados pelo atalho.

Uma carga em andamento de outra origem deve ser guardada antes. Pedido precisa estar confirmado, disponível na empresa ativa e com madeira cadastrada. Permissões de CRM, Pedidos, Calculadora e montagem de Carregamentos são verificadas. A origem é revalidada no clique e em cada lançamento; trocar para outra madeira não associa peças ao pedido errado. Ao guardar e criar nova sessão, a seleção antiga deixa de se aplicar. Continuar uma carga recupera a origem por suas peças salvas.

## Validação

Build completo: 40 scripts com sintaxe válida. 39 testes em oito arquivos aprovados: preparação sem lançamentos implícitos, dimensões e recálculo na ordem correta, permissões/empresa/status, preservação de montagem existente, contexto local/restauração, vínculo no lançamento e guarda, produção normal, journal de baixa real compilado, metadados preservados na fila e retry sem nova baixa, além de latência e sincronização em lotes.

Chromium com UI real do CRM e ponte da calculadora, dados fictícios, viewports 390 e 1280: Ver peças solicitadas → Preparar carga abre campos corretos; sem registros de material usado, nova carga ou alteração do pedido durante preparação. O teste da listagem compilada também continua aprovado.

Nenhuma ferramenta alterou dados reais. Reconexão real entre aparelhos e o carregamento da empresa ainda requerem conferência pelo usuário. A nota informa o volume pedido, mas não bloqueia automaticamente diferenças entre volume comercial e peças efetivamente lançadas. Conferência/estoque mantêm as validações anteriores.

Disponibilizado somente na prévia da PR 12; produção preservada.
