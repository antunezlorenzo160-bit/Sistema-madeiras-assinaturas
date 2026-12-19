# Digitação da Calculadora — PR12

Base: 9f825393bd64ea7382048588d6c1d981f81635a0 (V903).

O usuário esclareceu que os números demoram a aparecer no próprio campo, não apenas no resumo. Os listeners de largura/comprimento/espessura executavam escolha/normalização de tipos e bitolas, preço por largura/comprimento e prévia comercial dentro do mesmo evento input; quantidade e volumes também acionavam a prévia completa. O trabalho da tecla se soma às outras tarefas do navegador.

## Mudança

- A tecla continua nativa: nenhum preventDefault, interceptação de composição, seleção, alteração do valor digitado ou evento sintético foi adicionado.
- O volume físico mantém sua atualização no mesmo evento pelo cálculo leve existente. Preço/prévia completa são agrupados após 80 ms sem outra tecla. Só se usa o último estado dos campos, preservando a necessidade de recalcular preço quando outra tecla pede só volume.
- O lançamento cancela a tarefa derivada pendente. A rotina real existente continua recalculando e validando preço sincronamente antes de lê-lo e salvar a peça. Não há uso do preço antigo por causa do agendamento.
- Após um lançamento m³ bem-sucedido, a largura e a quantidade são resetadas como antes, mas o cálculo pesado pós-reset também é agendado para liberar o campo. Nenhum callback do agendamento escreve na largura/quantidade.
- Mudanças explícitas de espécie, tipo e serviços continuam com seu comportamento existente. Normalização de vírgula e atalho de dois separadores foram preservados. Lotes de pacotes não agendam trabalho por tecla.

## Validação

Build completo e 39 scripts com sintaxe válida. Sete arquivos de testes Node aprovados, cobrindo agendamento por tecla, cancelamento, mudança de modo, preço corrente no lançamento, regras/tipos, formato numérico, fila offline e peças/lastros.

Chromium390x844, listeners input reais e cálculo físico real: as teclas 1/12/123 mantêm o conteúdo do campo, nenhuma delas executa o dublê da atualização de preço antes da pausa; há um único cálculo de preço com a largura123 e volume0,1845m³. Cancelar trabalho pendente não apaga a próxima largura37. Esse teste valida a ordem dos eventos, não mede o atraso nativo do teclado Android; a atualização de preço foi simulada.

Teste de 80 lançamentos também aprovado com o novo helper de pós-reset; quantidades, volumes, IDs da fila, persistência e digitação seguinte preservados. A simulação de timers da fixture passou a respeitar cancelamento, para exercitar o novo helper. Sem acesso ao Firebase/dados reais. Não há garantia de que esta seja a única causa da lentidão do aparelho.

Publicação somente na prévia PR12, sem produção/main. Conferir no Android se a largura recebe dígitos sem atraso e se o próximo lançamento usa a medida correta.
