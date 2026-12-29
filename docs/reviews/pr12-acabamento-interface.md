# Acabamento A — botões, navegação e apresentação compartilhada

Base conferida: `cf16664b3c8d705562be3b4f1c96e82924e35e35`, branch
`chatgpt/auditoria-a3`. Este relatório acompanha o primeiro bloco de
acabamento solicitado por Lorenzo. Não representa conclusão de todas as
telas, aprovação visual do resultado novo ou autorização de produção.

## Conferido diretamente pelo Codex no navegador real

URL principal: https://madeiras-ensaio-auth-20261227.netlify.app/

Título observado: **Prévia TESTE — blocos 1–6 — 3a0173a**.
Login observado: **Acesso offline • revisão 11**. Login seguro realizado
com ChatGPT Passwords; credenciais não foram inseridas no chat ou no código.
Empresa da sessão após salvar o nome autorizado: **ChatGPT Teste**,
ID **ensaio-auth-20261227**. “ID não criado” descrevia o cadastro do emitente
vazio; ao salvar, o sistema usou o ID existente da sessão. Não se criou
outro vínculo, usuário ou permissão.

A janela utilizada tinha aproximadamente 1363 × 936 pixels. As imagens
das telas foram inspecionadas na conversa; não há pacote de capturas novas
anexado a este commit. Não houve emulação de dispositivo móvel.

| Tela | Observação na versão atualmente publicada | Alcance desta passagem |
| --- | --- | --- |
| Início | Abertura e atalhos disponíveis após login | Navegação real; identificação resumida de usuário/empresa ainda a avaliar |
| Empresa | Cadastro do emitente vazio; nome salvo e conferido ao reabrir | Formulário e confirmação reais; sem preencher documentos fiscais |
| Madeiras | Duas madeiras fictícias anteriores; formulário longo; salvar limpa os campos sem confirmação junto ao botão | Novo cadastro fictício criado; anteriores preservados |
| Calculadora | Botão Guardar carga verde mesmo desativado; ações de apagar muito destacadas; abreviações pequenas | Seleção, preço-base, cálculo e adição ao orçamento testados |
| Orçamentos | Item de 0,0150 m³ e R$ 15,00; guardar exibe confirmação | Fluxo fictício completo até orçamento guardado |
| Pedidos | Orçamentos e Pedidos ficam simultaneamente destacados no menu | Orçamento novo visível; diálogo Confirmar compra aberto e cancelado |
| Estoque | Físico m³/Estoque 1 vazio; seletores e busca disponíveis | Consulta; sem entrada física nova ou edição de saldo |
| Movimentações | Cabeçalho e cartões de Estoque ainda aparecem; dois seletores de estoque esticam à altura de três linhas de modalidades | Inspeção visual; sem movimentação fictícia nova |
| Gráficos e relatórios | Filtro inclui as duas espécies cadastradas, ambas sem lançamento físico | Conferido visualmente; Financeiro/Caixa não percorridos nesta passagem |
| Carregamentos | Lista vazia e texto “planilha original”; marca grande ao fundo | Navegação e estado vazio; cliente por linha ainda pendente |
| Produção | Abre tela própria, sem valores, com botão Fechar | Abertura e retorno testados; fila vazia |
| CRM | Busca, filtros e ações presentes; tela inicialmente informa atualização | Inspeção de abertura; sem atendimento criado ou envio externo |
| Clientes | Busca e formulário retrátil; lista vazia | Abertura; sem cliente criado |
| Consulta do cliente | Campos e ação de consulta disponíveis | Abertura; sem consultar pessoa real |
| Trocas e devoluções | Origem, busca e ações disponíveis | Abertura; nenhuma troca executada |
| Configurações | Link azul pouco legível; controles extensos | Inspeção visual; sem plano, pagamento ou alteração de acesso |

Não afirmar que todos os botões dessas telas foram testados: ações com
PDF, compartilhamento, exclusão, finanças, trocas, produção com dados e
operações de estoque permanecem fora desta prova operacional.

## Alterações deste bloco no código

O TEMPLATE bruto de `public/index.html` não foi editado. O acabamento entra
no fim da composição já existente em `scripts/pending-preview-build.mjs`,
antes dos artefatos de release/cache, por `interface-polish-build.mjs`.
O helper falha se as âncoras mudarem e não duplica a aplicação.

- Botões nativamente desativados têm opacidade/cursor próprios; botão
  ocupado usa `aria-busy` e mantém aparência distinta. Foco por teclado,
  pressão e controles selecionáveis ganham sinais visíveis.
- Madeiras: a ação validada usa a mesma gravação/mesma fila existentes.
  Mostra “Salvando madeira…”, impede gravação concorrente pelo botão e
  informa sucesso, fila offline ou erro no próprio formulário, com
  `role=status`. Falha de persistência mantém os campos. Falha posterior
  de atualização da tela retém o ID gravado e orienta reabrir antes de repetir.
  Não há mensagem genérica de sucesso por simplesmente clicar.
- Menu: calcula um único destino para as seções compartilhadas. Estoque
  deixa de concorrer com Movimentações; Orçamentos deixa de concorrer com
  Pedidos/Carregamentos. Não modifica handlers de navegação.
- Menu lateral recebe fundo uniforme, mantendo os temas. Links usam cor
  do tema. Remove somente a marca de fundo das telas de trabalho;
  preserva a logomarca do Início.
- Movimentações: oculta título/resumo de Estoque, mantendo busca e
  exportação. Evita os botões de estoque esticados. Modalidades ficam em
  três colunas e alvos móveis recebem no mínimo 44px.
- Calculadora: ações de apagar ficam secundárias; destinos móveis ficam
  em três colunas. Formulários móveis usam fonte de 16px; ações podem
  quebrar linha. Tabelas de cadastro conservam largura legível e rolagem
  horizontal em seu contêiner.

As regras CSS são limitadas à tela; não reformatam os PDFs. Não se alteram
preços, fórmulas, saldos, regras de autorização, quotas, IAM, projetos,
separação de empresas ou preparação isolada da prévia.

## Registro das operações desta rodada

1. Nome do cadastro de emitente salvo como **ChatGPT Teste**, conforme
   pedido expresso de Lorenzo; ID **ensaio-auth-20261227** preservado.
2. Cadastro novo **Teste Codex — acabamento m³**, varejo-base fictício de
   R$ 1.000/m³ e tipo geral Tábua. Saldos iniciais permaneceram em zero.
3. Duas peças de 2,5 × 10 cm × 3 m adicionadas ao orçamento em edição:
   **0,0150 m³ / R$ 15,00**, sem serviços.
4. Orçamento guardado para **Teste Codex — orçamento acabamento**,
   ID **5b03ee8d-8a4d-42de-8e4a-8345103f8641**. A lista mostrou
   “Aguardando confirmação” e reserva sem vencimento.
5. Diálogo **Confirmar compra** aberto e cancelado. A lista continuou
   aguardando confirmação; não foi concluída venda ou entrega.

Os registros novos foram mantidos para revalidação. Não houve exclusão ou
edição de registros anteriores, inclusive das duas madeiras fictícias já
presentes. Não houve envio de mensagens, pagamento ou emissão fiscal.
As operações acima ocorreram na versão **3a0173a**, antes da aplicação
visual deste novo acabamento.

## Validação automatizada local

Executado o build completo de `netlify.toml`, separadamente nos contextos
`production` e `deploy-preview`, e a matriz do workflow existente com os
sete testes adicionais de retorno de interface. Sem deploy.

| Contexto | Testes | Passaram | Falhas | Pulados |
| --- | ---: | ---: | ---: | ---: |
| deploy-preview | 340 | 340 | 0 | 0 |
| production, apenas build local | 228 | 228 | 0 | 0 |

Novas provas: gravação pendente e clique repetido; rejeição remota com
preservação dos campos; fila offline; rejeição de armazenamento local;
falha de renderização após gravação; destino único do menu; integração
idempotente e ausência de sinks HTML sem revisão.

São provas com Node/jsdom e banco simulado, não prova visual em celular.
Os novos testes integram o workflow de regressão; execução remota e seus
links devem ser conferidos após o commit.

### Revisão A6 preservada

Revisados o produtor novo, a alteração do handler e o CSS. Mensagens usam
`createElement`/`textContent`, sem interpolação de HTML ou execução de
conteúdo livre. O inventário completo não encontrou sink novo ou alterado:

| Contexto | SHA-256 HTML compilado | Sinks / innerHTML |
| --- | --- | --- |
| deploy-preview | `3412cb11e06c76dee466285192b1fa8d4f8e7aadb25b11568354affb684c68ad` | 159 / 154 |
| production | `1d1aefed952cc1b5a71f301059e22fbb61f676a996283f4e574f84929a68f0f6` | 153 / 148 |

Atualizados os fingerprints completos com entradas nomeadas
`interface-v1041-*`; os snapshots anteriores e o controle obrigatório
permanecem. `pr12-a6-sink-review.json` não precisou mudar.

## Limites e próximo bloco

- **Conferido diretamente pelo Muse nesta rodada:** nada. Lorenzo encaminha
  este relatório para auditoria independente; não há aprovação presumida.
- **Conferido diretamente pelo Codex:** telas e operações indicadas acima
  na prévia antiga, código e testes locais deste commit.
- **Pendente de teste real:** novo acabamento compilado no navegador,
  larguras de celular, toque/teclado Android e reabertura em outro aparelho.

O clone por HTTPS falhou por certificado; os arquivos da fonte fixa foram
lidos pelo conector GitHub. O commit remoto usa a árvore original como
base e apenas os arquivos deste bloco, com atualização condicionada ao
HEAD esperado. Nenhuma configuração de segurança foi reduzida.

O navegador remoto não alcança o servidor local do executor. Assim, não
foi possível inspecionar o CSS novo em navegador nesta rodada. A URL
principal continua em **3a0173a**; este commit não a atualiza. Não substituir
o preparador de teste por um deploy direto da branch: a fonte continua
fixa e auditada. Preparar a próxima prévia isolada após a auditoria deste
bloco, conferir manifesto/frontend/backend de teste e só então repetir
a revisão visual no PC e em larguras móveis.

Continuam pendentes: retorno de navegação da Calculadora; detalhamento das
abreviações e bloqueio de tipo/espessura; proteção do preço ao rolar;
cliente por carregamento; identificação no Início; detalhes fiscais com
“preparado para o seu emissor”; ações operacionais ainda não percorridas.
Não se promete emissão de NF-e/NFC-e.

Main e PR 12 foram reconferidas intactas em `2fe6d17045b0c21d70d37b5a5c8a9aa78944f435`
e `15c59b31254a5cbca4dc33febd8ca25612426a53`. Commit deste bloco usa
`[skip netlify]`. Sem merge ou publicação.
