# Revisão dos testes de acesso e entrega dos orçamentos

## Duas falhas confirmadas nas simulações

`tests/budget-active.test.mjs`: a simulação do endpoint só aceitava leitura de
`membros/uid`. O endpoint atual também consulta empresa e plano e resolve as
permissões pelo responsável canônico. Essas leituras e dependências estavam
ausentes da simulação, que retornava 500 em vez do 200 esperado. Os seis
cenários anteriores de migração e consulta já passavam.

`tests/budget-delivery-optional.test.mjs`: a simulação da gravação não fornecia
`creditPrepareSharedDocumentV1003`, dependência acrescentada ao fluxo de salvar.
O código capturava a referência ausente e preservava o rascunho, sem gravar;
por isso as expectativas de orçamento salvo e data falhavam. A verificação
isolada do helper de data já passava.

## Correções dos testes

Somente os dois arquivos de teste foram modificados. Nenhum código operacional,
configuração, regra de acesso, cálculo ou formato de documento foi alterado.

O teste do endpoint usa as funções reais de papel canônico, permissões e estado
do plano, com documentos em memória. Conserva a autenticação simulada e executa
o corpo real do handler em VM. Verifica:

- O controle de ativação continua respeitado; desativado não prepara dados.
- A empresa vem do vínculo, ignorando a empresa diferente enviada no pedido.
- Membro ausente/inativo, identificador inválido e falta de permissão são negados.
- O rótulo legado `admin` não sobrepõe um responsável canônico diferente.
- Funcionário com leitura sem escrita e plano em consulta usam `readOnly:true`;
  funcionário com escrita pode preparar os dados da própria empresa.
- Plano sem leitura é negado; método não permitido não consulta documentos.

O teste de entrega fornece a consulta de crédito como dependência externa;
as verificações anteriores de data e controle de medidas são mantidas. Novo
cenário confirma que falha nessa consulta preserva orçamento e itens, mostra o
motivo e não grava fila/cache. No build de produção, em que essa integração de
crédito é excluída pelo contexto existente, confirma que a consulta não é chamada
e que a data continua opcional. Não foi removida uma guarda para fazer o teste
passar. Os testes próprios de resumo/crédito também foram executados na prévia.
O vínculo da data informada no CRM também só existe no build de prévia; no
build de produção atual, o teste confirma que um objeto CRM simulado não ativa
essa integração ausente. A existência da chamada é conferida contra o marcador
do módulo, preservando a asserção da data informada quando ele está incluído.

## Validação e limites

Build de prévia: 41 scripts válidos. Passaram 62 testes direcionados de acesso,
data, fila de orçamento, empresa, permissões, extras, consulta de crédito e
resumo com diferença da troca. O build de produção também validou 41 scripts
e passou 56 testes direcionados; a rodada da prévia inclui ainda um caso novo
de funcionário com escrita e os cinco testes próprios de crédito.
Nenhum skip. São testes em memória/VM, sem gravação no Firebase real, sem teste
manual em telefone e sem prova de validação real de ID token por esta simulação.

Dois dos 12 arquivos anteriormente pendentes estão corrigidos; os outros dez
continuam para investigação. Isso não é aprovação da suíte inteira e não prova
que os demais resultados sejam todos defeitos de teste.

Logs locais: `/workspace/outputs/budget-active-review-baseline.log`,
`budget-delivery-review-baseline.log`, `budget-review-tests.log` e
`budget-review-build.log`.

Branch `chatgpt/seguranca-assinatura-regras`, sem push, merge, publicação ou
alteração da PR 12.
