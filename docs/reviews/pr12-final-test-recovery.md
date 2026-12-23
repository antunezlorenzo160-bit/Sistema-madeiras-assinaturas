# Recuperação das cinco pendências finais da suíte de prévia

Branch `chatgpt/seguranca-assinatura-regras`. A demonstração permanece na branch
separada `chatgpt/acesso-demonstracao`. Sem push, merge ou publicação.

## Diagnóstico

Os cinco arquivos restantes tinham 14 cenários reprovados antes dos ajustes;
28 cenários da mesma rodada já passavam.

| Arquivo | Causa confirmada | Correção |
| --- | --- | --- |
| `linear-total.test.mjs` | VM sem o estado de troca consultado no início de `lancar` | Estado comum sem troca explícito; novo cenário nega substitutos enviados diretamente à carga |
| `preview-integration.test.mjs` | `import` ESM era avaliado como script VM; faltavam estado do lote, contexto da carga e agendador | Importação nativa dos módulos reais e dependências atuais da simulação |
| `runtime-efficiency.test.mjs` | VM sem estado de impressão e dos documentos já gerados | Estado explícito e verificações de bloqueio por impressão, romaneio, cópia e foco no formulário |
| `shared-trips-placement.test.mjs` | Atalho do Financeiro realmente ausente; busca textual antiga da lista de painéis protegidos | Restaurado o atalho; guardas verificadas sem depender da ordem/lista textual exata |
| `unit-calculator.test.mjs` | VM de renderização sem fronteiras de troca/crédito; VM de recuperação sem estado de troca | Dependências da simulação atualizadas, mantendo as asserções monetárias e de recuperação |

Não foram removidas as asserções anteriores de 70 metros/R$ 728, saldo e
quantidade desconhecida, transferências, lastros, preços varejo/atacado,
preservação de rascunhos antigos, unidades/qualidade, registro atômico e
falhas de disco/permissão. O estado de troca comum não contorna uma troca ativa:
o cenário novo comprova que ela exige os substitutos no Orçamento, sem gravar
itens ou fila se o destino for carga.

Os componentes de troca/crédito são fronteiras simuladas no teste específico
da tabela por unidade; os testes próprios dessas funcionalidades continuam na
suíte geral. Nenhuma guarda operacional de troca, recuperação ou acesso foi
substituída no código do aplicativo.

## Alteração operacional

`ui/company-finance.html` voltou a oferecer **Abrir viagens em Carregamentos**.
O botão usa o acionamento existente `data-open-shared-trips`, que abre a área
de consulta/edição da viagem. A função existente exige o responsável; a guarda
de funcionário também protege Financeiro, Viagens, compras de toras, mão de obra
e caixa. O servidor e as regras de autorização não foram modificados.

Esse atalho não salva viagem, lança despesa, altera estoque ou muda a cópia
comercial. Não houve mudança de fórmula, preço ou algoritmo de baixa.

Na rodada comercial, um teste de compra carregado pela suíte de viagens exigia
sempre o namespace financeiro de prévia. A asserção agora exige o caminho exato
da empresa no contexto selecionado pelo build: prévia ou produção. Permanecem
as verificações de que uma compra não pode ser editada/cancelada como lançamento
manual sem vínculo. Nenhum caminho ou seletor de ambiente operacional foi
alterado; somente a expectativa do teste passou a atender aos dois contextos.

## Verificação de atualização da tela

O teste executa o callback de atualização real extraído do HTML construído.
Conserva as verificações de tela oculta, aba inativa, lote em andamento e edição
pendente. Acrescenta impressão ativa, romaneio/cópia já gerados e foco em campo
de formulário. Nesses estados, não redesenha a tela; ao liberar o estado,
reconhece a alteração pendente e atualiza uma vez.

## Validação e limites

A rodada focada aprovou 44 testes nos cinco arquivos, sem skips. Build de prévia
com 41 scripts de sintaxe válida. Testes em memória/VM, sem empresa real ou
gravação no Firebase. Logs locais:

- `/workspace/outputs/remaining-review-baseline.log`
- `/workspace/outputs/remaining-review-tests.log`
- `/workspace/outputs/review-suite-final-preview.log`

Depois de concluir o build, a execução padrão `npm test` com JSDOM habilitado
aprovou os 206 arquivos da suíte de prévia: zero arquivos reprovados. Esse
resultado encerra as cinco pendências anteriores de arquivos de teste.
O fonte HTML usado no build foi conferido como idêntico ao fonte rastreado;
os artefatos gerados não são incorporados ao commit.

O número 206 é o resultado do runner para arquivos isolados, não uma alegação
de que todos os cenários possíveis foram executados. Testes opcionais de
emulador e roteiros Python/browser exigem seus ambientes próprios; o resultado
geral Node não substitui as evidências de emulador registradas nas etapas
anteriores ou validação manual em aparelhos.

O build de produção validou 41 scripts e aprovou 109 testes direcionados,
sem skips: integração de preços, atualização da tela, posição/guardas de viagens,
unidades, financeiro, viagens compartilhadas e estabilidade da cópia comercial.
Não foi executada a suíte completa da prévia contra produção: alguns cenários,
como a troca ativa do novo teste linear, dependem de funcionalidades habilitadas
somente na prévia. Log: `/workspace/outputs/remaining-review-production-tests.log`.

Cópia HTML gerada para revisão: `/workspace/outputs/Sistema-madeiras-revisao-final-local.html`.
É um artefato local, não uma publicação ou atualização da PR 12. A cópia depende
dos arquivos/serviços do repositório e não é uma exportação dos registros reais.
Avaliar somente o HTML não comprova o backend ou as regras do Firebase.

Resolver os arquivos reprovados não substitui revisão do Muse nem validação
manual no celular e PC. Também não resolve o limite já documentado da
reconciliação offline: modalidades fora das cargas compatíveis de peças m³
continuam no fluxo legado. Não considerar o sistema aprovado para produção
somente pelo resultado dos testes.
