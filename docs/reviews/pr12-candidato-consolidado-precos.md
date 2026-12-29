# Candidato único — blocos 7–9 e correções de preços

Branch: chatgpt/candidato-consolidado-precos.
Pai único: baec66826d353932604493f5de37ea67090c95a6.
Fontes do delta:
- b9d6dd8264034eb84d910dfaa0cce74b23590ee6: campos de preço/largura do metro linear.
- 99b9b4c4e1a84b6f653e176600e9b9e43b3eceb5: orçamento m² sem preço.

Este documento integra o mesmo commit candidato do código. Não há commit
intermediário de merge nem reaplicação da integração do bloco 7.

## Composição

A árvore parte de baec668. Aplicado somente o delta funcional dos dois commits,
com seus testes, conexões do build/workflow e fingerprints revisados.
O CSS libera os rótulos que contêm preços/larguras lineares, preservando os antigos
campos hidden. A validação m² usa o preço resolvido da calculadora e bloqueia
lançamento, guardar e confirmação pendente sem preço positivo.
Documentos históricos não são reprecificados; confirmados/entregues conservam
seu estado e valores. Avisos novos usam textContent.

Mantidos byte a byte com baec668:
- Netlify/Funtions/lib/stock-purchase.mjs: bloco 7, inclusive estoque inicial.
- scripts/company-document-fields-build.mjs: esclarecimento CNPJ/IE, bloco 8.
- ui/interface-feedback.js: acabamento e proteção de rolagem, bloco 9.

Nenhum arquivo de endpoint, regra, quota ou IAM foi alterado. main e PR12 não
foram modificadas. As duas branches anteriores foram preservadas.

## Validação local da composição

Build completo e matriz combinada:
- deploy-preview: 385/385, zero falhas, zero pulados.
- production: 273/273, zero falhas, zero pulados. Somente build/testes, sem deploy.

Inclui os testes das duas fontes e os testes existentes de estoque inicial,
movimentações, compra, tipos gerais m³, confirmação, CNPJ/IE na compilação
e rolagem do helper. CNPJ/IE não ganha um teste específico novo nesta consolidação.
O script Chromium de rolagem permanece disponível, mas não foi repetido aqui
nem faz parte da matriz CI; sua execução local foi documentada no bloco 9.

O inventário A6 mantém os mesmos sinks revisados: prévia 159/154 sinks/innerHTML,
production 153/148. A revisão do delta examinou CSS estático, saída textual,
guardas antes de efeitos e composição dos produtores. Nenhum sink novo/alterado.
Snapshots anteriores, inclusive os das fontes paralelas, foram preservados.
Hashes do HTML deste candidato:
- prévia 4f54c37f3539f3da243ef4a959f2da7cf64715bd99beb65bbed5e3082a6af2cc
- production e9d2bad76791f8d702fa290896ce3c5a45be13bd2a197a5abe5a5145acc64706

O workflow foi habilitado nesta branch, com ambas as novas suítes.
O resultado de Actions posterior à criação deste commit deve ser consultado
na execução vinculada ao SHA candidato; este relatório fixa a validação local.

## Reprodução recebida e situação visual

Relato do Muse na prévia antiga blocos 1–6: m³, Estoque 1, 10 peças de
2,5 × 10 cm × 3 m = 0,0750 m³. Confirmação de estoque inicial recusada com
a mensagem antiga de tipo de espessura; saldo/movimentações zerados e um item
em rascunho. Isso é relato recebido, não nova operação realizada nesta rodada.
A lógica do bloco 7 já presente neste candidato cobre tipos gerais e estoque
inicial, mas sua resolução nesse cenário real ainda exige reteste na prévia.

Cabeçalho residual de Movimentações: correção preservada no acabamento;
continua aberto para confirmação visual na versão publicada correta.
Avisos nativos: guardar orçamento e confirmar pedido deixam de usar alert
direto; outros alert/confirm permanecem no aplicativo. Não afirmar remoção geral.

Nenhum navegador/Firebase real ou registro foi acessado/alterado nesta composição.
A prévia NÃO foi atualizada. Fiscal copiar-e-colar completo, demais falhas
e acabamento visual ainda pendentes não são encerrados por esta consolidação.
Abreviações/ações de apagar da Calculadora ficaram pausadas.

## Próxima etapa, somente após auditoria e autorização

1. Muse audita este commit candidato único.
2. Após aprovação, autorização explícita do Lorenzo e sessão dele, preparar
   atualização exclusivamente do site de teste com título identificando o SHA.
   O preparador antigo fixa outra fonte: não o executar sem revisão da fonte,
   mantendo frontend/backend de teste e login revisão 11.
3. Retestar: entrada m³ confirma e movimenta; preço linear digitável; orçamento
   m² sem preço bloqueado; CNPJ/IE; rolagem preserva preço.
4. Registrar capturas/resultados e declarar o estado do cabeçalho de Movimentações
   e dos avisos nativos. Preservar todos os registros existentes e o rascunho
   do ensaio; não relançar silenciosamente para fabricar evidência.

Sem merge na main/PR12, publicação em produção ou deploy nesta entrega.
