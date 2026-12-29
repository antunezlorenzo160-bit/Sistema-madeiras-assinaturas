# Integração do bloco 7 com o acabamento visual

Destino: `chatgpt/auditoria-a3`, HEAD conferido
`69d5ee80e0333380fb7834d7151f93ae202a15fd`.
Origem integrada: **19a85fe1fc2b6641565634f23d0ea84d425cacfd**,
branch `chatgpt/logica-espessura-bloco7`.

O HEAD mais recente da origem, `7c44644de045fe15912a65ed4bcd4d6e79ad6d87`,
acrescenta documentação. Ela foi consultada, mas esta integração usa
exatamente o commit de implementação indicado por Lorenzo.

## Resultado no código

O módulo de backend e os dois arquivos de testes foram incorporados
integralmente do commit solicitado. No workflow, foram combinadas as duas
alterações: permanecem os testes `interface-feedback`, e entram os testes
de compra/UI e seletor m³ do bloco 7. As duas branches continuam elegíveis
para a matriz de regressões.

O commit de integração tem como pais o HEAD visual e o commit do bloco 7.
A árvore parte do HEAD visual, substituindo somente esses quatro arquivos
e acrescentando este relatório. HTML, CSS, helper de acabamento,
`pending-preview-build`, fingerprints A6 e relatório visual permanecem
iguais aos do acabamento A. Não há sobrescrita da branch de origem,
force push ou integração em main/PR 12.

A validação do servidor passa os tipos gerais cadastrados da empresa ao
mesmo resolvedor usado pela Calculadora. Um tipo geral válido deixa de
ser recusado por não possuir regra específica de espessura. Um tipo
realmente indisponível continua bloqueado.

A nova mensagem informa item, madeira, espessura, tipo do item e opções
atuais do cadastro. Não afirma conhecer um histórico de mudanças que não
foi consultado. A orientação é substituir somente o item incompatível;
os testes verificam rascunho/IDs preservados, zero escritas na recusa e
confirmação posterior sem duplicação. O texto continua apresentado por
`textContent` na interface existente.

## Testes após combinar as alterações

Build completo de `netlify.toml` e matriz do workflow combinada executados
localmente em cada contexto, sem deploy:

| Contexto | Testes | Passaram | Falhas | Pulados |
| --- | ---: | ---: | ---: | ---: |
| deploy-preview | 369 | 369 | 0 | 0 |
| production, somente build local | 257 | 257 | 0 | 0 |

Incluem os sete testes do acabamento e a cobertura do bloco 7: tipos gerais,
tipos removidos, opções vazias, estoque inicial, idempotência, mensagem
limitada e fluxo de erro do backend até o DOM real com banco/HTTP simulados.

O HTML compilado conserva exatamente os hashes do acabamento A:
- prévia: `3412cb11e06c76dee466285192b1fa8d4f8e7aadb25b11568354affb684c68ad`;
- production: `1d1aefed952cc1b5a71f301059e22fbb61f676a996283f4e574f84929a68f0f6`.

Inventário: 159/154 sinks/innerHTML na prévia e 153/148 em production;
nenhum sink novo ou alterado. Os controles A6 permaneceram obrigatórios.

## Empresa de teste e limite da conferência

O Codex reabriu a sessão autenticada na URL principal
https://madeiras-ensaio-auth-20261227.netlify.app/ . O título ainda é
**Prévia TESTE — blocos 1–6 — 3a0173a**. O orçamento fictício
**Teste Codex — orçamento acabamento** permanece visível, aguardando
confirmação. Nenhuma nova operação ou exclusão foi feita nesta passagem.

O preparador existente fixa a fonte em `3a0173a`; não incorpora esta
integração automaticamente. A conferência da mensagem nova na empresa
real de teste não foi realizada, pois o backend integrado ainda não está
publicado ali. Não apresentar os testes Node/jsdom como teste real no site.

A ferramenta de publicação do Netlify foi recusada pela revisão automática:
publicar mesmo no site de teste é uma alteração externa, e a autorização
de testar não foi considerada autorização explícita de atualizar o deploy.
Não se tentou publicar por outro caminho. Além disso, o executor não tem
sessão/token Netlify; o fluxo anterior depende do Cloud Shell autenticado
de Lorenzo. A preparação isolada pode ficar pronta para execução após a
autorização específica de atualização do site de teste.

## Passagem ao Muse

- **Conferido diretamente pelo Codex:** integração de código, matriz local
  acima e versão antiga ainda servida no navegador.
- **Conferido diretamente pelo Muse nesta integração:** nenhuma validação
  nova recebida; o relatório da origem foi consultado como relato.
- **Pendente de teste real:** publicar somente a fonte fixa integrada no
  site de teste, mantendo login revisão 11 e frontend/backend de teste;
  criar cadastros fictícios novos, reproduzir a segunda linha divergente,
  conferir mensagem/rascunho e concluir uma vez após substituir o item.

O teste real usará o prefixo `Teste Codex — tipo da espessura`, preservando
os registros anteriores, inclusive Teste Muse e os cenários de acabamento.
Sem pagamentos reais, comunicação com clientes, emissão fiscal ou mudança
de regras, quotas, IAM ou acesso. Sem publicação em produção.
