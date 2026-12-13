# Comprovante de material devolvido sem pagamento

O comprovante distingue o valor usado no abatimento da dívida de crédito ou dinheiro efetivamente devolvido. Para devolução sem pagamento registrado na data do retorno, com abatimento e sem crédito gerado, a apresentação informa: Documento em aberto: não havia pagamento registrado na data da devolução. Não houve valor a reembolsar nem crédito gerado; a devolução foi abatida do saldo a pagar.

O crédito zero dos itens permanece zero. A linha Serviços devolvidos não é exibida quando não houve crédito dos serviços. Em documentos com crédito efetivo, a apresentação passa a dizer Serviços incluídos no crédito e limita esse valor à parcela do serviço efetivamente creditada, sem tratar crédito como reembolso em dinheiro. Abatimentos financeiros existentes não são zerados nem reescritos.

Os itens mostram Aplainado e/ou Endireitado separadamente. Novos comprovantes preservam o endireitamento explicitamente. Para registros anteriores, a descrição pode ser complementada pelo documento original quando sua assinatura física/comercial confere; não se inventa acabamento se a origem estiver indisponível ou divergente.

O vínculo com pagamentos por crédito é levado em conta: snapshot novo preserva appliedIncomingCents, impedindo chamar de não pago um documento quitado ou parcialmente financiado com crédito. Registros antigos usam apenas metadata confirmável no servidor; ausência de informação não é tratada como comprovação de inadimplência.

Link, tela e PDF usam a apresentação corrigida. O PDF aguarda a conferência do comprovante antes de imprimir. Uma cópia anterior de devolução pode receber correção de texto/acabamento no mesmo token ao ser reaberta pelo responsável, preservando seus acertos e valores já enviados; Atualizar cópia continua disponível para reconstruir a versão atual. Eventos financeiros reais de outras devoluções do mesmo documento não são apagados nem zerados.

Validação: build com 40 scripts e nove suítes pertinentes aprovadas. Testes novos cobrem comprovante não pago com totais de acerto zerados, acabamento nos itens, texto/PDF, complemento de comprovante antigo sem mudar financeiro, mesmo link e diferenciação de pagamento por crédito. Registros reais não foram lidos ou alterados por ferramentas. Validação visual de navegador indisponível neste ambiente.
