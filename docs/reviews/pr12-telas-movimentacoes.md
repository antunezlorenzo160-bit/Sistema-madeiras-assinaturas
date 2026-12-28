# Correções de telas — bloco 1: Movimentações

## Escopo e estado

Pedido de Lorenzo: corrigir primeiro Movimentações vazias e o cabeçalho residual do Estoque, preservar os registros “Teste Muse”, provar entrada → movimentação e entregar commits na branch de trabalho. Sem merge ou publicação.

Esta alteração trata somente esse bloco. Busca/soma do Estoque, totais de Orçamentos, filtros dos Gráficos e demais itens da avaliação continuam separados. Não houve migração, recriação ou exclusão de lançamentos reais; nenhuma chamada ao Firebase foi feita pelos testes desta mudança.

## Investigação e reprodução

Base de produto: `d25d19d5257b079c73990bc3fb8e70d8b99caa7f`.

A confirmação de compra/estoque inicial já cria estoque e movimentação na mesma transação. Esse caminho não foi modificado. O teste novo percorre o serviço real com banco transacional simulado, obtém o registro gravado e entrega-o às funções reais de renderização do HTML produzido pelo build.

Reprodução válida anterior à correção: execução [52306802735](https://github.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/actions/runs/52306802735), commit `d457c60d01f4bb3bb1fa2a1d4e94608b2c572b8c`. Foram 50 testes: 45 passaram e cinco falharam, sem pulados.

Falhas reproduzidas:
- Uma entrada linear de 10 metros era gravada, mas o histórico respondia “Nenhuma movimentação registrada no Estoque 1.” O histórico não tinha seletor/delegação para metros lineares.
- Registro m³ já existente, com volume e sem dimensões completas, desaparecia porque os agrupamentos exigiam espessura e comprimento positivos.
- Renderizar diretamente a área visível não solicitava o histórico lazy; só um dos caminhos de navegação acionava esse carregamento.
- Não havia regra explícita para esconder o título/ferramentas do Estoque durante sobreposição das classes de navegação do histórico.

A execução inicial [52306412914](https://github.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/actions/runs/52306412914) também teve dependências ausentes na fixture nova. Isso foi corrigido antes da reprodução acima; esses ReferenceErrors não foram apresentados como defeitos do produto.

Esses casos são reproduções controladas. Não demonstram, por si, a causa de cada registro particular observado por Muse/Lorenzo. A conferência da entrada real no ambiente de teste continua necessária após autorização de uma prévia; esta alteração não publica uma.

## Correção

- Acrescenta Metros lineares ao histórico, à persistência do modo e ao renderizador, preservando Unidades, m³, m², granel e aplainados quando disponíveis no contexto.
- Mostra o registro com a metragem original, produto, espécie, origem/destino e data/hora; não converte metros em m³ nem modifica cálculos do estoque.
- Mantém movimentos m³ incompletos visíveis em grupos de medida não informada, sem inventar dimensões ou regravar dados.
- Solicita o carregador já existente quando o painel do histórico está ativo. O guard por sessão do carregador continua impedindo inscrições duplicadas; não acrescenta polling nem leitura integral no startup.
- Atualiza os estados do cabeçalho na troca de subaba e oculta explicitamente título/ferramentas do Estoque no histórico, inclusive durante sobreposição de classes.
- Integra o acabamento no final das transformações do app e antes da geração dos artefatos/versionamento de cache, preservando a composição anterior e a idempotência.

## Segurança de HTML e preservação de acesso

O acabamento altera dois sinks novos de metros lineares e uma expressão existente de m³ com variantes de prévia/produção: quatro hashes distintos de expressões foram revisados no código pelo Codex.

- Nome do estoque vem de duas opções fixas.
- Espécie, produto, data/hora, origem, destino e rótulos livres passam por `esc`.
- Metros, dimensões e totais usam normalização/formatação numérica.
- As novas ações de cópia/PDF usam atributos literais e `addEventListener`, sem valores livres interpolados em JavaScript.
- No m³, são preservadas as proteções anteriores de texto, `encodeURIComponent` e título de PDF em `data-html-safe-pdf`.
- Os fingerprints completos dos artefatos e dos sinks foram atualizados após essa revisão; as referências dos artefatos A6 anteriores foram preservadas em entradas próprias.
- A revisão é do Codex e não presume aprovação do Muse. Os guards de fingerprint continuam exigidos pelos testes; não foram desativados.
- Não muda permissões, regras Firestore, políticas de quota/admissão, escrita da fila ou serviços de confirmação de entrada.

## Provas automatizadas

O workflow `.github/workflows/movement-history-audit.yml` executa o build uma vez por contexto (deploy-preview e production), sem deploy e sem credenciais Firebase.

Casos novos:
- Estoque inicial de 10 unidades até a tabela real para m³, m², linear e granel, nos dois estoques.
- Compra nova até a movimentação e sua exibição junto do estoque inicial, sem duplicar na repetição.
- Preservação dos registros durante a renderização; separação por estoque/unidade.
- Legado com volume sem dimensões completas.
- Persistência/seletor linear; carregamento apenas com histórico ativo.
- Cabeçalho em classes sobrepostas; idempotência; nomes e fornecedores com caracteres de ataque permanecendo texto.

Também executa regressões de observadores/lazy loading, estoque inicial, compras, fila offline, gráficos, menu/navegação, aplainados e contextos de saída de HTML. A prova de serviço utiliza banco simulado; a prova de DOM usa jsdom e funções do build. Não equivale a um navegador nativo nem a uma gravação no Firebase real.

Resultado final: execução [52308671509](https://github.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/actions/runs/52308671509), commit de código/testes `1af231202d8578c7813d269070092618358fe456`.

- Deploy-preview: 170 testes, 170 aprovados, zero falhas e zero pulados.
- Contexto production, somente build local no runner: 75 testes, 75 aprovados, zero falhas e zero pulados. Não é publicação em produção.
- Inventário de HTML: prévia 159 sinks (154 innerHTML), produção 153 (148 innerHTML), todos com fingerprint reconhecido após a revisão das quatro novas expressões distintas.
- SHA-256 do HTML de prévia: `ce49a1c53084e324eb3329b0c2454b8577c7f6c5502b7ea265a6fb7af792ec3d`.
- SHA-256 do HTML de produção: `a426b21385db4b5797faeee3a5e03b41735c1c9d49d376ba90030b8afaa76c9b`.

Artefatos originais do workflow:
- [Prévia](https://github.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/actions/runs/52308671509/artifacts/18054499003), ZIP SHA-256 `49b64a7d859c7f5a15840168b99f40201a481deaa292faafec1d10f669c10626`.
- [Build production](https://github.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/actions/runs/52308671509/artifacts/18056400341), ZIP SHA-256 `7384626358c7ef6c18aa9e0389f509c5a4852c64e0936ad15a138d9f03f49f5b`.

Cada ZIP contém log do build, TAP dos testes e delta do inventário HTML. Retenção do GitHub configurada em 14 dias; salvar os artefatos para auditoria duradoura.

A execução intermediária [52308317178](https://github.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/actions/runs/52308317178) manteve o bloqueio de inventário até a revisão das expressões alteradas. Também mostrou 23 testes DOM sem dependência explicitada; a configuração do jsdom foi corrigida, e a execução final acima não pula nenhum teste. As falhas de preparação e de fingerprint não foram apagadas nem contadas como aprovações.

## Conferência manual pendente

Após autorização específica de uma prévia, sem apagar ou relançar “Teste Muse”:
1. Abrir Movimentações pelo menu e pelo atalho no celular e no PC; conferir o carregamento/status sem cabeçalho de Planilha sobreposto.
2. Selecionar estoque e unidade corretos; conferir os registros existentes, inclusive linear, e as quantidades contra a fonte.
3. Em ambiente de teste, conferir uma entrada nova no histórico; repetir consulta/reabertura sem duplicar o lançamento.
4. Conferir troca de Estoque ↔ Movimentações, cópia/PDF e registros legados com medida não informada.
5. Se um registro ainda faltar, conferir seu caminho, origem, unidade e confirmação de gravação antes de qualquer proposta de reparo. Não presumir que todos os casos tenham a mesma causa.

Nenhum teste visual nativo, publicação, alteração de dados reais ou aprovação de produção é alegado neste documento.
