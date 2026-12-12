# Consulta e criação de viagens separadas

Viagens salvas / continuar edição agora mostra somente filtros de período e a lista de viagens. O formulário e o relatório ficam ocultos até escolher uma viagem salva; ao consultar novamente, o editor volta a ficar oculto. Não aparece Nova viagem no meio da consulta. A criação continua pelo seletor Criar viagem com vários clientes e pela seleção dos carregamentos.

O destaque amarelo acompanha o seletor ativo. Os dois seletores permanecem visíveis, inclusive durante a seleção de carregamentos, e usam aria-pressed para indicar a escolha. O estado visual é aplicado tanto aos botões na tela quanto aos mesmos botões movidos para o cabeçalho fixo do celular. Uma nova renderização da lista mantém o destaque correto.

Alternar as visualizações não limpa campos, identificador nem indicação de rascunho pendente, e não salva dados. A confirmação já existente antes de substituir uma edição por uma nova viagem foi mantida. Abrir uma viagem salva continua carregando seus próprios dados e permissões pelo fluxo existente. Ao salvar, a viagem passa à edição da viagem salva. Viagem cancelada não recupera o botão de PDF a partir de um relatório anterior.

Validação: build completo e sintaxe dos 40 scripts; 59 testes aprovados, incluindo consulta sem editor, abertura do editor certo, destaque e aria-pressed, rascunho preservado, consultas sem escrita e bloqueio de PDF cancelado, além dos testes existentes de rateio/financeiro, PDF e isolamento. Chromium com os estilos reais e a montagem do painel fixo, viewports 390 e 1280: cores alternam, consulta não mostra formulário, seleção abre a viagem correta e criar por carregamentos continua funcionando, sem chamadas de gravação. Os dados e respostas de serviço eram fictícios.

Apenas prévia da PR 12. Nenhum cliente, carregamento, viagem ou registro financeiro real foi alterado.
