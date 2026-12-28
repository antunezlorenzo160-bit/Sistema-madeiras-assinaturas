# Correção do login da prévia de teste — revisão 11

Base de trabalho: `3a0173a20da9f4024f6286532eebc26b1c1f5c9f`.
Código e testes verdes: `3530bce54862c13db4eeed82145a3ad734cea57c`.
Sem merge nem deploy executado por este trabalho.

## Causa do bloqueio confirmada

O endpoint `/.netlify/functions/company-session` da prévia respondia HTTP 503.
Os registros do Netlify mostram esse resultado nos dois origins, entre
20:29 e 21:07 UTC de 28/12/2026, inclusive às 20:49 UTC (horário do print
17:49 no celular). Esses registros comprovam falha no servidor; não permitem
atribuir todas as tentativas a uma pessoa ou navegador específico.

O diagnóstico somente leitura [52409453304](https://github.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/actions/runs/52409453304),
código `6a4a7c29216f2f1dc5a5b126bfb3d5dbba6f854e`, confirmou nos dois origins:
- página HTTP 200 e Firebase público `sistema-de-madeiras-teste`;
- backend HTTP 503, classificado a partir de **Projeto do servidor inválido**;
- Firestore anônimo recusado com `permission-denied`, como deve ocorrer.

A sondagem do backend usa um bearer fictício explicitamente inválido.
Não usa credencial de usuário, não faz login e não grava dados. A função
valida a configuração do servidor antes de verificar o token; sua rejeição
por projeto é reproduzível sem compartilhar senha ou token real.

O código `serverDb()` em
`Netlify/Funtions/lib/platform-auth.mjs` exige o projeto de produção
`estoque-madeiras-cc4d7`. A preparação anterior da prévia trocava apenas
a configuração pública do frontend e não essa guarda do backend.
O servidor rejeitava uma conta de serviço de outro projeto antes de
confirmar o perfil. A credencial secreta não foi revelada pelo conector;
seu conteúdo e seu project_id exato não foram copiados para este relatório.

No frontend, a resposta 503 vira `unavailable`. O fluxo então tenta o
vínculo offline. Em navegador novo, sem vínculo confirmado, esse fallback
esconde o erro original com “Abra com internet para confirmar sua empresa
neste aparelho”. Isso explica a mensagem enganosa mesmo com internet.

## Correção do pacote de teste

A função `prepareTestServer()` altera somente a comparação do projeto
em uma cópia descartável do backend. Essa cópia exige exclusivamente
`sistema-de-madeiras-teste`. A preparação para se o trecho esperado mudou.
Não há escolha de projeto por URL, parâmetro do cliente ou header.

O arquivo normal `platform-auth.mjs` do repositório **continua intacto e
exigindo o projeto de produção**. Os testes executam o inicializador real
em contexto simulado:
- original aceita produção e recusa teste;
- cópia preparada aceita teste e recusa produção/outros projetos.

`verify-test-preview.mjs` agora confere também o projeto do backend, a
revisão 11 do login e as configurações públicas, antes de qualquer deploy.

O pacote de aplicação parte do commit fixo
`3dd7bc2618b02d85583986018e1af10073281d07`, blocos 1–3 atualmente na prévia.
Sobrepõe somente os arquivos de preparação e do login. **Não leva blocos
4–6 nem altera as telas que o Muse estava tentando conferir.**

O script continua fixado no site de teste
`4052d628-fe08-429b-a457-a69eeb3dc24d`. O uso de `--prod` é apenas a URL
principal desse site de teste, para usar suas variáveis de contexto já
existentes; não é o site de produção do negócio.

A configuração pública Firebase é lida da própria prévia e validada contra
o site/projeto/fonte fixos. Não precisa mais de login no gcloud nem de token
Google para obter essa configuração. A conta de serviço permanece no
Netlify, fora do pacote e do diretório público.

## Tempo do primeiro acesso e diagnóstico

Outro problema concreto era o prazo online de apenas 3 segundos. No
diagnóstico, uma leitura anônima de Firestore levou 4124 ms em um dos
origins. Isso demonstra que o prazo pode ser curto nesse ambiente; não
prova que foi o primeiro erro do Muse.

A revisão 11 dá até 15 segundos por leitura inicial quando não há vínculo
confirmado válido salvo. Para uma conta já confirmada neste aparelho,
mantém o prazo de 3 segundos e o fallback offline existente.

O registro salvo escolhe apenas o tempo de espera, nunca concede acesso.
Continuam as verificações de identidade, vínculo ativo, empresa, papel,
política de acesso, sondagens de isolamento e revogação. Não foram
adicionadas tentativas em loop nem consultas periódicas.

Se online e offline falharem, o erro final preserva código e operação
online e informa o prazo/estado online do navegador. O diagnóstico usa
códigos/operações fixos, sem senha, token, cookie, e-mail ou mensagem privada
do servidor. A tela identifica **Acesso offline • revisão 11**.

## Validação

[Regressões 52409767160](https://github.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/actions/runs/52409767160),
commit `3530bce54862c13db4eeed82145a3ad734cea57c`:
- **332/332 deploy-preview**;
- **220/220 production-build**;
- zero falhas e zero pulados.

Inclui 10 testes novos do primeiro acesso: abertura online após 4 segundos
sem cache; timeout em 15 segundos e resposta tardia sem abrir; fallback
de 3 segundos com vínculo confirmado; bloqueio de cache inválido;
recusa explícita do servidor; sondagem anônima exposta; falha de perfil
sem vazamento de mensagem privada; seleção do prazo; diagnóstico seguro;
montagem idempotente sem modificar o app embutido.

Também executa testes existentes de acesso offline, sessão do responsável,
revogação e aviso de erro. Os testes de isolamento do pacote agora cobrem
a guarda do servidor e a aplicação estritamente no site/fonte fixos.

[Preparação isolada 52409767226](https://github.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/actions/runs/52409767226):
- checkout separado do **3dd7bc2** e sobreposição somente do login;
- build local completo com configuração pública fictícia de teste;
- verificação `loginRevision: 11` e
  `serverProjectId: sistema-de-madeiras-teste`;
- sintaxe shell e opções da CLI conferidas;
- **nenhum deploy**.

Os testes de credencial usam mocks, não uma chave real. Os testes de
abertura simulam SDK, temporizadores e fronteiras de autenticação.
Nenhum teste realizou login de usuário na prévia. A preparação comprova
a montagem do pacote, não uma publicação ou acesso real pós-correção.

## Segurança A6

Nenhum sink HTML novo ou alterado. A mudança de erro passa pelo texto
existente da interface. Revisados os produtores: códigos e operações
enumerados, prazo numérico e estado de rede booleano.

Hashes completos atualizados, com os anteriores preservados:
- preview: `d0eee238e5790cc60b27220bd50358e244e0f5fc77dc912ad9c0e616fae20e33`,
  159 sinks / 154 innerHTML;
- production-build: `bfbfa9852c450fce6291042f2490dbf5d30d0e5c7b6455df0e9720703f6d47e8`,
  153 sinks / 148 innerHTML.

Esses hashes são dos builds normais de regressão. O pacote com Firebase
de teste tem hash próprio registrado pelo manifesto de preparação; não
confundir com o HTML servido após processamento do Netlify.

## Evidências

- [movement-history-evidence-production](https://github.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/actions/runs/52409767160/artifacts/18097571855) — `sha256:3bf3e60b5225b9e9f6f4859cf5412d4c6f235b2888458e091421b20e909981b9`.
- [movement-history-evidence-deploy-preview](https://github.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/actions/runs/52409767160/artifacts/18096899609) — `sha256:ada05ebd662d3cf0d2e0d838e08eed3d697df019ad183e0c6e8c18fb4097978c`.
- [isolated-test-preview-preparation](https://github.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/actions/runs/52409767226/artifacts/18096149111) — `sha256:412aaf7d7bccfe9d2f8230dbf5dead7c9c8df6fe328c4300c7b71d5153ac7c43`.
- [test-preview-connectivity](https://github.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/actions/runs/52409453304/artifacts/18097661550) — `sha256:d9d6764539a0052c7e288a10489593477dad126e84658cc4a59709c56bb4defd`.

Retenção dos artefatos: 14 dias. Os registros consultados não alteraram
variáveis do Netlify, regras Firestore, quotas, IAM, usuários ou dados.
Nenhum segredo foi copiado para a branch ou artefatos.

## Comando de aplicação no Cloud Shell

O ambiente de execução compartilhado desta conversa está indisponível.
O conector de deploy retorna um comando, não executa o deploy. Por isso,
foi necessário executar no Cloud Shell o comando revisado abaixo.
Ele cria diretório novo, monta a fonte fixa e atualiza **somente o site de
teste**. Reutiliza a sessão existente do Netlify.

```bash
python3 - <<'PY'
from pathlib import Path
from urllib.request import urlopen
import tempfile, subprocess

ref = '3530bce54862c13db4eeed82145a3ad734cea57c'
base = 'https://raw.githubusercontent.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/' + ref + '/'
pasta = Path(tempfile.mkdtemp(prefix='sm-login-'))
arquivos = [
    'scripts/update-auth-test-preview.sh',
    'scripts/prepare-test-preview.mjs',
    'scripts/verify-test-preview.mjs',
    'scripts/access-startup-build.mjs',
    'public/access-startup-deadline.mjs',
    'public/access-startup-policy.mjs',
]
for arquivo in arquivos:
    with urlopen(base + arquivo, timeout=60) as resposta:
        (pasta / Path(arquivo).name).write_bytes(resposta.read())
subprocess.run(['bash', str(pasta / 'update-auth-test-preview.sh')], check=True)
PY
```

Depois, conferir o deploy e o manifesto. Repetir a sondagem com token
fictício: deve ser recusada como token inválido (401), sem o 503 de projeto.
Isso ainda não prova o login de usuário: o Muse deve entrar por canal
seguro na empresa de teste e conferir as telas. Não enviar senha, token
ou arquivo de conta de serviço no chat.

Antes da aplicação, a prévia era o deploy `6b3291ec336429f9e8aa9a05`,
revisão 10. O resultado da aplicação está registrado abaixo.
Produção continua fora do escopo. Main e PR 12 permanecem nos hashes
`2fe6d17045b0c21d70d37b5a5c8a9aa78944f435` e
`15c59b31254a5cbca4dc33febd8ca25612426a53`.
Todos os commits usam `[skip netlify]`.

## Aplicação confirmada e checagem posterior

Lorenzo executou o comando no Cloud Shell. Conferência pelo conector Netlify:
- site `4052d628-fe08-429b-a457-a69eeb3dc24d`;
- deploy **6b32f40706ab029647d1aa79**, estado **ready**, ativo;
- publicado em **28/12/2026 às 23:47:20 UTC**;
- título de deploy: blocos 1–3, login rev11, fonte 3dd7bc2;
- 40 funções presentes.

O diagnóstico somente leitura foi repetido após a atualização:
[execução 52409453304, tentativa 2](https://github.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/actions/runs/52409453304/attempts/2),
job 162124904834. Mesma sonda sem credencial real, sem login e sem escrita.

| Origin | Página | Backend com token fictício | Firestore anônimo |
|---|---|---|---|
| URL principal atualizada | 200 | **401 invalid-token-rejected**, sessionRequired true | permission-denied |
| Permalink antigo 6b3291ec… | 200 | **503 server-project-mismatch** | permission-denied |

A recusa 401 do token propositalmente inválido é o resultado esperado.
Comprova que o bloqueio por projeto deixou de ocorrer na URL principal,
preservando a recusa de autenticação inválida. Não comprova ainda login de
usuário, confirmação real de perfil ou testes visuais do Muse.

**Usar a URL principal atualizada:**
https://madeiras-ensaio-auth-20261227.netlify.app/

Permalink novo, se necessário:
https://6b32f40706ab029647d1aa79--madeiras-ensaio-auth-20261227.netlify.app/

O permalink antigo continua servindo o deploy antigo com erro; não deve ser
reutilizado pelo Muse. Próximo passo: login no navegador novo com acesso
autorizado à empresa de teste, por canal seguro. Produção permanece fora do
escopo.
