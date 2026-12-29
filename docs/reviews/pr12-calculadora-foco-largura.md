# Calculadora — retorno do foco para Largura

Pedido do Lorenzo: restaurar o foco do lançamento em Largura. Base c1abd2f.

Caso reproduzido: fechar o teclado e depois tocar novamente em Lançar deixava
o bloqueio dismissed/armed da ação anterior ativo; o foco permanecia no botão.
Uma nova chamada beginLaunch agora libera o foco para o próximo campo. Fechar
o teclado depois desse novo lançamento, sair da tela ou começar outra edição
continua cancelando os retornos atrasados. Não altera valores, tabelas ou payload.

Regressão nova: antes 8/9, falha do foco após fechar o teclado; depois 9/9.
Seleção completa direcionada: 46/46, zero falhas/pulados, incluindo retorno,
digitação rápida, dispensa do teclado, compra e orçamento.
Chromium headless, viewport móvel e pointer coarse, com helper e reset reais:
antes foco btnLancar; depois largura, vazia, quantidade 1. O fechamento do teclado
é simulado por viewport; não substitui teste do teclado nativo no Android.

Sem novo sink HTML: somente estado do helper de foco e comentário alterados.
Fingerprints completos atualizados após revisão; snapshots preservados.
Tabelas, botões de destino, cálculos, backend, regras/quotas/endpoints intactos.
Atualização exclusiva do site de teste; sem main/PR12/produção ou operações reais.
