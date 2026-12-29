# Cadastro linear — campos ocultos por CSS

Base: `06937771cf434a5383df71f216059081a518bf3e`, branch `chatgpt/auditoria-a3`.
Sem deploy, publicação ou alteração de dados.

## Reprodução direta no navegador

O Codex entrou novamente pelo canal seguro na empresa de teste da URL
principal, ainda com título **blocos 1–6 — 3a0173a** e login revisão 11.
Em Madeiras → m/linear, os campos de nome/código e os botões apareciam,
mas largura e preços não. A leitura DOM/computed style confirmou:
os inputs existiam; seus elementos LABEL tinham `display: none`, sem
atributo hidden. A captura foi inspecionada na conversa, em janela PC.
Nenhum cadastro foi criado, alterado ou excluído nessa reprodução.

## Causa e correção

A regra legada `.cad-regra-linear-v381 label{display:none}` foi criada para
um cabeçalho compacto. Os novos campos de largura e preços ficam dentro
de LABELs, portanto a regra escondia também os inputs.

O acabamento acrescenta seletores específicos para os rótulos das larguras
e do cabeçalho do produto. Os campos antigos usados como espelho de preço,
marcados hidden, continuam ocultos. O cabeçalho antigo de quatro colunas
foi ocultado porque não corresponde mais à estrutura por larguras.

Alteração de produto limitada a CSS em `ui/interface-polish.css`.
Sem alterar resolvedor de preços, serviços, larguras, leitura ou gravação.
O teste usa os construtores/leitores reais do HTML compilado e preserva
produtos independentes, serviços, largura Padrão e valores informados.

## Validação local

- Antes da correção: prova DOM/CSS com o seletor legado ocultando os campos.
  As quatro verificações contra essa regra falharam; as duas de controle
  e leitura passaram. Isso não é prova de falha nativa em quatro aparelhos.
- Depois: 6/6 testes novos, zero falhas/pulados. A seleção das regras screen
  para 360, 650, 760 e 1366 px é projetada no jsdom; não simula layout nativo.
- Matriz completa: **375/375 deploy-preview**, **263/263 production-build**,
  zero falhas/pulados. Production significa somente build local.
- A6: nenhum sink novo/alterado; 159/154 na prévia, 153/148 em production.
  Fingerprints completos atualizados após revisão desta alteração CSS;
  snapshots anteriores e guardas obrigatórias preservados.

Hashes do HTML:
- prévia: `48f737c92c1cd003a17bb26cd8bc153d0a283b94ae76ff3d6a7f4e751576fb07`;
- production: `db4cd6e529b8b4a1823daf4754ea8fbf9a6be95ee8b83721cde1659b7f803564`.

## Estado para o Muse

Codex conferiu diretamente a falha no navegador, a causa no CSS e os testes
locais da correção. O Muse ainda não conferiu este patch. A aparência
corrigida no navegador e no celular continua pendente de uma atualização
de prévia autorizada. O site permaneceu em 3a0173a.

O cabeçalho de Movimentações já possui correção no acabamento 69d5ee8,
mas ainda não foi validado no site atualizado; não foi contado como
resolvido visualmente. O orçamento sem preço e os avisos nativos ficam
em bloco separado. O preparador continua fixado em 27ac416, sem deploy.
