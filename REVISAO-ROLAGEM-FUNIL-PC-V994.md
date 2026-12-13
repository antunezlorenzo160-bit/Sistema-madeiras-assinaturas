# Rolagem do funil no PC

Atendimentos (ou a etapa filtrada) passa a aparecer junto ao título CRM / Funil de vendas, retirando uma linha acima dos cartões. Quantidade e total continuam no cabeçalho fixo.

A lista usa o espaço restante do painel por flex, com min-height zero e limite máximo dentro do painel e do viewport. Remove-se a altura inline rígida anterior. A lista possui rolagem própria e folga no rodapé, para alcançar as últimas ações dos cartões.

No desktop, a roda vertical do mouse dentro do funil movimenta a lista inclusive quando o ponteiro está no cabeçalho ou nos espaços entre cartões. O evento padrão só é cancelado quando a lista realmente se move. Não captura zoom com Ctrl, rolagem horizontal/Shift, campos de formulário/editáveis, diálogos ou ações fora do funil. Pixels, linhas e páginas são respeitados. A posição preservada nas atualizações continua como antes.

Validação: build com 40 scripts e cinco suítes CRM aprovadas. Teste do layout verifica limite do painel menor que o viewport, remoção da altura fixa, rolagem vertical nos dois sentidos, limites, unidades de roda, campos/zoom e saída da tela. Playwright não iniciou: binário padrão ausente e Chromium instalado encerrou com setsockopt Operation not permitted. Não houve validação visual no navegador; conferir no PC. Nenhum registro foi alterado por ferramentas; somente layout/interface da prévia.
