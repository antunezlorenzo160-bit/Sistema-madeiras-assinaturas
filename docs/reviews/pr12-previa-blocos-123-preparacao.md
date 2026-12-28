# Preparação da prévia isolada — blocos 1–3

Estado: **preparada e validada, ainda não publicada**.

## Destino e fonte

- Site de teste: `madeiras-ensaio-auth-20261227`, ID `4052d628-fe08-429b-a457-a69eeb3dc24d`.
- Firebase permitido: `sistema-de-madeiras-teste`.
- Fonte das correções, fixada no script: `3dd7bc2618b02d85583986018e1af10073281d07`.
- Ferramentas verificadas em `3932664b7a92eaf6d2795f0a81a8fd3bed95f47c`.
- Nenhum merge, alteração de regras, IAM, quota ou credencial.
- O site principal `famous-marigold-4e370d` não é destino deste procedimento.

## Por que a publicação ainda não ocorreu

O Cloud do Codex informa `environment_startup_failed`; a execução de terminal não está disponível.
O conector Netlify disponível fornece o comando de deploy, mas não executa o upload diretamente.
A alternativa preparada reutiliza o Cloud Shell já usado pelo Lorenzo. Nenhum agente externo foi iniciado e nenhuma credencial foi colocada no repositório.

## Procedimento preparado

`scripts/update-auth-test-preview.sh`:
1. Cria um diretório novo na pasta pessoal; preserva os checkouts e arquivos anteriores.
2. Baixa somente a fonte fixada no commit auditado.
3. Usa a sessão Google existente do Cloud Shell para duas consultas GET da configuração pública do aplicativo Firebase de teste. O bearer token fica na memória do processo, sem impressão ou gravação.
4. Valida o projeto, domínio Auth, bucket e identificação do aplicativo; qualquer divergência interrompe.
5. Aplica a configuração pública ao login externo, iframe e módulos das páginas independentes (equipe, funcionário, cadastro, produção, plataforma, contratação e pagamento).
6. Executa o pipeline original uma única vez com `CONTEXT=deploy-preview`, mantendo o namespace financeiro de prévia.
7. Verifica as três correções, as duas configurações principais, a ausência de referências ao projeto de produção nos arquivos públicos e os fingerprints de todos os sinks HTML.
8. Gera `public/sm-preview-version.json` com projeto/site/fonte/hash.
9. Executa o CLI Netlify 23.11.0 com o site de teste explícito e sem repetir o build.

O flag `--prod` do CLI atualiza **somente o endereço principal do site de teste**. O site principal do sistema não é usado. `--context production` preserva o contexto existente das credenciais de backend desse site de teste; não troca o namespace financeiro já gerado como prévia. Nenhum valor da conta de serviço é copiado do site para o pacote.

O diretório `.netlify/` é ignorado no checkout descartável; não é versionado. Não é feito git push nesse checkout.
Se o CLI acusar falta de autenticação, usar o login oficial do Netlify no navegador e informar o erro ao Codex antes de repetir. Não inserir senha, chave privada ou token no chat.

## Versão e dados

O título passa a identificar “Prévia TESTE — blocos 1–3 — 3dd7bc2”. O manifesto permite conferir a fonte sem usar o título V683 como evidência de outra funcionalidade.
Nenhum usuário ou registro é criado, copiado, apagado ou relançado pelo procedimento. Registros “Teste Muse” que estejam em outro projeto não são migrados automaticamente.
As proteções de visitante do Netlify permanecem como estão; caso o navegador do Muse peça login de equipe do Netlify, esse acesso precisa ser resolvido separadamente do usuário Firebase da empresa de teste.

## Validação executada sem deploy

Execução: https://github.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/actions/runs/52333303435

- 5/5 provas de isolamento, 0 falhas/0 pulados.
- Sintaxe Bash validada.
- Pipeline completo concluído com configuração pública fictícia, sem login ou acesso ao Firebase real.
- Login externo, iframe e páginas independentes apontando ao projeto de teste.
- Marcadores dos blocos 1, 2 e 3 presentes.
- Namespace financeiro de prévia confirmado.
- Nenhuma referência `estoque-madeiras-cc4d7` nos arquivos públicos de execução.
- 159 sinks conhecidos, nenhum novo/alterado.
- Flags `--no-build`, `--functions` e `--context` conferidos no help do CLI real; nenhum deploy no CI.
- Hash do HTML com configuração fictícia: `0f232e8ea5c0e4de714338336a7220f769e6ef9a1953209173df160f912dfa61`. O deploy real terá outro hash por usar a configuração pública real.

Artefato: https://github.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/actions/runs/52333303435/artifacts/18065951424
SHA-256 do ZIP informado pelo GitHub: `25f4585fcdcd62bad132fa218453541ce2ab714a0c6aab7b791baa1e3c2800f1`.

As regressões dos blocos anteriores também passaram nos commits das ferramentas, incluindo a execução 52332974782 nos contextos prévia e production-build.

Durante a preparação, o bloqueio detectou páginas independentes ainda com configuração de produção; foram corrigidas no preparador, mantendo o bloqueio. A prova dos módulos também detectou ambiguidade ao analisar argumento separado por vírgula, corrigida analisando o CallExpression. Uma falha posterior do workflow veio de rg ausente no runner e foi resolvida com leitura do help via Python. Nenhuma dessas execuções publicou.

## Próxima etapa necessária

Lorenzo executa o bloco de inicialização no Cloud Shell, usando as ferramentas fixadas acima. Após a saída com ID/URL, o Codex confere o deploy no site de teste e o manifesto. Só então enviar o link confirmado e combinar o usuário próprio do Muse.
Não considerar a prévia publicada ou os testes visuais feitos antes dessa conferência.
