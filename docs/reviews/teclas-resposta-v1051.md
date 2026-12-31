# Teclas de lançamento e leitura de respostas — v1051

Candidato sobre a aplicação auditada/publicada `f7552723341748f9b74619c48d40c6bd1b93aeda`, branch `chatgpt/teclas-resposta-fila`. Sem deploy, merge ou PR. Main/PR 12 e o sistema de produção não foram alterados por este trabalho. A prévia permanece em f755272.

## Decisão de Lorenzo aplicada

Nos campos de medidas da calculadora de peças e dos dois fluxos de toras (Compras e Cubagem/Mão de obra):

| Contexto | Lançar linha | Avançar campo |
| --- | --- | --- |
| Computador | Enter | Espaço |
| Celular | Dois pontos consecutivos (`..`) | Ação Sig./Enter do teclado |

Nomes, descrições, busca de seletores, botões e confirmação financeira continuam com sua operação própria. Em toras, o campo de preço da compra mantém a navegação para Diâmetro; o atalho de lançamento atua nas medidas. As teclas lançam a linha pelo mesmo botão/formulário existente; não confirmam compra, financeiro ou estoque.

Após lançar com sucesso, permanece o fluxo anterior de limpeza: Largura nas peças; Diâmetro e quantidade 1 nas toras, preservando espécie, comprimento, fórmula e preço. Falha de validação não limpa a medida. O foco é preparado para digitar. A versão móvel avança também em Volume fechado e Pacotes, interceptando o antigo Enter que lançava ou desfocava esses campos. Campos de unidade criados após a inicialização recebem o suporte ao focar, sem novo observador.

O atalho de dois pontos é compartilhado, com janela de 600 ms e deduplicação keydown/beforeinput. Usa o valor anterior ao primeiro separador e conserva decimal existente. Ponto único continua edição; dois pontos no computador não lançam. A identificação de contexto móvel usa ponteiro coarse ou largura até 900 px, seguindo o critério existente. Teclado físico acoplado ao celular e janelas de computador estreitas exigem reteste do contexto escolhido pelo navegador.

## Resposta HTTP 200 / código 23

Os dois IDs fornecidos pelo Muse foram consultados somente para leitura. `company-price-policy` respondeu HTTP 200 com 527 bytes no edge, em aproximadamente 4,25 s e 4,02 s. Isso não comprova entrega/leitura completa pelo navegador. O diagnóstico do Muse situa a falha em `response.json()`, antes de aplicar a política, com TimeoutError/código 23.

O código anterior mantinha o mesmo AbortSignal.timeout ativo após receber os cabeçalhos. Esse sinal também pode abortar a leitura do corpo. O mecanismo foi reproduzido localmente com corpo atrasado; o erro na sessão real ainda requer reteste para verificar se esse é o único problema.

Foi criado um leitor JSON com prazos separados, ambos limitados e sem repetição automática:

| Chamada | Até cabeçalhos | Leitura JSON após cabeçalhos |
| --- | --- | --- |
| Consulta/salvar limites | 8 s, como antes | 15 s próprios |
| Autorização da fila | 15 s, como antes | 15 s próprios |
| Conferência de estoque | 20 s, como antes | 15 s próprios |

O timer de cabeçalhos é cancelado ao receber a resposta. A leitura recebe seu próprio timer, cancelado ao concluir ou falhar. O resultado HTTP e as validações de conta, empresa, autorização e payload continuam obrigatórios. Nenhuma cota, regra de preço, endpoint, função de servidor, política de reenvio ou concorrência foi alterada. Resposta 429 mantém o bloqueio de frequência existente; não há reenvio automático do POST.

A autorização da fila precisa terminar de ler e validar a resposta antes de permitir qualquer gravação. No erro, o diagnóstico da conferência agora distingue autorização, leitura de resposta e gravação dos dados. Conserva código, HTTP e ID quando disponíveis. Não passa por uma operação sem confirmação nem apaga intents.

## Evidência e limites da fila real

O relato menciona 23 pendências preservadas e 3 pendências no aviso da tentativa. O código desta mudança não leu nem alterou o armazenamento da sessão real; não é possível concluir daqui quais operações já foram confirmadas. Preservar o inventário atual, sem limpar dados e sem recriar a baixa.

Também foi encontrado um HTTP 409 de `company-offline-stock` às 22:39:04 -03, requisição `01MB4W0B6HQ3Z14T0CSRY1JZ4W`, duração aproximada 3,44 s. Sem payload ou identificação da carga, esse registro não determina qual conferência foi recusada. Não atribuímos automaticamente o erro da fila à consulta de limites: as etapas agora podem ser separadas no próximo diagnóstico.

## Verificação local

- **573/573 deploy-preview e 438/438 production**, zero pulados. São compilações/testes locais, sem publicação. Cobrem também os blocos anteriores e estoque fechado.
- Leitura atrasada ultrapassa o prazo inicial de cabeçalhos e conclui dentro do prazo próprio do corpo. Corpo/cabeçalhos travados terminam com diagnóstico e uma única requisição. JSON inválido e 429 preservam suas semânticas.
- Fila sintética com 23 operações anteriores: autorização com corpo atrasado termina antes de gravar, segue FIFO e reutiliza o identificador da baixa uma única vez. Corpo travado preserva toda a fila, não grava e não chega à API de estoque.
- Chromium real automatizado: toras nos dois formulários, desktop 1200×900 e toque emulado 390×844. Enter/Espaço e Sig./dois pontos passaram, com limpeza/foco, preservação de medidas e preço, rejeição de quantidade inválida e zero POST financeiro.
- Calculadora de peças: teclado extraído do artefato compilado acionou o mesmo botão uma vez e conservou o decimal no contexto desktop/toque. Esse fixture usa contador no botão, não realiza lançamento de negócio nem gravação no Firebase.
- **Não houve teste em teclado físico nem no teclado Android real.** Essa parte do pedido depende de Lorenzo/Muse nos aparelhos, após auditoria e atualização autorizada da prévia.
- Inventário HTML permanece em 159 sinks/154 innerHTML na prévia, 153/148 em production. Nenhum sink novo ou alterado. Fingerprints do artefato atualizados após revisão dos produtores.

## Reteste necessário

1. Após auditoria, preparar atualização própria apontando para este candidato, com autorização de Lorenzo. Não usar preparador antigo fixado em outra aplicação.
2. No computador com teclado físico, nas três calculadoras: Espaço avança nas medidas; Enter lança uma linha. No celular real: Sig. avança sem lançar e dois pontos lançam uma vez. Conferir limpeza e foco, inclusive com número decimal.
3. Na sessão original da empresa de teste, preservar todas as pendências atuais. Retomar envio pelos controles existentes; registrar a etapa/HTTP/ID se houver erro. Não recriar ou apagar carregamentos para contornar a fila.
4. Baixa válida de 0,0075 m³ deve confirmar uma vez, deixando 0,0925 fechado e 0,0750 normal. A carga de 0,1500 deve continuar recusada com motivo claro, sem usar o saldo normal para completar a falta.
5. Atualizar limites; resposta lida corretamente deve aplicar a política. Se falhar, copiar diagnóstico e horário. Não declarar a falha original encerrada apenas pelos testes locais.

Cabeçalho residual, avisos nativos dos outros fluxos, abreviações e fiscal copiar-e-colar permanecem fora deste candidato.
