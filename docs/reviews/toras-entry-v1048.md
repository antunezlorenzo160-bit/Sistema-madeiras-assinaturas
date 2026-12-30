# Toras — fluxo de lançamento da Calculadora

Pedido de Lorenzo: automatizar a entrada em Compras de toras e Cubagem / mão de obra como a calculadora normal. Confirmou: após lançar, limpar Diâmetro e voltar o foco, manter espécie/comprimento/fórmula e voltar Quantidade para 1.

Branch: `chatgpt/toras-fluxo-calculadora`. Base linear `0632e584737f5ef3e73033479358b904548cbc22`, que contém a aplicação consolidada `d4dd353828ec9bdbe625df3eae7854497ecf83c8` e seu preparador de teste. Nenhuma das correções anteriores foi removida.

## Implementação

- As duas calculadoras usam a mesma rotina de preparo do próximo lançamento: Diâmetro vazio, Quantidade 1, foco no Diâmetro, selecionado e trazido para a área visível mais próxima.
- O registro adicionado mantém a quantidade informada. Só o formulário do PRÓXIMO lançamento volta a 1. Espécie, comprimento, fórmula e preço ficam preenchidos.
- Enter percorre os campos também no celular: Diâmetro → Comprimento → Quantidade → Diâmetro. Em Compras, Enter no preço volta ao Diâmetro. Enter não lança.
- Espaço no computador, dentro dos três campos de medida, usa requestSubmit do formulário da lista e a mesma validação nativa do botão. Não confirma a compra nem registra serviço financeiro.
- Eventos repetidos, composição IME e modificadores são ignorados. Espaços em nomes/preços e controles de outros formulários mantêm o comportamento nativo. Instalação repetida do controlador não duplica o lançamento.
- O mousedown do botão de adicionar mantém o foco do input, para evitar a troca para o botão no toque sintetizado. Nenhum pointerdown ou touchstart é cancelado; arrastar a tela mantém o caminho nativo.
- Compras com confirmação pendente, já confirmadas ou falha de gravação local conservam medidas e quantidade. Medida inválida e preço de mão de obra ausente não limpam o preenchimento.
- Nenhuma alteração de aparência, rótulos dos botões, fórmulas, preços, regras financeiras, quotas, endpoints ou backend.

## Evidência

- Matriz local: 538/538 deploy-preview e 403/403 production-build, zero falhas e zero pulados. Actions do novo SHA ainda não observado neste relatório.
- O workflow agora inclui os testes de toras, compras/mão de obra e versão dos assets, além das regressões anteriores.
- Testes dos formulários reais em jsdom: sequência de lançamento 7 toras, depois 1, total 8; método e preço preservados; foco e limpeza; erros sem limpar; nenhuma confirmação financeira automática.
- Chromium com ES modules e formulários reais do projeto, dados fictícios locais: computador 1200×900 e toque emulado 390×844 passaram. Nas duas telas: 7 e depois 1; Enter só navega; quantidade zero fica preenchida e não entra na lista; nenhuma chamada POST financeira e nenhum erro de página.
- Comparação AST/bytes confirma que volume, fórmulas, preço de mão de obra, agrupamento e sincronização são idênticos ao pai; lista em evidence-toras-entry-v1048/preserved-calculations.json.
- Nenhum sink HTML novo/alterado. Os mapas de campos são fixos e só selecionam inputs internos. Fingerprints A6 dos dois builds atualizados após revisão; históricos preservados. O módulo de toras continua incluído no fingerprint de versão dos assets, para invalidar cache ao ser atualizado.

## Limites e próximo passo

Chromium móvel emulado não comprova teclado físico/IME de um aparelho Android. Sem sessão autenticada no Firebase real nesta rodada. Não houve login, manipulação de dados da empresa, merge main/PR 12 ou deploy. A prévia permanece em d4dd353, aguardando o reteste anterior do Muse.

Auditar este candidato antes de preparar outra atualização. O preparador herdado permanece histórico e fixado em d4dd353; a futura preparação deve apontar para a nova fonte aprovada, sem usar uma ponta antiga e perder as alterações.

Reteste futuro na empresa de teste: lançar quantidades diferentes de 1 nos dois fluxos, conferir que a linha conserva a quantidade original e o formulário volta a 1, digitar o próximo diâmetro sem reabrir o teclado, conferir fórmula/espécie/comprimento/preço preservados e confirmar compra/serviço financeiro somente pelas ações explícitas existentes.
