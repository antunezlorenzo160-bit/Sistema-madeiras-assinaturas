# Preparador de teste para a fonte consolidada d4dd353

Estado: pacote construído e validado localmente; nenhum upload ou deploy. Aguardar autorização de Lorenzo, conforme o relatório de auditoria recebido.

## Fonte e destino fixos

- Aplicativo auditado: `d4dd353828ec9bdbe625df3eae7854497ecf83c8`.
- Título: `Prévia TESTE — blocos 1–9 — d4dd353`.
- Site permitido: `4052d628-fe08-429b-a457-a69eeb3dc24d`, madeiras-ensaio-auth-20261227.netlify.app.
- Firebase permitido: `sistema-de-madeiras-teste`.
- Atualização só aceita manifesto anterior 10954d9 ou a própria fonte d4dd353; pontas 320b176 e 597ff14 recusadas.

## Pacote concreto

Fonte extraída por git archive de d4dd353, com os quatro arquivos deste preparador sobrepostos. Configuração pública Firebase obtida do site de teste atual, validada sem buscar token Google ou credencial de serviço. Títulos e configurações do login e do template interno alterados apenas na cópia descartável. Servidor exige credencial do projeto de teste e namespace financeiro FINANCE_PREVIEW=true.

O pipeline completo de build foi executado como deploy-preview na cópia descartável. O verificador exige blocos 1–9, m³ fechado opcional, captura protegida no servidor, reconciliação de volume, aviso novo, correções de foco/tabela/preço e revisão de sinks A6.

No pacote descartável, netlify.toml apenas verifica o HTML pré-compilado e a configuração. Não recompila a aplicação no contexto production do endereço principal deste SITE DE TESTE. O hash do HTML está fixado em scripts/verify-prebuilt-hash.mjs. Arquivo alterado é recusado. Configuração da aplicação, lógica, regras, quotas e endpoints da fonte auditada não foram modificados no checkout deste preparador.

## Verificação

- Preparador/isolamento: 9/9, zero falhas/pulados.
- Pacote isolado compilado: 69/69, zero falhas/pulados. Cobrem estoque fechado, retirada opcional, custo, falta de saldo, fila/reenvio/cache, tabela de entrada e consulta/preços.
- Guarda SHA-256: original aceito; comentário de alteração simulado recusado; bytes originais repostos.
- Não são testes contra Firebase real ou teclado Android.
- checks.json e prepared-manifest.json registram projeto, título, fonte e fingerprints. O commit deste preparador é distinto do SHA da aplicação; o título e reviewedSourceCommit continuam apontando para d4dd353.

## Envio pendente

Pacote local: /workspace/test-deploy-consolidado-d4dd353. Antes do upload, remover o arquivo temporário de configuração e o symlink node_modules; .netlify e arquivos locais já estão no .gitignore. Não executar o script legado update-auth-test-preview.sh, ainda fixado na preparação histórica de seis blocos. O envio previsto usa somente o pacote pré-compilado e o site fixo acima.

Após autorização, conferir novamente o deploy atual, enviar apenas ao site de teste, aguardar ready e comparar HTML/manifesto publicados com o pacote. Só depois confirmar o link e pedir reteste autenticado de entrada fechada, retirada opcional por peças e aviso novo.

Sem merge em main/PR 12 ou publicação no sistema de produção. Nenhuma mudança de dados remotos nesta preparação.
