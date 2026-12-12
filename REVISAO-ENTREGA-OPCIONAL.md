# Entrega a combinar no orçamento

A previsão de entrega deixa de ser obrigatória ao guardar orçamento ou gerar seu link. O campo do atendimento é identificado como opcional. A ponte do CRM aceita ausência de data e valida somente datas preenchidas; chamadas antigas com parâmetro true também não voltam a exigir uma data.

Orçamento novo sem previsão é gravado sem inventar dataEntrega. Quando uma data é informada, continua sendo preservada no orçamento. O cabeçalho do orçamento em edição e o link compartilhado exibem Entrega: a combinar quando não houver data. A página pública também faz esse tratamento para documentos antigos com entrega vazia, sem alterar seus registros. Resumos de lançamentos não recebem um campo de entrega.

Não foram modificadas as regras de reserva, permissões, balanceamento de medidas, confirmação de pedidos, registro de entregas, preços ou estoque. Datas já registradas não são apagadas automaticamente, e links já emitidos com uma data específica mantêm essa informação.

## Validação

- Build completo, 40 scripts verificados.
- Oito arquivos de testes aprovados: helper da previsão opcional, execução real extraída de guardarOrcamentoAtual sem data, preservação de data preenchida, manutenção dos bloqueios de venda, compartilhamento/normalização com a combinar, pacotes/totais, CRM/build/recuperação e latência/sincronização.
- Chromium com dados fictícios em 390px e 1280px: orçamento sem data mostra a combinar; orçamento com data mantém a data; resumo sem entrega permanece sem esse campo; itens, valores e total são preservados, sem transbordamento.
- Nenhum dado Firebase real foi consultado ou alterado. Ajuste somente na prévia da PR12; produção não publicada.
