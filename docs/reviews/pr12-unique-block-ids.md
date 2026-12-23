# Identificações únicas dos blocos de transferência

## Achado confirmado

O HTML interno construído repetia quatro IDs, cada um compartilhado por um
`style` e seu `script`: `v266-transferencia-somente-quando-ativa`,
`v267-visibilidade-correta`, `v269-transferencia` e
`v278-corrigir-substitui-verde`.

As ocorrências verificadas são as declarações desses blocos; as classes de
estado, seletores de controles e funções não usam os IDs dos scripts. O bloco
de estilo conserva a identificação antiga e o script recebe o sufixo `-js`.
Conteúdo e ordem de todos os estilos/scripts permanecem iguais. Nenhuma regra
de estoque, preço, transferência, madeira verde ou cópia comercial foi alterada.

## Implementação e validação

`scripts/unique-block-ids-build.mjs` é aplicado ao final da construção da
interface por `scripts/pending-preview-build.mjs`. É idempotente e interrompe
o build se faltar um dos blocos esperados ou houver uma âncora ambígua.

`tests/unique-block-ids.test.mjs` inspeciona o DOM completo da página externa e
do iframe com JSDOM, exige IDs únicos, compara o conteúdo e a ordem de todos
os scripts/estilos antes e depois e testa as guardas de construção.

Validação de prévia: build com 41 scripts válidos; 12 testes passaram cobrindo
IDs, formatação e cópia comercial. Outros 24 testes de transferência pública
e documentos/cópia passaram. No build de produção, os mesmos 36 testes
passaram e os 41 scripts também tiveram sintaxe válida. Os testes não executam uma operação comercial
na empresa real.

## Pendências da revisão geral

A execução geral anterior a esta correção apontou 13 arquivos de teste com
falha. Isso não equivale a 13 bugs comerciais confirmados. Exemplo investigado:
`tests/budget-queue.test.mjs` procura a assinatura antiga
`async function sincronizarOfflineOps(){`; a implementação atual recebe
`{automatic=false}`. O recorte do teste fica vazio e gera `ReferenceError`,
sem executar a sincronização pretendida. É necessário recuperar a cobertura
desses testes, mantendo suas asserções de comportamento.

A execução padrão repetida após concluir o build registrou 206 arquivos de
teste: 193 passaram e 13 falharam (nenhum skip). As falhas são as mesmas da
execução anterior à alteração dos IDs: `beneficiado-stock-display`,
`billing-access`, `budget-active`, `budget-delivery-optional`, `budget-queue`,
`calculator-m3-type`, `employee-load-access`, `employees`, `linear-total`,
`preview-integration`, `runtime-efficiency`, `shared-trips-placement` e
`unit-calculator` (todos em `tests/*.test.mjs`). Não foram enfraquecidas
asserções nem removidos testes para obter aprovação. Log local:
`/workspace/outputs/review-full-suite-after-build.log`.

Esta alteração não resolve todas as pendências do relatório do Muse. Nada
foi enviado ao GitHub, publicado no Netlify ou aplicado ao Firebase. A PR 12
permanece separada.
