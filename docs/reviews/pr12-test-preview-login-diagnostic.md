# Diagnóstico somente leitura — entrada na prévia de teste

## Situação

Lorenzo relata acesso pelo atalho principal, enquanto o navegador do Muse mostra “Abra com internet para confirmar sua empresa neste aparelho”, também depois de trocar o permalink pelo endereço principal.
A mensagem é emitida no carregador do vínculo offline quando não existe um vínculo válido já confirmado naquele origin. Não identifica, sozinha, o erro online que precedeu o fallback.

## Teste executado

Execução: https://github.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/actions/runs/52387041077
Código do diagnóstico: 0696ce38fc00421bbce67365b732a5879c685477.
Chromium headless do Playwright em runner GitHub, contexto novo por origin, sem senha, token de usuário, login de aplicação ou escrita.

Origins:
- https://madeiras-ensaio-auth-20261227.netlify.app/
- https://6b3291ec336429f9e8aa9a05--madeiras-ensaio-auth-20261227.netlify.app/

Ambos retornaram HTTP 200, título “Prévia TESTE — blocos 1–3 — 3dd7bc2”, navigator.onLine=true e mensagem inicial pedindo e-mail/senha.
O manifesto identifica o projeto sistema-de-madeiras-teste, o site 4052d628-fe08-429b-a457-a69eeb3dc24d e a fonte 3dd7bc2618b02d85583986018e1af10073281d07.

Uma instância Firebase anônima, em memória, tentou uma única leitura de um ID de diagnóstico na coleção membros, sem sessão autenticada. O SDK usou experimentalForceLongPolling=true, como a aplicação.
Resultado esperado, permission-denied:
- origin principal: 1983 ms;
- permalink: 1335 ms.

Isso confirma alcance do Firestore e recusa anônima neste runner. Não prova login, vínculo, permissões do administrador, sessão/revogação ou conectividade no navegador do Muse.

O registro de rede incluiu ERR_ABORTED em Listen/channel junto do encerramento do SDK/contexto do diagnóstico. Não usar esse cancelamento isolado como prova de falha de conexão da aplicação.

A primeira execução do diagnóstico usou um nome de documento reservado (__...__) e recebeu invalid-argument. Foi corrigido para um ID normal antes das conclusões acima. A primeira execução não conta como prova da recusa por regras.
Os workflows de regressão também passaram; nenhuma funcionalidade foi alterada pelos scripts de diagnóstico.

## Achado no código, ainda sem confirmação no Muse

scripts/access-startup-build.mjs aplica limites de 3000 ms às leituras iniciais de validação online.
deadline-exceeded é classificado como erro de rede e pode levar ao carregador offline. Se não houver vínculo previamente confirmado naquele origin, a mensagem do cache encobre o erro online original.
Logo, lentidão na abertura de um navegador novo é uma hipótese concreta. Os tempos medidos aqui não excederam o limite; não declarar essa hipótese como causa confirmada do incidente.

## Integridade dos arquivos servidos

O HTML baixado nos dois origins teve o mesmo SHA-256:
e197dfa60875ffa314b8e61d9cd697395933b0f96b7274ae06b4e2a3d85dec1e.

O manifesto local pré-deploy informa:
17734564043d3709081025f090747f774cdb8ed1af7f20df8e210d69a21001d5.

Os valores diferem. Esta execução não determinou a transformação entre o arquivo local e o HTML servido, portanto não afirma identidade byte a byte com o pacote pré-deploy. Projeto, título e config pública foram conferidos no HTML servido; a igualdade de conteúdo entre os dois origins foi medida.

## Próxima evidência necessária

No navegador que falha: registrar navigator.onLine, código Firebase original, etapa e host/caminho/status/tempo das requisições que falham ou excedem o prazo. Não copiar senha, bearer tokens, cookies ou cabeçalhos de autenticação.
Se o Muse não dispõe de console/rede, registrar esse limite explicitamente. Não trocar regras, permissões, dados ou validações para contornar o problema.

Nenhum deploy, alteração de configuração ou gravação de dados foi feito por este diagnóstico.
