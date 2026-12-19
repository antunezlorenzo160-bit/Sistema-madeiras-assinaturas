# Reabertura do atendimento e valor opcional

O atendimento permanece com o mesmo ID, cliente, interesse, responsável, observações e histórico. Uma negociação perdida/desistida com orçamento vinculado ainda pendente é reaberta com a estimativa recalculada pelas peças e medidas anteriores e pelo cadastro de madeiras disponível no aparelho. A proposta anterior não é sobrescrita: permanece acessível em Proposta anterior e pelo histórico, com valor anterior e novo valor no evento de reabertura.

Revisar orçamento atualizado prepara as mesmas peças na calculadora com preços atuais de varejo/atacado, bitolas/tipo, madeira verde e unidade. Reutiliza o cálculo e a fila off-line originais. Guardar orçamento salva a nova revisão documental, vincula-a ao MESMO atendimento e atualiza seu total. Retomar o rascunho não duplica peças. Falta de catálogo ou preço bloqueia a atualização com explicação, sem reaproveitar silenciosamente o preço antigo.

O valor estimado é opcional ao criar/editar o atendimento; vazio representa zero até existir orçamento. Interesse é texto livre, permitindo várias espécies. Não se inventa um preço sem peças e medidas salvas.

Nenhuma confirmação de pedido, baixa, pagamento ou entrega é executada pelo CRM. Pedidos confirmados e entregas mantêm as operações e valores oficiais; a atualização automática aqui é de orçamentos pendentes. A revisão antiga permanece intacta, inclusive se tiver sido emitida ou compartilhada.

O servidor exige permissão de consulta de Pedidos e alteração de Orçamentos para reabrir/recalcular uma proposta, confere a revisão do atendimento e a atualização do documento origem em transação, mantém recibos idempotentes e isolamento entre empresas. Valor recalculado no cliente continua sendo estimativa comercial editável, não lançamento financeiro. Sem conexão, usa o último cadastro sincronizado; convém sincronizar antes de reabrir para trazer reajustes feitos em outro aparelho.

Validação: 14 testes CRM, incluindo criação sem valor e reabertura repetida com proposta antiga intacta, 3 testes de reajuste de catálogo/política e bloqueios, teste da ponte real de rascunho (mesmas medidas, novas IDs das linhas, fila original, sem duplicação), testes de seleção de espécie e build. Chromium em celular390/PC1280 valida formulário com valor vazio, ciclo completo, perdas/reabertura, histórico, consulta, off-line/reconexão e isolamento com banco simulado. Build completo: 39 scripts. Não houve acesso nem alteração de dados reais por ferramentas.
