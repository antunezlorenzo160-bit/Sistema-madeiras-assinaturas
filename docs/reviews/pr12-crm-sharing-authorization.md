# A3 — Correções autorizadas: CRM somente leitura e origem dos compartilhamentos

23/12/2026. Alterações locais na branch `chatgpt/seguranca-assinatura-regras`, sobre a base `e865705a449b28a053c576f44aaaee5c80fa3d6c`. Lorenzo autorizou estas duas correções. Sem merge, push, publicação, configuração do Firebase ou uso de dados reais. Demonstração continua separada.

## CRM

- `syncCrmDocument` exige `crm.write`, leitura de Pedidos e plano com escrita. A verificação acontece dentro da transação antes de qualquer gravação.
- Listagem e histórico removem projeções, identificadores e referências a documentos/propostas para quem não possui `orders.read`.
- Alterações de atendimentos vinculados também exigem leitura de Pedidos, evitando obter projeções por outra ação. Retorno de operação repetida usa a mesma filtragem.
- O contexto calcula canWrite com a janela do plano. A interface não solicita sincronização de documentos quando o contexto não permite escrita/leitura de Pedidos.
- Quem tem somente leitura continua consultando o estado já gravado do CRM. Não avança etapa nem conclui atendimento por sincronização; a atualização do documento no CRM depende de uma operação autorizada de escrita.

## Compartilhamento

- Criar, reutilizar, atualizar ou desativar link exige escrita da área e plano com leitura/escrita. Resumos também exigem escrita da Calculadora; resumos de cargas continuam exclusivos do responsável.
- Documentos com preços usam somente orçamento/pedido SALVO e exigem `orders.write`, inclusive se o corpo usar o rótulo `orcamento`. Esse rótulo não permite contornar o acesso de Pedidos.
- `verified-shared-document.mjs` busca perfil/empresa, cliente, linhas, preços, serviços, desconto, acréscimo e crédito nos registros da empresa vinculada ao usuário. Nome, itens e totais arbitrários enviados pelo navegador são ignorados.
- A geração de documentos novos acontece na mesma transação da leitura das permissões/fontes e da criação do snapshot. Uma mudança no vínculo ou nos dados lidos invalida/reexecuta a transação.
- Pedido salvo deve corresponder à revisão `atualizadoEm`/`criadoEm` aberta na tela. Origem ausente, excluída, de outra empresa, revisão diferente ou referência inválida é recusada. Não existe fallback para publicar o corpo livre da requisição.
- Resumos usam referências a linhas existentes em coleções fixas por destino. Transferência usa movimentos reais de entrada marcados como transferência, sem contar entrada e saída duas vezes. IDs repetidos ou caminhos arbitrários são rejeitados.
- Reutilizar uma cópia permanente já criada preserva o snapshot; atualizar reconstrói a partir das fontes atuais. Desativar não depende de as linhas físicas ainda existirem, mas exige a autorização atual. Histórico e revisão concorrente permanecem.

## Comportamento visível e compatibilidade

Orçamento atual ainda não salvo precisa ser guardado/sincronizado e compartilhado pela lista Orçamentos / pedidos. Não se salva automaticamente, para não alterar documento, cliente, estoque ou crédito sem a operação normal do usuário. Se a gravação ainda não chegou ao servidor, o link não é criado.

O documento público passa a ser uma projeção dos itens salvos, com uma linha por item, em vez de aceitar o agrupamento/texto pronto do HTML. O crédito da troca continua como acerto separado do preço comercial: exemplo verificado de R$ 108,00, crédito R$ 27,00 e diferença R$ 81,00. O volume total aparece no resumo; serviços, pacotes, medidas e unidades usam dados persistidos. O formato precisa ser avaliado pelo Muse e Lorenzo antes de publicar.

Nenhuma função de cópia comercial, compra, custo médio ou baixa de estoque foi alterada. A projeção reutiliza os cálculos existentes de documentos/pedidos; não muda as taxas. A disponibilidade das rotas continua condicionada à prévia como antes.

Links antigos continuam consultáveis conforme a política existente de prazo/desativação. Seus snapshots NÃO foram revalidados retroativamente; a marca verifiedSource é atribuída somente à nova geração/atualização pelo caminho seguro. Não foi feita revogação em massa ou migração do banco real. Navegador antigo sem referências de origem deve atualizar a interface; o servidor não volta a aceitar documentos livres por compatibilidade.

## Validação

Build de prévia feito em cópia descartável, sem sobrescrever o fonte HTML rastreado. Os logs finais e o artefato construído são entregues no pacote de revisão.

- Testes novos: leitura sem escrita, falta de acesso a Pedidos, outra empresa, vínculo inativo, plano em consulta, ausência de origem, IDs inválidos/repetidos, documento excluído, revisão antiga, forja de nome/cliente/itens/totais, preservação do crédito e múltiplas modalidades.
- Testes do handler real de compartilhamento com autenticação/banco injetados: negação sem gravação, snapshot construído do servidor, transação, consulta pública e expiração. FINANCE_PREVIEW é habilitado no fixture desses testes; não é teste da configuração publicada nem de verificação real de ID token.
- Regressões: CRM, proposta preservada, fluxo de documentos, crédito, pacotes, interface dos links e atualização/desativação de transferência.
- As contagens exatas da suíte e comandos estão no relatório externo do pacote. A rodada inicial de UI tinha dois fixtures sem o novo helper de origem; o log é preservado e o fixture passou a executar o helper real. Não se enfraqueceu a exigência de origem/autorização para passar testes.

## Fora de escopo e aprovação

Não encerram A3: revogação de token, demais exceções de plano/bootstrap, limites de abuso, revisão independente completa e evidência hospedada continuam pendentes. Também não encerram A2 publicado, A5 demais modalidades/ensaio físico, A6 auditoria integral/CSP, A7 CI reproduzível ou A8 limpeza/piloto. Nenhum teste com dois aparelhos físicos, empresa real ou deploy foi realizado.

Entregar ao Muse para revisão do fonte, patch e logs. Merge/publicação/piloto continuam dependendo de Lorenzo.
