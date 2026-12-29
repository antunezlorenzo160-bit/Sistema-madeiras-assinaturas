# Prévia de teste — preparação dos blocos 1–6

Código da preparação: `511ea51120d78e6236d4ba4cfd549fe583b37c31`.
Base desta tarefa: `c417090ed2b8b6a2d4db3da48ec17900b257ffa2`.
Sem merge ou publicação em produção.

## Situação e escopo

Lorenzo trouxe o relato do Muse: o login em navegador novo funcionou após
a correção do 503, mas a prévia ainda continha somente os blocos 1–3.
Esse estado era intencional durante a correção do acesso, para não alterar
as telas ao mesmo tempo. Agora foi solicitada a conferência visual conjunta
dos blocos 1–6.

Antes desta aplicação, o diagnóstico somente leitura
[52414480020](https://github.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/actions/runs/52414480020) confirmou na URL principal:
- título **Prévia TESTE — blocos 1–3 — 3dd7bc2**;
- manifesto `blocks: [1,2,3]`, loginRevision 11;
- somente marcadores 1–3 presentes no HTML compilado servido;
- backend recusando o token fictício com 401, sem o antigo 503 de projeto.

O login real bem-sucedido é relato do Muse encaminhado por Lorenzo.
Não foi realizado login de usuário pelo Codex.

## Fonte e montagem

A nova preparação usa o commit fixo
**3a0173a20da9f4024f6286532eebc26b1c1f5c9f**, que contém os seis blocos
já auditados no código:

| Bloco | Correção | Auditoria |
|---|---|---|
| 1 | Movimentações | b3ce6b3 |
| 2 | Estoque: busca e saldos separados | 7dd5c4b |
| 3 | Totais do Orçamento | 3dd7bc2 |
| 4 | Gráficos e catálogo | 81371ac |
| 5 | Pedidos e carregamento da lista | ed7c480 |
| 6 | Calculadora e destino por modalidade | 3a0173a |

Sobre essa fonte são sobrepostos os mesmos arquivos da correção de login:
revisão 11 e preparação do backend exclusivamente para
`sistema-de-madeiras-teste`. A guarda normal de produção continua intacta.
Não se usa a versão mais recente da branch como fonte variável do produto.

Título esperado em ambas as interfaces:
**Prévia TESTE — blocos 1–6 — 3a0173a**.

O verificador exige marcadores reais dos seis blocos no app compilado:
histórico, resumo/busca de estoque, modalidade nos totais, catálogo nos
gráficos, diálogo de Pedidos e orientação/destino da Calculadora.
Não basta mudar o título. O manifesto registra `blocks: [1,2,3,4,5,6]`,
fonte 3a0173a, loginRevision 11 e serverProjectId de teste.

A configuração pública pode ser obtida somente do site/projeto de teste
fixos, com manifesto da fonte auditada anterior 3dd7bc2 ou da nova 3a0173a.
Outros sites, projetos ou referências como “main” são recusados.
Não usa token gcloud nem solicita credenciais no chat.

## Validação

[Preparação isolada 52414345618](https://github.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/actions/runs/52414345618),
commit `93ec74ffecc96faac050768d838a6802fccf6ec1`:
checkout separado do 3a0173a, sobreposição do login, build local completo,
presença dos seis blocos, título correto, backend de teste, revisão 11,
sinks revisados e sintaxe/opções da CLI conferidos. **Passou sem deploy**.
O commit posterior 511ea51 acrescenta apenas diagnóstico dos
marcadores servidos; os arquivos de preparação são os mesmos.

[Regressões 52414480102](https://github.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/actions/runs/52414480102),
commit `511ea51120d78e6236d4ba4cfd549fe583b37c31`:
- **333/333 deploy-preview**;
- **221/221 production-build**;
- zero falhas e zero pulados.

Entrou um teste de migração de manifesto antigo para a fonte exata dos
seis blocos, com recusa de projeto/site/fonte indevidos e conferência
do título nas duas interfaces. Os testes anteriores continuam presentes.

Nenhum runtime novo das telas foi escrito neste bloco; trata-se da montagem
da prévia com código já auditado. Os builds normais mantiveram seus hashes
e nenhum sink HTML mudou. A montagem isolada usa configuração pública
fictícia no CI; seu hash não é o do pacote final com a configuração real.

- [isolated-test-preview-preparation](https://github.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/actions/runs/52414345618/artifacts/18098903006): `sha256:a07e0fa6f3399ebc09e6f90a000a86555eee942876da6b08bae01ed3ae347951`.
- [movement-history-evidence-production](https://github.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/actions/runs/52414480102/artifacts/18100425668): `sha256:5c4f1d99fa6849bf4cc1d628f794bcef28e19cac45263df4cd9d9e53a6d7b75e`.
- [movement-history-evidence-deploy-preview](https://github.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/actions/runs/52414480102/artifacts/18099982291): `sha256:992a0c8be93facc34e477616e0aa50ad11374a114ec0dddb64f1b088d9689d5f`.

Artefatos têm retenção de 14 dias. Não contêm chave de conta de serviço.

## Aplicação no site de teste

O ambiente de execução selecionado nesta conversa foi reconferido e
continua indisponível. O conector Netlify fornece comando, não executa
deploy. A atualização precisa ser executada no Cloud Shell, reutilizando
a sessão Netlify de Lorenzo.

O comando abaixo cria diretório novo, baixa a fonte fixa e os preparadores
com hash fixo. Atualiza somente o site de teste
**4052d628-fe08-429b-a457-a69eeb3dc24d**. Não altera dados no Firebase,
não apaga/recria registros “Teste Muse”, não muda regras, quotas, usuários,
variáveis ou produção.

```bash
python3 - <<'PY'
from pathlib import Path
from urllib.request import urlopen
import tempfile, subprocess

ref = '511ea51120d78e6236d4ba4cfd549fe583b37c31'
base = 'https://raw.githubusercontent.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/' + ref + '/'
pasta = Path(tempfile.mkdtemp(prefix='sm-previa-1-6-'))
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

## Conferência após aplicar

URL principal:
https://madeiras-ensaio-auth-20261227.netlify.app/

Não declarar que esse endereço já está atualizado antes de conferir:
1. deploy novo `ready` e ativo no site de teste;
2. título **blocos 1–6 — 3a0173a**;
3. manifesto e seis marcadores presentes no HTML servido;
4. loginRevision 11 e backend sem a recusa por projeto;
5. entrada real do Muse na empresa de teste;
6. conferência visual dos seis blocos, preservando registros anteriores.

A URL principal permanece a mesma. Permalinks antigos continuam apontando
para seus próprios deploys e não devem substituir a URL atualizada.

Main e PR 12 conferidas intactas:
`2fe6d17045b0c21d70d37b5a5c8a9aa78944f435` e
`15c59b31254a5cbca4dc33febd8ca25612426a53`.
Commits desta tarefa incluem `[skip netlify]`.

## Atualização aplicada e endereço confirmado

Lorenzo executou o comando no Cloud Shell. A CLI apresentou erro e
“Deploy não confirmado”, mas a consulta independente ao Netlify confirmou
a publicação. Não foi preciso repetir o comando nem refazer autenticação.
A causa específica do erro de retorno da CLI não foi determinada.

Deploy **6b32fdb690094e1226903fe0**, no site de teste fixo:
- estado **ready**, ativo na URL principal;
- publicado em **29/12/2026 às 00:25:58 UTC**;
- título de deploy com blocos 1–6, revisão 11, fonte 3a0173a;
- 40 funções presentes; nenhum erro registrado no deploy.

A checagem somente leitura foi repetida após a publicação:
[execução 52414480020, tentativa 2](https://github.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/actions/runs/52414480020/attempts/2),
job 162142830902, concluído com sucesso.

Na URL principal, conferido diretamente:
- HTTP 200;
- título **Prévia TESTE — blocos 1–6 — 3a0173a**;
- manifesto com fonte `3a0173a20da9f4024f6286532eebc26b1c1f5c9f`
  e `blocks: [1,2,3,4,5,6]`;
- os seis marcadores também presentes no HTML compilado servido;
- loginRevision 11, frontend e servidor no projeto de teste;
- backend recusa token fictício com **401**, sem o antigo 503 de projeto;
- Firestore anônimo continua recusado com `permission-denied`.

O permalink antigo usado como controle mantém os blocos 1–3 e o 503
original; não deve ser enviado para esta rodada de conferência.

**Link confirmado para o Muse:**
https://madeiras-ensaio-auth-20261227.netlify.app/

Permalink desta atualização:
https://6b32fdb690094e1226903fe0--madeiras-ensaio-auth-20261227.netlify.app/

Isso comprova a versão e a disponibilidade do endpoint, sem entrar como
usuário. O login real da versão anterior já funcionou segundo o Muse;
a entrada e os testes visuais/operacionais dos seis blocos nesta nova
versão continuam a cargo da conferência autorizada na empresa de teste.
Não foi feito merge ou publicação em produção.
