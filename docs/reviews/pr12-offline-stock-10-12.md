# Reconciliação automática — exemplo 10 registradas / 12 conferidas offline

## Decisão do Lorenzo

Manter o lançamento offline. Para uma saída física conferida, reconciliar automaticamente eventual quantidade faltante e preservar o histórico. A correção não é uma compra nova, não cria dívida e não usa preço de venda como custo.

## Implementação desta etapa

Foi criado o núcleo transacional `Netlify/Funtions/lib/offline-stock-reconciliation.mjs`. Ele usa as coleções existentes de estoque, movimentos e carregamentos. Não cria um saldo paralelo.

O núcleo:

- Exige responsável canônico ativo, e-mail verificado, empresa correta e plano com escrita.
- Recebe uma identificação estável da operação, confirmação física e uma lista identificada de itens. Confere no servidor a quantidade, volume, medida, condição e origem atuais do carregamento.
- Exige todos os itens do carregamento em uma só operação. Modalidades ainda não suportadas ou limites excedidos são recusados antes de gravar.
- Lê o estoque atual numa transação; consome os registros disponíveis e acrescenta ao histórico somente a falta encontrada, com a identificação de ajuste de conferência existente.
- Grava estoque, ajuste, saída, conclusão do carregamento e recibo da operação juntos. Uma sequência por empresa ordena os movimentos com horário do servidor, incluindo Estoque 1 e Estoque 2.
- Identifica reenvios pelo ID estável e conteúdo normalizado. Não reaplica saldo antigo nem repete ajuste/saída. Outra operação sobre o mesmo carregamento concluído é recusada.
- Não escreve em compras, contas a pagar, caixa ou pagamentos. A avaliação financeira continua usando o cálculo existente de custo médio e referência de conferência. Na ausência de custo conhecido, não inventa um custo zero ou preço de compra.

## Exemplo pedido

Dados inteiramente fictícios, numa bitola m³ em peças: 5 × 12 cm × 3 m.

| Etapa | Peças |
|---|---:|
| Registradas inicialmente | 10 |
| Ajuste automático de conferência | +2 |
| Saída física conferida offline | −12 |
| Saldo após reconciliação | 0 |

Para verificar o custo, foi usada compra fictícia de 10 peças a R$ 20 cada. O cálculo real existente avaliou a saída das 12 peças em R$ 240, incluindo R$ 40 de referência do ajuste, sem outra compra ou dívida. Esses valores são dados de teste, não preços da empresa.

Comando reproduzível, apenas memória e sem rede:

    node scripts/demo-offline-stock-reconciliation.mjs

## Verificação

45 testes passaram, sem skips, incluindo custo médio, custo do estoque antigo e journal local:

    node --test --test-isolation=none tests/offline-stock-reconciliation.test.mjs tests/stock-average-cost.test.mjs tests/opening-stock-cost.test.mjs tests/load-deduction-journal.test.mjs

Entre os testes novos: exemplo 10/12, duas saídas concorrentes de 6 sobre 10, transação que detecta alteração e repete a leitura, reenvio após resposta perdida, mudança indevida do conteúdo do mesmo ID, carregamento já concluído com outro ID, saída após esgotar a linha original, carregamento com múltiplos itens, estoque suficiente, falha de commit sem gravação parcial, permissões, plano vencido e custo ausente.

O teste de concorrência usa um banco em memória com versões por documento e repetição de transação em conflito; não equivale a teste no emulador ou Firebase real.

## Limites e integração — registro histórico

**Estado da primeira etapa, superado pela integração local descrita em [pr12-offline-stock-queue.md](pr12-offline-stock-queue.md):** o núcleo ainda não estava conectado à fila ou aos botões do aplicativo. Não foi criado endpoint público para esse núcleo. A baixa offline existente permanece como estava. Esta etapa implementa e verifica a regra antes de migrar as pendências reais.

O núcleo atual cobre peças m³ com quantidade inteira e volume compatível com as medidas. Lastros, venda por volume fechado, granel, metro linear, m² e demais formatos precisam de adaptação/testes antes de usarem esse caminho. Cargas acima do limite não são partidas em commits independentes.

Próximos passos: contrato durável da fila com ID de operação; envio do carregamento como rascunho antes da reconciliação; estado visual de envio pendente; retomada sem repetir efeitos; compatibilidade/reconciliação das filas legadas; proteção dos demais caminhos que alteram o mesmo estoque. A mesma operação reenviada é identificável; duas cargas diferentes cadastradas por engano não podem ser presumidas duplicadas automaticamente.

Não considerar o problema global de concorrência resolvido enquanto esses caminhos antigos puderem enviar saldos absolutos. O diagnóstico anterior continua demonstrando a falha do sender legado.

Tudo permanece na branch `chatgpt/seguranca-assinatura-regras`, sem Firebase real, alteração da PR 12, push, merge ou publicação.
