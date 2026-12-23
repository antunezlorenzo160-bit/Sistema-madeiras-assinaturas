# PR 12 — diagnóstico de concorrência offline

> Atualização de decisão: Lorenzo pediu ajuste automático para saída física conferida. O núcleo e o teste 10/12 estão em [pr12-offline-stock-10-12.md](pr12-offline-stock-10-12.md). A integração local para cargas compatíveis está em [pr12-offline-stock-queue.md](pr12-offline-stock-queue.md). Os achados deste diagnóstico permanecem válidos para os caminhos legados, que não foram migrados integralmente.

Base: 4a85e0b. Branch: `chatgpt/seguranca-assinatura-regras`.

## Resultado: problema reproduzido; correção ainda não aplicada

O diagnóstico executa o sender real de `ui/offline-sync-batches.js`, as funções reais de divisão/ack de lotes e duas instâncias independentes da fila contra um servidor em memória. Não usa SDK Firebase, credenciais, rede ou registros reais.

Comando:

    node scripts/audit-offline-concurrency.mjs

O comando termina com código **1** quando encontra a condição insegura. Esse resultado é uma reprovação do critério de segurança, não um teste de concorrência aprovado.

### Cenários reproduzidos

1. **Duas saídas sobre o mesmo saldo:** ambos os aparelhos partiram de 10 peças e enviaram uma saída de 6, gravando saldo 4. O sender confirmou as duas filas; a soma das saídas foi 12, mas o saldo final permaneceu 4. Não houve comparação do estado anterior do registro.
2. **Resposta perdida e reenvio:** o aparelho A gravou saldo 4, perdeu a conexão antes do acknowledgement e conservou a fila. O aparelho B gravou uma saída seguinte e saldo 2. Ao reenviar a operação antiga, A restaurou o saldo para 4.
3. **Operação lógica maior que o lote:** uma operação simulada com 101 escritas foi dividida em 100 + 1. Após o primeiro lote, a segunda gravação falhou. O estoque já estava alterado e o carregamento ainda não estava confirmado. A operação restante foi preservada na fila, mas o conjunto não foi atômico.

As cargas/quantidades são fictícias. São testes determinísticos dos caminhos do sender, não testes em dois celulares físicos. O teste não prova que todos os caminhos de venda usam exatamente o mesmo payload; demonstra que a fila comum aceita essas condições sem barreira global.

## Causa observada

- A fila comum envia `set/delete/merge` com `writeBatch`, sem pré-condição de versão/saldo por registro.
- Um lote é atômico, mas a venda/baixa completa pode ocupar vários lotes.
- `revisao` identifica a versão local da pendência para acknowledgement, não a versão remota do estoque.
- A compactação de `mergeLoadDeductionQueue` agrupa por coleção + ID e não preserva uma operação lógica inteira com sua própria identidade.
- O journal existente protege a gravação local contra interrupções. Não é uma reserva ou exclusão mútua entre aparelhos.
- O fluxo atual pode marcar `cargaBaixadaEm` localmente antes de haver confirmação global. A projeção financeira consulta carregamentos baixados, portanto o tratamento de estado precisa ser coordenado, não uma mudança isolada na fila.

## Proposta concreta para a correção

1. Representar a baixa como comando durável com ID estável, empresa, ator, origem e itens; manter o agrupamento entre estoque, movimentos e carregamento.
2. Validar membro ativo, empresa, permissões e acesso pelo plano no servidor, inclusive para comandos offline antigos.
3. Ler o estoque autoritativo e validar disponibilidade/revisões dentro de uma transação. O relógio do aparelho não decide quem pode sobrescrever o saldo.
4. Gravar a baixa, movimentos, estado do carregamento e resultado idempotente conjuntamente. Reenvio do mesmo ID retorna o resultado anterior, sem repetir a baixa ou reaplicar um saldo antigo.
5. Publicar `cargaBaixadaEm`/confirmação financeira somente após confirmação do servidor. Conflito mantém o comando pendente, com motivo para conferência; não apaga dados nem escolhe silenciosamente qual aparelho vence.
6. Tratar os limites de tamanho antes de iniciar. Não dividir uma operação lógica de baixa em lotes independentes.
7. Ler filas legadas sem apagá-las. Pendências sem identidade/estado base suficientes precisam de reconciliação explícita; não podem ganhar uma versão remota inventada nem ser reenviadas cegamente.
8. Cobrir os caminhos de baixa individuais e em lote, confirmações de pedido, produção e ajustes de estoque que compartilham os registros. Proteger somente um caminho não garante o saldo global.

## Escolha de funcionamento pendente

Foi perguntado ao Lorenzo como operar sem internet:

- Recomendado: registrar no aparelho como **pendente**, confirmar a baixa quando o servidor validar na sincronização.
- Alternativa: exigir internet para iniciar a baixa.

A escolha muda o funcionamento percebido da operação, por isso a integração não foi iniciada sem essa definição. As duas opções ainda precisam da validação/transação no servidor para concorrência online.

## Estado desta etapa

Somente diagnóstico e plano foram adicionados. Nenhuma função de estoque/sincronização, regra, registro, build publicado ou estado de venda foi alterado. O problema permanece aberto. Sem push, merge, alteração da PR 12 ou publicação.
