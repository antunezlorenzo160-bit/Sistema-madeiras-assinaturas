# Prévia integrada — bloco 7 e acabamento A

Fonte fixa preparada: **27ac416f802f10397dd5a15ba7500a86342b904d**.
Ela integra o bloco 7 `19a85fe1fc2b6641565634f23d0ea84d425cacfd`
ao acabamento `69d5ee80e0333380fb7834d7151f93ae202a15fd`.

## Destino e resultado esperado

- Site de teste: `4052d628-fe08-429b-a457-a69eeb3dc24d`.
- Projeto frontend/backend: `sistema-de-madeiras-teste`.
- URL principal: https://madeiras-ensaio-auth-20261227.netlify.app/
- Título novo: **Prévia TESTE — blocos 1–7 + acabamento — 27ac416**.
- Login: **Acesso offline • revisão 11**, preservado.

Este commit prepara a atualização; **não houve deploy**. Na última
observação direta do navegador, a URL principal ainda mostrava os blocos
1–6, fonte 3a0173a. A mensagem nova não foi testada no Firebase real.

## Preparação

O fluxo existente foi preservado: diretório descartável novo, download
da fonte por SHA completo, sobreposição dos preparadores e da revisão 11,
configuração pública validada do site de teste, build completo e verificação
antes de qualquer tentativa de publicação. Não usar deploy direto da branch.

Foram atualizados somente os preparadores de teste e seu teste de isolamento:
- fonte fixa e título em `prepare-test-preview.mjs`;
- fonte/título na chamada existente de `update-auth-test-preview.sh`;
- marcadores dos sete blocos, acabamento e backend em `verify-test-preview.mjs`;
- teste da migração do manifesto antigo para a fonte integrada.

Além dos marcadores anteriores, o verificador exige o helper e o CSS do
acabamento e, no backend, a validação com tipos gerais e a mensagem que
identifica item e opções atuais. O manifesto registra `blocks: [1,2,3,4,5,6,7]`,
fonte integrada, origem do acabamento e origem da lógica.

Continuam recusados projeto/site indevidos, fonte variável como main,
referência pública de produção, guarda de servidor errada, ausência do
login revisão 11, namespace financeiro incorreto ou sink HTML sem revisão.
As fontes antigas 3dd7bc2 e 3a0173a são aceitas somente como manifesto
de origem da migração; não são a nova fonte do produto.

## Validação do Codex

1. Integração do produto: **369/369 deploy-preview e 257/257 production-build**,
   zero falhas/pulados, conforme relatório de integração. São builds locais.
2. Preparadores: **9/9 testes de isolamento**, zero falhas/pulados.
3. `bash -n scripts/update-auth-test-preview.sh`: aprovado.
4. Montagem isolada, partindo do TEMPLATE original e executando todo o
   comando de build existente, com configuração pública fictícia de teste:
   verificador aprovado; manifesto com fonte 27ac416, blocos 1–7,
   revisão 11, projeto e site corretos.
5. O mesmo pacote foi recusado ao retirar o trecho de validação do bloco 7
   do backend e, separadamente, ao retirar o marcador do acabamento.
   Restaurado o pacote completo, o verificador voltou a aprovar.

As duas primeiras montagens experimentais da fixture foram incompletas:
uma reaproveitou HTML linear já compilado e foi recusada por referência
de produção; outra não copiou todas as dependências do backend.
Não foram tratadas como falhas do produto. A prova final usou fonte
original, backend completo e a ordem real do build, sem afrouxar o verificador.

Nenhuma configuração real, credencial ou banco foi usado nessas provas.
O hash do pacote com configuração fictícia não é o hash de um futuro deploy
com a configuração pública real. Nenhum fingerprint de produto foi alterado
por esta preparação.

## Pendência concreta

A revisão automática rejeitou a ferramenta de publicação no site de teste
por faltar autorização explícita para atualizar esse deploy. Nenhuma outra
rota de publicação foi tentada após a recusa. É necessária autorização
específica de Lorenzo para atualizar **somente** esse site de teste.

O executor também não possui sessão/token Netlify. O fluxo previamente
usado depende da sessão autenticada de Lorenzo no Cloud Shell, executando
os preparadores deste commit. Não enviar senha ou token pelo chat.

Após autorização e execução, conferir o deploy ativo por ID, título,
manifesto e login antes de criar o cenário real. Usar cadastros novos
**Teste Codex — tipo da espessura**, sem editar Teste Muse ou os registros
de acabamento. Conferir tipo geral válido; segunda linha com tipo removido;
mensagem exata e rascunho preservado; substituição somente do item indicado;
confirmação única e reabertura sem duplicação.

## Auditoria

- Codex: integração, código, testes e pacote isolado acima.
- Muse: nenhuma nova conferência direta recebida nesta preparação.
- Pendente: mensagem nova no navegador/empresa de teste e conferência
  visual do acabamento atualizado no PC e celular.

Sem merge em main/PR 12, publicação em produção, alteração de regras,
quotas, IAM ou acesso. Os commits usam `[skip netlify]`.
