# Envio agrupado durante os lançamentos — PR12

Base: ef67bac1e24e6ad67a9357ea837403be6110457e (V901).

A conferência mostrou que cada peça de orçamento, entrada em estoque e pré-carga chamava o despachante da fila. A função não aguardava a resposta do servidor para liberar os campos, mas iniciava o processamento/envio por microtask; confirmações e snapshots podiam ocorrer enquanto a próxima medida era digitada. Esse achado confirma tentativas frequentes, não prova sozinho a origem de toda a demora no Android.

## Alteração

- Dados e operações pendentes continuam salvos na mesma ordem, no aparelho. Somente o disparo de rede dos caminhos de lançamento é agendado.
- Após 1,5 segundo sem lançamento ou edição na Calculadora, o despachante envia as operações acumuladas usando os lotes/transações existentes. Durante uso contínuo, a janela é limitada a 6 segundos.
- Guardar/fechar carga, envio manual e reconexão continuam usando o despacho imediato, que cancela o agendamento pendente. Ao ocultar a página tenta-se antecipar o envio; isso não garante que o navegador finalize uma rede durante encerramento.
- Um lote já em voo termina de confirmar a própria revisão. Se houve nova digitação/lançamento, o envio automático cede antes do próximo lote. Revisões novas continuam na fila, sem confundi-las com a confirmação antiga.
- A mensagem final mantém envio pendente se ainda restarem operações, em vez de mostrar confirmado após interrupção por rede/lote.
- Lançamentos em orçamento, estoque1/2, pré-carga, transferência, adoção de preços da carga e metadados de produção usam o agendamento. Fluxos explícitos de baixa/Plaina e confirmação de lotes de pacotes mantêm seus limites atuais; não foram reescritos.

## Verificação

Build completo e 39 scripts com sintaxe válida. Sete testes novos com relógio/rede simulados: cinco peças viram um lote após a pausa; limite de seis segundos em lançamento contínuo; envio explícito cancela timer; revisão nova durante commit é preservada; offline conserva fila e reconexão/envio manual entrega; ocultar página antecipa; digitação da próxima medida estende pausa sem alterar dados salvos. Também verifica os caminhos reais gerados para guardar/fechar/manual.

Os testes existentes de sincronização em lotes mantêm transação de orçamento, autorização, confirmação por revisão, falha de disco/rede e exclusões/mesclas. Ao todo, 43 testes Node em sete arquivos aprovados. O teste Chromium de 80 lançamentos com registros fictícios voltou a passar usando dublê do despachante/agendador; ele valida persistência/medidas/reset, não tempo de rede real. Nenhum acesso ao Firebase da empresa e nenhuma exclusão de cache/fila do usuário. Não medido no Android real.

Publicação somente na prévia PR12, sem merge/main.
