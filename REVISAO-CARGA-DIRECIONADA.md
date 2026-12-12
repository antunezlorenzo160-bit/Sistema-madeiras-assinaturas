# Identificação de cargas vindas de pedidos

O fluxo de Produção → Direcionar para a calculadora já grava as peças lançadas na coleção de carregamentos da empresa. A revisão encontrou lacunas de identificação: direcionar não transferia o cliente para o destino e guardar não atualizava a data de uma montagem antiga. Assim, uma carga podia aparecer com nome genérico ou longe do início da lista. Não foi possível confirmar a causa do registro real da captura sem acessar os dados da empresa.

Agora, direcionar preenche o cliente quando a sessão ainda não tem peças. Uma carga já iniciada mantém seu destino. Cada peça direcionada guarda o nome do cliente no vínculo de produção; um destino explicitamente informado continua prevalecendo. O índice pode recuperar o nome pelo pedido vinculado já carregado na empresa ativa para registros antigos sem destino, e a pesquisa também considera os clientes dos pedidos vinculados. Essa recuperação é apenas visual, sem migração ou leitura adicional de documentos.

Guardar atualiza `atualizadoEm` das mesmas peças, usa seus IDs existentes na fila off-line e solicita atualização da lista. Isso traz a montagem guardada ao início. Não cria outra carga, pedido, reserva, pagamento ou baixa. A função permanece síncrona, compatível com Continuar carregamento e Nova carga. Direcionar sozinho continua apenas preparando a calculadora: é necessário usar e lançar as peças antes de guardar.

## Validação

- Build completo e sintaxe dos 40 scripts aprovados.
- 36 testes em sete arquivos: direção real sem lançamento implícito; cliente preservado; fallback em registros antigos; metadados disponíveis off-line; guardar com os mesmos IDs, quantidade e volume; nova sessão sem duplicação; ordenação; permissão de salvar rascunho por funcionário; preservação de conferência, baixas, agendamento de sincronização e processamento em lotes.
- Chromium com dados fictícios, larguras de viewport 390 e 1280: renderer compilado mostra cliente do pedido, Em montagem e ordem recente; busca e limpeza funcionam. O ensaio testa lista e busca, sem autenticação Firebase ou uma sessão completa do aplicativo.
- Nenhum registro real ou estoque foi alterado por ferramentas. A integração off-line foi exercitada com fila e armazenamento simulados; reconexão real entre aparelhos ainda depende de teste da empresa.

Entrega somente na prévia da PR 12. Produção preservada.
