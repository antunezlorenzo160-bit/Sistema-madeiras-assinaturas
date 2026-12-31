# Espécie fora da linha da planilha de m³ fechado — v1053

Candidato sobre a aplicação publicada `df9df6747c39411e6c168625e28583fc2470b207`, preservando suas teclas, leitura de respostas e contenção móvel das tabelas. Sem deploy, merge main/PR 12 ou mudança de dados da empresa.

Lorenzo pediu o nome da espécie fora da linha, pois a coluna Madeira torna a planilha de volume fechado comprida demais. A espécie passa a ser um título h4 acima de cada tabela. A tabela mantém somente Espessura, Comprimento, Estado e Saldo. São seções dentro do mesmo painel; não houve conversão das linhas em cartões.

A apresentação agrupa pelo identificador da madeira e pelo nome exibido. Identificadores distintos com o mesmo nome ficam separados. Cada registro mantém sua linha e seu saldo, sem soma, fusão, filtro novo ou mutação dos registros. A busca existente continua literal/normalizada e o estoque ativo continua isolado. Nomes e valores usam DOM/textContent; o nome também identifica a tabela por aria-label, sem novo sink HTML.

O CSS remove a largura mínima antiga de 440px e distribui quatro colunas, permitindo quebra do título e de textos longos. O restante da apresentação e os valores continuam iguais. Nenhuma regra, cota, endpoint, função de servidor ou operação de estoque mudou.

Verificação:

- Build normal em deploy-preview e production.
- Regressões dirigidas de estoque/renderização/inventário HTML: **21/21 em cada contexto**, zero pulados. Inclui teste de preservação de linhas/saldos, identidades de madeira com nomes iguais, texto literal e troca de Estoque 1/2.
- Chromium headless com o modo de execução que permite iniciar o navegador. Fixture local usa estilos da versão publicada df9df67, renderer real anterior/novo, dados fictícios e DOM da seção Estoque. Nenhum login ou escrita remota.
- Larguras 320, 390, 600, 900 e 1200 px, Estoques 1 e 2: espécie fora das células, quatro colunas, última coluna dentro da largura visível, sem rolagem horizontal necessária nos casos exercitados. Testado nome longo e saldo 1.234,5678 m³. Isso não é prova no celular físico nem na sessão da empresa real.
- Capturas locais antes/depois em `/workspace/evidencias-fechado-especie-cabecalho/before-390.png` e `after-390.png`. São fixtures, não telas autenticadas da empresa.
- Inventário HTML sem sink novo/alterado: prévia 159/154 innerHTML; production 153/148. Fingerprints do artefato atualizados após revisão do renderer DOM e CSS.

Próximo passo: auditoria do Muse e, após autorização de Lorenzo, novo preparador fixado neste candidato para atualizar somente o site de teste. Conferir a espécie acima da tabela, nomes longos, quatro colunas e todos os saldos nos dois estoques. Não apagar pendências nem repetir baixa em dúvida. A prévia permanece em df9df67 até essa atualização.
