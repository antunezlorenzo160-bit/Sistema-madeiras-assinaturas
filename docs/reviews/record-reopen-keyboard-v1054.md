# Reteste: conexão local fechando e navegação com lançamento bloqueado — v1054

Candidato sobre `ef16f053796a3782fcbe031bfd03b6eebf405683`, preservando a espécie acima da tabela de m³ fechado. A aplicação publicada continua em df9df67. Sem deploy, merge main/PR 12 ou alteração de dados da empresa.

## Aba real: prioridade de preservação

O Muse confirmou a aba exata da falha ainda aberta e sem recarregar. A mudança para o navegador na nuvem aconteceu antes da tentativa. A carga de 0,0075 m³ está conferida no aparelho/pendente e o aviso é de banco local fechando. Não há prova de que a última versão da pendência chegou ao disco. O aviso de nova versão foi adiado.

**Não atualizar/recarregar/fechar essa aba, não repetir Dar baixa e não limpar dados.** Aplicar este código por reload agora pode descartar estado que ainda só existe em memória. A recuperação desta sessão não foi executada e não é autorizada automaticamente pelo candidato.

Próximo pedido ao Muse, somente por leitura na mesma aba:

1. Salvar cópia de segurança dos dados de negócio em memória, especialmente fila e carregamentos, excluindo tokens/credenciais e sem exportar o localStorage inteiro.
2. Comparar o identificador, revisão e conteúdo do comando da baixa de 0,0075 em memória com o registro exato da fila no IndexedDB `sm-offline-records-v779`, object store `scopes`, chave `[prefixo da sessão, 'sm_offline_ops_v1']`. Não criar ou migrar banco para fazer a inspeção; se não conseguir acessar por leitura, parar e relatar.
3. Informar se `packetRetrySaveV778` existe no DOM, mesmo oculto. Não clicar.
4. Relatar caminho do backup, identificador/revisão/modo e se os dados coincidem. Presença do mesmo ID sozinha não prova que todo o estado da sessão esteja salvo nem autoriza reload.

Nenhum script de gravação, patch na sessão antiga ou importação de backup faz parte desta entrega. É necessário revisar o resultado dessa leitura antes de decidir o procedimento da aba viva.

## Alterações no candidato

### Teclas das peças

O handler de navegação retornava quando Lançar estava desabilitado, permitindo a execução dos handlers antigos e do comportamento nativo do input numérico. Agora Espaço no contexto de computador continua avançando nas medidas mesmo com o botão desabilitado, mantendo os valores. Enter é consumido; quando não pode lançar, mostra aviso DOM orientando preservar a página e salvar sem lançar novamente. Não habilita o botão nem passa pelas travas de persistência.

A modalidade visível passa a ser lida das classes já aplicadas no DOM (`modo-fechado-v387`, `calc-unit-v912`). O script clássico não depende mais de `modoMedida`, que pertence ao módulo interno. Mantém avanço correto em m³ fechado e unidade.

A classificação celular/computador continua a mesma do candidato auditado. Sig./dois toques na tecla `.` no teclado virtual real permanecem sem prova. O texto `2:5` contém dois-pontos `:`, que não equivale a dois eventos de ponto; não foi convertido em número ou tratado como lançamento sem prova do gesto usado. Não declaramos esse item resolvido em hardware real.

### Conexão do banco de registros

`openRecordStoreV779` guardava um handle permanente. Ao receber InvalidStateError na criação da transação, repetia a chamada sobre o mesmo handle fechado. Agora a conexão é invalidada em close/versionchange e compartilhada apenas enquanto válida. Se a criação da transação lançar InvalidStateError, abre uma conexão nova e tenta criar a transação uma única vez.

A retomada automática ocorre **somente antes de existir uma transação**. Não repete transações iniciadas, abortos, quotas, gravações no servidor ou baixas. O fallback de compatibilidade da opção durability é restrito a TypeError. A abertura é limitada a 8 s; bloqueio/erro mantém os dados em memória, fecha eventual resultado tardio e exige nova tentativa explícita. Não apaga banco, muda schema/versão ou usa localStorage como substituto.

A fila e os patches por chave continuam iguais. Persistência só é reconhecida em `transaction.oncomplete`. O badge de uma conferência sem recibo remoto passa a dizer que a gravação no aparelho não foi confirmada quando há erro local, evitando sugerir durabilidade. Um recibo remoto existente continua tendo prioridade no aviso. O controle já existente Tentar salvar sem lançar novamente não foi transformado em outra baixa.

## Validação

- **617/617 deploy-preview e 471/471 production**, zero pulados, apenas locais. Inclui armazenamento, fila, journal, pacotes e blocos anteriores.
- A suíte legacy de baixa em lote inclui um caso de acabamento aplainado exclusivo de prévia; agora roda no conjunto de extras de prévia. Ao adicioná-la inicialmente à matriz completa, esse caso falhou em production também no artefato-base ef16f05, antes das mudanças. Não houve alteração da regra ou ocultação de regressão por skip; 11 casos dessa suíte são executados na prévia, com as demais suítes de persistência nos dois contextos.
- Testes novos: reabrir antes da transação, compartilhar abertura, versionchange, limite de uma reabertura, não repetir aborto/quota, manter fila após abertura bloqueada e salvar depois com o mesmo ID, sem envio na etapa local. Integração posterior efetua uma baixa no backend de teste simulado, sem duplicação ao repetir sync.
- Chromium com IndexedDB real em origem local interceptada: baseline reproduziu InvalidStateError com memória preservada; versão nova reabriu uma conexão e salvou exatamente a fila sintética de 23 operações mais o comando existente. Sem sessão da empresa e sem requisições remotas.
- Chromium desktop automatizado: Espaço navegou em Espessura/Largura/Comprimento com botão desabilitado; nenhum valor apagado e Enter não caiu no handler antigo. Não é teste de teclado físico ou teclado Android real.
- Sem sink HTML novo/alterado. Fingerprints do artefato atualizados após revisão do produtor de armazenamento e dos avisos DOM.

## Consulta de limites

Atualizar lista na tela de funcionários não é Atualizar limites e não testa o endpoint de preços. Caminho esperado após estabilizar a sessão: Cadastro de madeiras → Preços automáticos por documento → Atualizar limites. A ausência do botão nas telas visitadas é falta de prova, não confirmação de novo erro do prazo JSON. O erro de configuração de funcionários exige reprodução própria; não houve alteração nas permissões para contorná-lo.

## Reteste e aplicação

Auditar esta fonte única, que inclui ef16f05. Antes de qualquer atualização da prévia, concluir a preservação e o diagnóstico da aba antiga. Não instruir reload ou reenvio até revisar o estado salvo. Depois da autorização e do preparador fixado na fonte nova, retestar o mesmo comando de 0,0075 com o mesmo identificador: saldo esperado 0,0925 fechado e 0,0750 normal, uma única saída. Os saldos reais ainda não foram alterados por este trabalho.
