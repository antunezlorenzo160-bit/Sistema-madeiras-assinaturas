# Calculadora — contorno único e aviso de lançamento recusado

Base 0b9deaa. Lorenzo pediu retirar a segunda moldura dos campos.
CSS restrito à Calculadora: outline de 2 px junto da borda, offset zero;
remove o outline extra do span adjacente a campos textuais. Controles de rádio,
checkbox e demais botões mantêm seus indicadores de foco.

Chromium: antes outline 3 px, offset 3 px e span com outline; depois 2 px,
offset zero e span sem outline. A borda dourada original permanece.

Investigação do 12 que permanece: o código recusa lançamento num carrinho já
confirmado e mantém a medida. O aviso ficava apenas no painel de compra, longe
do botão. Isso foi reproduzido com dados controlados; não prova que seja a
causa atual no celular de Lorenzo, cuja sessão não foi acessada.

Agora erros de captura também aparecem junto de Lançar, como texto e role status.
Não limpa medida recusada, não cria outra compra automaticamente e não altera
uma confirmação anterior. Novo descarregamento explícito limpa o aviso.
Captura válida mantém as rotinas existentes de limpeza e foco.

49/49 testes direcionados, sem falhas/pulados. Nova regressão usa aviso DOM real,
cart confirmado, zero novas chamadas/escritas e campo 12 preservado na recusa.
Renderização textual testada contra HTML inserido. Sem sink HTML novo/alterado;
fingerprints dos builds atualizados após revisão dos produtores.
Sem regras/quotas/endpoints ou mudanças de cálculo/payload. Somente site de teste.
