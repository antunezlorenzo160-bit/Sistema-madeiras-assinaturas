# Calculadora — limpar a largura lançada e preparar a próxima

Base: 9339f8c. Lorenzo relatou Largura 12 ainda preenchida após lançar.

Caso controlado reproduzido: beginLaunch capturava só o elemento focado e seu
valor. Se o botão tinha foco, um evento nativo de input com a mesma largura 12
era contado como nova edição e bloqueava prepararProximoLancamentoM3.
O helper agora registra os valores dos inputs no início do lançamento e ignora
somente commits que mantêm o valor. Uma alteração real continua cancelando a
limpeza atrasada, inclusive se digitar 1 e depois 12 novamente.

Regressão nova falha antes: 12 permanece. Depois: largura vazia, foco largura,
quantidade 1. Espessura/comprimento preservados. Dois testes novos.
48/48 testes direcionados, zero falhas/pulados, incluindo lançamento, compra,
orçamento, teclado e HTML. Chromium headless com pointer coarse: input nativo
isTrusted de valor inalterado durante lançamento pendente reproduz a falha;
correção limpa o campo. Nova largura 37 digitada durante a espera permanece.
É fixture local com funções reais; não é prova do teclado nativo Android nem
de toda a sequência realizada pelo Lorenzo no celular.

Sem alteração no reset de medidas, valor lançado, tabela, preços, backend,
payload, regras, quotas ou endpoints. Sem sink HTML novo/alterado. Hashes do
build atualizados após revisão do helper; snapshots anteriores preservados.
Somente site de teste, sem main/PR12/produção ou operações na empresa.
