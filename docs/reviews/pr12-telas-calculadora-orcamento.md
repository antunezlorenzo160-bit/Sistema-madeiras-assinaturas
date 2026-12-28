# Telas — bloco 6: Calculadora em modo Orçamento

Somente branch `chatgpt/auditoria-a3`. Sem merge, publicação ou ativação.
Base: `ed7c480e05d77aac75855c9cbabc1c31d07f30bc` (bloco 5 aprovado no recorte de código pelo Muse).
Código e testes verdes: `8b3b3a3547f88c51b76d62c958e4720113fdb8f1`.

## Causa encontrada e resultado

A Calculadora mantinha uma preferência global de destino em
`destino_lancamento_v1`. Ao aplicar os modos Granel ou m³ fechado, o código
selecionava Orçamento e sobrescrevia essa preferência. Sair da Plaina para
modo incompatível também podia trocar a preferência por Carga. Assim, uma
escolha para m³ se perdia ao visitar outro modo, inclusive no próximo início.

É uma causa concreta identificada no código. Não é prova da sequência exata
que aconteceu no navegador do relato original.

O bloco guarda o destino por modo: m³, m², metros lineares, granel,
m³ fechado e unidade. A preferência fica em
`destinos_calculadora_v1040`, usando o mesmo storage com escopo existente.
Não cria documento no Firebase nem sincronização entre aparelhos.

Na primeira leitura, a escolha antiga válida é migrada para os modos
compatíveis. Sem preferência antiga, permanece Carga para os modos comuns,
e Orçamento para Granel/m³ fechado. Depois dessa migração, cada modo mantém
sua escolha. Dados malformados e valores fora da lista fixa recebem defaults
válidos. A seleção continua atualizando a chave antiga por compatibilidade,
mas as trocas automáticas de modo não a sobrescrevem.

m³ fechado continua restrito a Orçamento. Plaina continua restrita a m³.
Granel lembra uma escolha explícita compatível, em vez de sobrescrever
sempre por Orçamento. A escolha é restaurada ao trocar o modo e reabrir a
sessão. Os controles de acesso existentes continuam ativos; a restauração
também evita escolher um rádio já desabilitado.

## Clareza do fluxo

Quando o destino é Orçamento:
- o botão principal diz **Adicionar ao orçamento**;
- com o contador de pacotes ligado em m², diz **Adicionar pacote ao orçamento**;
- a orientação explica que o item entra no **orçamento em edição**, e que
  finalizar exige abrir Orçamentos e tocar em **Guardar orçamento**;
- o botão **Abrir orçamento para guardar** usa a navegação existente para a
  aba do orçamento atual, sujeita às permissões existentes;
- após inclusão local e encaminhamento à fila, o aviso diz
  **Item adicionado ao orçamento em edição**.

Abrir o orçamento pelo novo botão não grava nem insere um segundo item.
O aviso não afirma que houve confirmação remota ou que o orçamento já foi
guardado como documento final. Os demais destinos mantêm seus rótulos de
lançamento. O texto informa se uma gravação da preferência falhar.

A inclusão continua usando a fila durável existente como único escritor.
Não foi acrescentada uma gravação direta do item. Preços, dimensões,
quantidades, validações comerciais, persistência dos itens e processamento
da fila não foram reimplementados.

## Validação

[Actions 52407278222](https://github.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/actions/runs/52407278222), commit `8b3b3a3547f88c51b76d62c958e4720113fdb8f1`:
- **282/282 deploy-preview**;
- **170/170 production-build**;
- zero falhas e zero pulados em ambos;
- build local completo, uma vez por contexto; nenhum deploy.

São **11 testes novos** em `tests/calculator-budget.test.mjs`:
migração/defaults, preferências inválidas, troca real de modo e reabertura,
restrições de Plaina/m³ fechado, rótulos/navegação sem escrita, contador de
pacotes, inclusão pelo `lancar()` compilado, entrada inválida, falha de
persistência, falha ao guardar preferência e montagem idempotente.

A prova de lançamento usa um item fictício de 3 m² e R$ 30,00: inclusão no
orçamento em edição, fila existente e nenhuma segunda inclusão ao abrir a
tela. Volume é comparado com tolerância de ponto flutuante, e valor em
centavos. O teste não altera a fórmula do produto. Persistência, preços
auxiliares e envio remoto são fronteiras simuladas.

Entraram também nesta matriz os testes existentes de latência do
lançamento, sincronização da fila e unidade. As regressões anteriores dos
blocos 1–5 continuam presentes.

Rodadas intermediárias ajustaram a integração ao ponto atual da fila única,
dependências da montagem simulada do teste e a comparação numérica.
Não foram uma reprodução vermelha da versão anterior do produto.
Os logs incluem a falha de disco injetada pelo novo teste e avisos de
timers/jsdom de testes existentes; não equivalem a prova visual real.

### Artefatos

- [movement-history-evidence-production](https://github.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/actions/runs/52407278222/artifacts/18097725117) — `sha256:a17577e7445e2d34f99ef0072c775d5d2e701b12251b0322c9606db05ee16b22`.
- [movement-history-evidence-deploy-preview](https://github.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/actions/runs/52407278222/artifacts/18096781689) — `sha256:527f9bde73aabb091b6ac5a352c2378c423af37fb7b498606ebc4a3fb1ee853f`.

Retenção do workflow: 14 dias.

## Segurança e limites

Novos avisos e rótulos são escritos com `textContent`. Destino e modalidade
passam por lista fixa; nenhuma preferência é interpolada em seletor CSS.
O novo botão tem metadados da navegação existente, sem handler inline novo.
Os novos helpers não fazem consulta, chamada de endpoint ou gravação no banco.

A6 conferido: nenhum sink HTML novo ou alterado:
- preview: 159 sinks, 154 innerHTML;
- production: 153 sinks, 148 innerHTML.

Revisão dos produtores: novos textos vêm de literais e nomes fixos de modo/
destino; migração lê somente valores enumerados. Os renderers anteriores e
seus escapes continuam responsáveis pelas linhas. Atualizados os hashes
completos em `docs/reviews/pr12-a6-artifacts.json`, preservando os antigos:
- preview: `b54ef5fd6dbb170420865017554917a96509c1cef5ff246c4d0aa46dba743a80`;
- production: `f06f0f32ad9aa78b206ff8b04aec4807f811201da8ebe8f66c1a4047e3a21b27`.

Não houve navegador operacional conectado ao Firebase real nem teste visual
no celular. Ainda é preciso conferir tamanho dos botões, teclado, navegação,
persistência após fechar/reabrir e sincronismo entre duas sessões reais.
Os testes de jsdom executam handlers e funções compiladas com fronteiras
simuladas; não comprovam uma venda real.

A prévia publicada permanece nos blocos 1–3, `3dd7bc2`; não contém
blocos 4–6. Não foi atualizada neste bloco. O login em navegador novo
continua uma pendência separada, sem causa confirmada.

Para a conferência manual futura, usar somente a empresa de teste e itens
fictícios, preservando os registros “Teste Muse” anteriores:
1. Em m³, escolher Estoque 2; visitar Granel e voltar; reabrir e conferir.
2. Em m², escolher Orçamento; lançar, conferir aviso, abrir e guardar.
3. Reabrir Calculadora/Orçamentos e confirmar que há uma única inclusão.
4. Ligar/desligar contador de pacotes e verificar rótulo e quantidade.
5. Conferir Plaina em m³, outro modo e retorno; m³ fechado só em Orçamento.
6. Verificar o fluxo com usuário próprio autorizado e rede offline/online.

Regras, quotas e endpoints intactos. Main permanece
`2fe6d17045b0c21d70d37b5a5c8a9aa78944f435`; branch da PR 12 permanece
`15c59b31254a5cbca4dc33febd8ca25612426a53`, conferidas após o código.
Todos os commits incluem `[skip netlify]`.

Mensagem de mudança de tipo/espessura (item 7) e demais telas não entraram
neste bloco. Este relatório não é aprovação para produção.
