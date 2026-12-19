# Volume fechado no pedido e na produção

Lançamentos explicitamente marcados como venda fechada em m³ mostram o volume salvo na coluna de quantidade do pedido e nas telas e no texto compartilhado da produção. Exemplo: 5 m³, 4 cm · largura mista · 5 m · Volume fechado. A projeção destinada ao funcionário preserva a indicação de venda fechada e o volume, sem incluir preços.

A quantidade interna e as chaves de material permanecem intactas. A apresentação não infere uma peça planejada nem uma sobra a partir do campo interno de quantidade desses lançamentos. Peças reais informadas em Material usado conservam seus índices e controles. Estoque, preços e cálculos operacionais não foram alterados.

Validação: build com 40 scripts JavaScript; cinco testes específicos da apresentação em produção; regressões de pedido fechado, produção do funcionário, calculadora de produção, conferência e carregamento. Não foi possível validar visualmente com Chromium neste ambiente.
