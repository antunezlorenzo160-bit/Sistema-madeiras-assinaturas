# Conferência de estoque, fila preservada e consulta de limites — v1050

Candidato sobre `0eed269754ff780d67e95716966e65192d7621bb`, preservando a automação de toras em Compras e Cubagem/Mão de obra. A aplicação publicada de teste continua em `d4dd353828ec9bdbe625df3eae7854497ecf83c8`; este trabalho não faz deploy, merge ou PR. Main e PR 12 não foram alteradas por este trabalho.

## Evidência recebida e diagnóstico

O Muse confirmou as entradas separadas de 0,0750 m³ por peças e 0,1000 m³ fechado na empresa de teste. Os carregamentos de 0,1500 m³ e 0,0075 m³ ficaram aguardando conferência, com o banner de envio não confirmado, código 23. As 23 pendências existentes devem permanecer preservadas.

Consulta somente de leitura aos logs do site de teste, intervalo 2026-12-30 20:30–21:35 UTC:

- Nenhuma chamada de `company-offline-stock` encontrada no intervalo consultado. Isso é compatível com bloqueio antes do endpoint, mas não determina qual caminho o navegador real percorreu.
- `company-price-policy`: GET às 21:21:58.709 UTC (18:21:58 -03), HTTP 200, duração aproximada 4,4 s. Requisição `01MB4D9JXND76M58H9NKB9CT6R`. Não houve leitura de credenciais nem escrita na empresa.
- `TimeoutError` de `AbortSignal.timeout` possui código numérico 23. Esse código é compatível com o banner, sem provar a origem exata da falha na sessão do Muse.

No código anterior, cancelar/suprimir a confirmação nativa terminava sem feedback; falhar uma operação anterior da fila impedia o envio da conferência sem explicar esse bloqueio no ponto do clique. Na consulta de limites, erro de rede e exceção local depois de HTTP 200 recebiam a mesma mensagem. Esses caminhos foram reproduzidos localmente; a causa real no navegador do Muse permanece não confirmada.

## Mudanças

### Dar baixa

- Confirmação explícita em diálogo do sistema, compartilhada por Calculadora e Carregamentos. Cancelar/Escape não cria intent nem envia baixa. Clique simultâneo reutiliza a conferência em andamento.
- Mensagem no ponto do clique e aviso DOM acessível mostram confirmação, gravação local, envio, conclusão ou bloqueio. Texto vindo de erros usa `textContent`; não foi adicionado sink HTML.
- Uma falha anterior da fila mostra seu motivo e conserva a ordem e todas as operações. Timeout 23 recebe texto compreensível. Não há descarte nem passagem por erro de resultado desconhecido.
- Pré-checagem somente de leitura do saldo fechado exibido recusa volume insuficiente sem criar intent. É uma orientação de cache, não substitui a transação autoritativa no servidor. Saldo normal por peças não completa saldo fechado.
- Se o cache estiver desatualizado e o servidor recusar com **HTTP 409 e a mensagem específica de saldo fechado insuficiente**, a conferência original fica preservada com uma marca local de recusa. Não é reconhecida como sucesso nem reenviada automaticamente; outras operações podem prosseguir. Esse caso é comprovadamente sem escrita no servidor pela transação existente, que permanece intacta.
- Nenhum timeout, 403, 429, conflito genérico ou atualização local após recibo confirmado recebe essa classificação. Todos conservam os bloqueios existentes. Falha ao persistir a recusa interrompe o envio e restaura o intent original na memória.
- Reavaliar uma conferência recusada exige ação explícita, nova verificação do saldo e aceite do diálogo; reutiliza o mesmo identificador. Reenviar pendências desconhecidas usa o mecanismo existente, incluindo pausas de sessão e de limite de acesso.

### Atualizar limites

- Continua GET com o mesmo endpoint, autorização, validação e prazo de 8 segundos. Nenhuma alteração nas regras de preços ou no POST explícito de salvar.
- Mostra consulta em andamento e evita cliques sobrepostos.
- Distingue falha antes da resposta de erro local ao aplicar uma política recebida. Limites recebidos antes de uma exceção podem já ter sido aplicados; nesse caso a mensagem pede recarregar e não alega que os valores ficaram intactos.
- Diagnóstico copiável inclui etapa, HTTP, código de erro e identificador seguro da requisição, quando disponível. Não inclui token, corpo da resposta, credenciais ou mensagem interna arbitrária.
- O diagnóstico melhora a próxima investigação; **não confirma nem encerra a causa da falha real relatada pelo Muse**.

## Validação local

- Matriz construída separadamente pelos scripts normais: **553/553 deploy-preview** e **418/418 production**, zero testes pulados. Executar o contexto `production` aqui é compilação/teste local, sem publicação.
- Quinze testes novos: diálogo real DOM, Cancelar/Escape, clique duplo, gravação pendente visível, ambos os pontos compilados de Dar baixa, volumes relatados, 23 operações anteriores com timeout e reenvio, recusa explícita com cache obsoleto, persistência, retomada com consentimento, proteção contra classificação indevida, GET/POST e estágios da consulta de limites.
- Cenário local: 0,1500 m³ recusado sobre 0,1000 m³; 0,0075 m³ confirmado deixa **0,0925 m³ fechado**, com **0,0750 m³ normal intacto**, sem ajuste automático e sem baixa duplicada.
- Chromium real, desktop e toque emulado: diálogo HTML modal abre, Escape cancela, toque confirma, foco volta ao botão; **zero diálogos nativos**. Teste isolado da interface, sem Firebase nem sessão real. Não equivale a teste de teclado Android físico.
- Inventário HTML: prévia 159 sinks/154 innerHTML; produção 153/148. Nenhum sink novo ou alterado em relação aos fingerprints já revisados. Novos avisos usam DOM/texto literal. Fingerprints dos artefatos atualizados após revisão dos produtores modificados.

## Reteste necessário após auditoria e autorização

1. Conferir banner e as 23 pendências na sessão original. Não limpar armazenamento, não apagar a fila e não recriar carregamentos.
2. Usar os dois carregamentos já existentes. O insuficiente deve explicar a recusa; o válido deve abrir confirmação. Se uma pendência anterior ainda impedir o envio, registrar o motivo exibido; não contornar falha de resultado desconhecido.
3. Quando o envio seguro concluir, conferir saída de 0,0075 m³, saldo fechado de 0,0925 m³ e saldo normal de 0,0750 m³, sem efeito do carregamento insuficiente. Recarregar e conferir idempotência.
4. Atualizar limites; se falhar, copiar o novo diagnóstico e o horário. Conferir a resposta e etapa antes de atribuir causa.
5. Retestar também a automação de toras de `0eed269`, mantida nesta fonte única.

Cabeçalho residual, avisos nativos de outros fluxos, abreviações e fiscal copiar-e-colar continuam fora deste candidato. Evidências automatizadas nesta pasta são locais; não são atestado de Actions ou de reteste na empresa real.
