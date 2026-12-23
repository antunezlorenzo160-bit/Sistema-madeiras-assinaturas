# Testes de bloqueio por plano e preservação da fila

## Causa da falha

O arquivo `tests/billing-access.test.mjs` tinha oito cenários aprovados e um
reprovado: buscava literalmente `if(!acessoPlanoAtual().write)return;` no HTML.
O sender atual continua verificando a permissão, mas também registra o motivo
da pendência antes de retornar. A comparação textual antiga deixou de servir.
A reaplicação do builder de acesso já era idempotente e passou sem correção.

## Alteração nesta etapa

Somente testes e este relatório foram modificados. Foi conservada a validação
do builder, dos marcadores de acesso e do boot restrito. A busca da linha antiga
foi substituída por duas verificações de comportamento executando o módulo de
sincronização extraído do HTML construído, com limites obrigatórios:

1. Sem escrita, uma fila contendo operação comum, orçamento e reconciliação não
   dispara nenhuma gravação nem limpa pendências. Ao recuperar escrita, os três
   caminhos são enviados uma vez e a fila termina vazia.
2. Para 150 operações comuns mais orçamento e reconciliação, a escrita é retirada
   depois do primeiro lote de 100. Esse lote confirmado é reconhecido; as outras
   52 operações permanecem intactas. Recuperar a escrita envia o restante sem
   duplicar o lote anterior, orçamento ou reconciliação.

As funções reais de divisão e reconhecimento da fila são utilizadas. Banco,
commits, orçamento transacional e reconciliação são dependências simuladas:
estes testes verificam a barreira do sender, não substituem testes das regras
no servidor ou das transações reais. Não acessam empresa real ou credenciais.

## Validação

Build de prévia: 41 scripts com sintaxe válida. Passaram 56 testes direcionados
de acesso por plano, preparação de orçamento, fila de orçamento, sender comum e
fila de reconciliação, sem skips. No build de produção, os mesmos 56 testes
passaram e os 41 scripts também tiveram sintaxe válida. O caso acrescentado de interrupção acontece
entre lotes, não cancela uma gravação já aceita pelo servidor.

Log local: `/workspace/outputs/billing-review-tests.log`. Falha original:
`/workspace/outputs/billing-review-baseline.log`.

Um dos dez arquivos de teste anteriormente pendentes foi resolvido. Os outros
nove continuam pendentes; isso não aprova a suíte completa ou a publicação.

Branch `chatgpt/seguranca-assinatura-regras`; sem push, merge, alteração da PR 12,
publicação Netlify ou gravação no Firebase real.
