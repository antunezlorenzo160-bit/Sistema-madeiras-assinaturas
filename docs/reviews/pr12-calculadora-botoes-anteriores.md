# Calculadora — restaurar o formato anterior dos destinos

Pedido do Lorenzo: voltar ao formato anterior dos botões; a lista formada na
Calculadora será tratada depois. Base: 39c6cf8.

Removidas somente duas regras novas de CSS: grade de três colunas e tamanho
ampliado dos botões de destino no celular. As regras anteriores voltam a valer.
Nenhuma alteração em lançamentos, preços, persistência, backend, regras ou quotas.

Chromium local: comparação com a prévia anterior 3a0173a em 360, 393, 591, 760 e
1366 px. Coincidem colunas, espaçamento, altura mínima, fonte e padding dos
destinos. Fixture CSS com os estilos reais; não é teste autenticado no celular.
29/29 testes direcionados aprovados, zero falhas/pulados. Sinks A6 inalterados;
fingerprints do HTML atualizados após revisão desta remoção de CSS.

Lorenzo confirmou que o lançamento no estoque funcionou na prévia 39c6cf8.
Trata-se de confirmação recebida, sem nova operação de dados nesta correção.
Atualização destinada somente ao site de teste; main/PR12/produção intactas.
