# V978 — Crédito do cliente e devolução do dinheiro

Somente na prévia PR12. O menu **Créditos de clientes** consulta saldo por cadastro. O comprovante e o detalhe da devolução também abrem o acerto pelo documento original, inclusive nos registros antigos sem cliente cadastrado. Nenhum saldo é associado apenas por nome ou telefone.

O responsável pode registrar **Confirmar devolução do dinheiro** com valor parcial ou total, data, Pix/dinheiro/transferência, referência e confirmação de que já pagou ao cliente. O registro baixa o crédito disponível e cria uma saída no caixa na mesma transação. Não realiza Pix ou transferência bancária. O histórico preserva a referência. A saída vinculada não pode ser cancelada pelo botão genérico do caixa.

No orçamento, selecionar o cliente cadastrado consulta e avisa o saldo. É possível indicar parte ou todo o saldo, limitado ao total do orçamento. Guardar ou abandonar o orçamento não consome crédito. A confirmação final da compra valida novamente o documento, cadastro e saldo e aplica o crédito como pagamento, sem alterar o preço/desconto ou lançar dinheiro recebido no caixa. Pedidos pagos com crédito preservam seus valores/cliente; devoluções usam o fluxo de materiais. Exclusão/edição comercial direta desses pedidos fica bloqueada na interface.

O saldo disponível deriva dos pagamentos registrados, materiais devolvidos, crédito recebido de outro pedido e acertos anteriores. Devolução de pedido ainda não pago abate dívida; crédito existe apenas sobre a parte quitada. Devolver material de um pedido quitado com crédito gera saldo nesse pedido, preservando o consumo da origem. Parcelas e cobranças dos pedidos/cargas vinculadas descontam o crédito aplicado.

Confirmações usam UUID persistido por empresa/usuário, hash dos dados, histórico imutável e transação com todas as leituras antes das escritas. Repetir a mesma confirmação consulta o resultado sem duplicar o acerto. Saldo insuficiente, mudança de orçamento, troca de cliente/empresa ou data anterior à disponibilidade impedem a confirmação. Falha de conexão preserva o comando para conferir/repetir pelo menu. Dois pedidos ou devoluções simultâneos não podem consumir o mesmo crédito.

Responsável: saldo, histórico e saída de dinheiro. Funcionário com acesso a Clientes e Orçamentos/Pedidos: saldo agregado e uso na confirmação autorizada; sem valores financeiros por origem nem acesso a reembolsos. Plano e vínculo são conferidos na transação. A consulta do cliente recarrega uma vez apenas o cache de recebimentos para incorporar os novos acertos.

Validação: testes com banco e rede simulados; nenhum registro Firebase real foi lido ou alterado por ferramentas. Build e sintaxe dos 40 scripts. Não houve verificação visual no Chromium: o navegador não inicia neste ambiente.

Verificação adicional: 19 suítes pertinentes aprovadas. As duas suítes antigas `budget-active` e `budget-queue` repetem falhas já registradas na revisão de base (endpoint de migração e isolamento da fixture de sincronismo), fora deste fluxo. Os 10 casos novos de domínio e 4 de interface foram também executados diretamente e aprovados.
