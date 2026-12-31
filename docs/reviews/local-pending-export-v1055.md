# Exportação local somente de leitura — v1055

Fonte sobre `991ebc0037fbe68b37831b50a67dd4f24daa67c0`. O pedido de Lorenzo é obter fila/carregamentos e identificar nome, id, modo, revisão e reconciliações antes de aplicar 991ebc0. A aba da falha foi perdida pelo navegador do Muse: **não há como recuperar ou certificar a memória daquela aba pela nova página**.

## Entrega e publicação limitada

Nova página `/diagnostico-local/` e módulo independente de exportação. Não inicializa a aplicação, Firebase, Auth, ouvintes ou fila de envio. Pode ser publicada ao lado do aplicativo df9df67 sem carregar/recarregar o aplicativo principal. A montagem do pacote adicional parte de `/workspace/test-deploy-df9df67`: 1.036 arquivos anteriores comparados, nenhum alterado, incluindo HTML, manifesto e funções. Apenas os quatro arquivos públicos novos e um manifesto de diagnóstico são acrescentados. O build desse pacote só executa os verificadores pré-existentes e a guarda de hash; não recompila o aplicativo.

HTML principal preservado: SHA-256 `576f6f6609afd16be5db71784c0947f95401f3e61663c47cc03bf10db0a13b3c`, título/source df9df67. A publicação deste diagnóstico **não publica o runtime 991ebc0**. Sem merge main/PR 12 e sem produção.

## Leituras e arquivo

- O usuário busca as sessões locais e seleciona explicitamente um prefixo. O inventário consulta apenas chaves, não os valores de outras sessões.
- Banco fixo `sm-offline-records-v779`, versão existente 1, store `scopes`. Cada transação é `readonly`. Só lê as duas chaves selecionadas: `sm_offline_ops_v1` e `carregamentos_lancamentos_v1`.
- Confere a existência com `indexedDB.databases()` antes de abrir. Sem suporte, não abre. Se surgir uma atualização/criação por corrida, aborta-a; não cria schema, apaga, migra, grava ou reabre automaticamente dados.
- Se a página tiver um opener da mesma origem com iframe ativo e prefixo correspondente, lê as mesmas duas chaves do adaptador em memória. Sem essa conexão, registra memória indisponível. Abrir diretamente uma nova aba normalmente não oferece opener; isso não é fila vazia nem prova do estado anterior.
- Exporta JSON local com as duas fontes separadas, campos de cada operação, payloads de negócio, carregamentos, reconciliações, comparação exata dos bytes disponíveis e limitações. Não importa nem aplica o arquivo. Comparação igual vale apenas para as duas leituras feitas nesse instante.
- Não lê o localStorage completo, Firebase/Auth, cookies, configuração de serviço ou credenciais. Remove campos sensíveis reconhecidos, valores Bearer/JWT/chaves privadas e credenciais em JSON embutido; registra os caminhos omitidos. Textos sem remoções mantêm seu conteúdo. Não afirmar que o arquivo é um backup importável integral quando há campos omitidos.
- JSON inválido, chave ausente, banco ausente e falha de leitura aparecem como estados distintos. Quantidade desconhecida é null, nunca zero por falha.
- A interface só habilita consultas no host do site de teste. CSP permite apenas os dois módulos e o CSS do diagnóstico, com connect-src none e sem frames. Bloqueia scripts auxiliares injetados pela hospedagem. O download usa Blob local, sem envio do arquivo.

## Verificação

6/6 testes unitários locais, zero pulados: transações somente leitura, chaves limitadas ao prefixo selecionado, ausência/versão desconhecida sem abertura, aborto de corrida de criação, memória indisponível sem falsos zeros, reconciliações e exclusão de credenciais inclusive no resumo.

Chromium com IndexedDB real, contexto isolado e dados fictícios: consulta pela UI, seleção de sessão, download JSON com duas operações/dois carregamentos e ID da reconciliação esperado. Métodos de escrita foram bloqueados após preparar o fixture; nenhuma escrita ocorreu na consulta. Nenhum bootstrap da app ou endpoint foi solicitado. Memória sem opener apareceu indisponível. Valor de senha de teste foi excluído. Host fora do teste e HUD simulado foram bloqueados pela política da página.

Não houve inspeção ou recuperação dos dados reais do navegador do Muse neste desenvolvimento. Não houve novo teste da baixa.

## Instrução de uso após disponibilização

Abrir o endereço do diagnóstico em uma aba separada, no mesmo navegador/perfil que contém os dados atuais. Buscar sessões, escolher o prefixo da empresa de teste, conferir e baixar JSON. Relatar as linhas da tabela (nome/id/modo/revisão), reconciliações encontradas e estados de leitura. Se não houver sessão ou memória acessível, relatar isso sem concluir que a fila da aba perdida estava vazia.

Não recarregar o sistema principal, não clicar em salvar/enviar/Dar baixa e não apagar dados por causa do arquivo. O diagnóstico é evidência para decidir o próximo passo, não autorização de recuperação ou de atualização para 991ebc0.
