# Estoque beneficiado e faixas de preço da calculadora — testes

Branch `chatgpt/seguranca-assinatura-regras`. Nesta etapa foram alterados apenas
dois arquivos de teste e este relatório; nenhum preço, saldo ou código operacional.
A demonstração continua separada em `chatgpt/acesso-demonstracao`.

## Estoque beneficiado

O teste já confirmava 153 peças e 51,90 m², com 16 pacotes informados separados
das peças cuja quantidade de pacotes é desconhecida. Falhava ao identificar as
entradas: procurava IDs interpolados diretamente no JavaScript do clique.

A proteção anterior de HTML mudou os acionamentos para argumentos em atributos
de dados e código de clique estático. O teste agora lê esses atributos e exige
que todos os IDs continuem presentes, associados ao Estoque 2. Não foi restaurada
a interpolação antiga nem removida a asserção de entradas disponíveis.

Novo cenário JSDOM executa o clique real das linhas da tabela, incluindo um ID
com aspas e aparência de código. Confirma o estoque e IDs recebidos literalmente,
sem execução de script ou criação de atributos/elementos indesejados. O mock de
escape passou a cumprir o contrato de escape HTML usado pelo renderizador.
Todas as asserções anteriores de peças, pacotes, área e preservação do estoque
continuam ativas. Quantidade parcial não inventa um pacote completo.

## Calculadora m³

Dois cenários ainda consideravam somente espessuras exatas: para 3 cm esperavam
o preço-base, apesar de existir uma faixa a partir de 2,5 cm. O código atual
`m3BandRows` e o teste já existente “progressive thickness bands retain base
below first rule and inherit until next threshold”, em
`tests/document-pricing.test.mjs`, estabelecem a regra progressiva.

O cenário de preço-base agora usa 2 cm, abaixo da primeira faixa. Foram mantidas
as asserções de preço-base, exceção de bitola, atacado e catálogo antigo. Para
3 cm com Tábua selecionada, o teste exige a faixa herdada de 2,5 cm: varejo
2310 e atacado 2090 após largura/comprimento. Abaixo da primeira faixa, a mesma
tipagem geral mantém o preço-base 1800/1500.

Novo cenário compara a função real da calculadora com a consulta de preço do
catálogo em 2; 2,5; 3; 4,99; 5 e 6 cm. Exercita troca entre Tábua, Forro e
Prancha, exceção de largura, acréscimo por comprimento e passagem à próxima
faixa. O catálogo deve permanecer exatamente inalterado depois da consulta.

Não houve mudança em `document-pricing.mjs`, no seletor ou na função de cálculo.
Alterar a política comercial para espessuras exatas seria outra decisão; esta
etapa apenas verifica o comportamento progressivo já implementado.

## Validação

Na prévia, passaram 19 testes focados de estoque, calculadora e precificação,
sem skips, com JSDOM habilitado. Os mesmos 19 testes passaram no build de
produção, também sem skips. Cada build validou 41 scripts. Não foram usados
registros ou aparelhos da empresa real.

Log local: `/workspace/outputs/stock-calculator-review-tests.log`. Falhas originais:
`/workspace/outputs/stock-calculator-review-baseline.log`.

A execução geral foi repetida depois do build de prévia: 201 dos 206 arquivos
passaram e cinco falharam. As pendências confirmadas são `linear-total`,
`preview-integration`, `runtime-efficiency`, `shared-trips-placement` e
`unit-calculator`, todos em `tests/*.test.mjs`. Essa execução não é uma
aprovação da suíte inteira. Log:
`/workspace/outputs/review-suite-after-stock-calculator.log`.

Dois dos sete arquivos anteriormente pendentes foram corrigidos. Os demais
cinco continuam para investigação. Sem push, merge, publicação ou alteração da
PR 12.
