# Origem informativa e destino escolhido nas devoluções

Todas as devoluções da calculadora passam a separar Origem registrada no documento (campo somente para leitura, preenchido ou vazio quando não registrado) de Destino da devolução (Estoque 1 ou Estoque 2, habilitado para escolha). A origem conhecida é apenas uma sugestão inicial de destino. Origem desconhecida não é inventada e exige escolher o destino antes de lançar.

Na devolução total, pode-se escolher um destino único para todos os materiais ou usar Retornar cada material à sua origem registrada. Esta alternativa só é habilitada quando todas as origens são conhecidas. A entrada permanece separada por tipo/acabamento: madeira normal, beneficiado m² e aplainados mantêm suas classificações no destino escolhido.

O comando novo registra destinationV993 e o servidor valida o destino escolhido antes da transação. Cada linha do comprovante registra stock como destino efetivo e originStockV993 como origem real, inclusive null quando desconhecida. Nenhuma origem do documento original é reescrita. O fluxo anterior de comandos sem seleção explícita permanece compatível com confirmações pendentes; assinaturas/idempotência e acerto financeiro não mudam.

Validação: build com 40 scripts e seis suítes pertinentes aprovadas. A suíte da calculadora passa a ter 15 testes, incluindo mudança de Estoque 2 para Estoque 1 com origem somente para leitura e devolução total mista de madeira/beneficiado/aplainado para destino único. Regressões de devolução, crédito, serviços, trocas e comprovantes passaram. Banco simulado, sem alteração em dados reais por ferramentas; visual de navegador indisponível neste ambiente.
