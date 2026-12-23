# A3 — Etapa 2 local: bloqueio coordenado de sessões no Firestore

Implementação autorizada por Lorenzo sobre `1408069ec424485d226bf15ee6a519bfebef896e`. Não houve acesso ao Firebase real, modificação de IAM, regras publicadas, conta real, merge, push ou deploy. PR 12 e demo continuam separadas. A3 permanece parcial pelas evidências e exceções ainda pendentes.

## Política implementada

O registro privado `segurancaSessoes/{uid}` contém marco de autenticação em segundos, disabled e revisão. Apenas Admin SDK autorizado no servidor grava esse registro. Cliente, funcionário e dono da empresa não podem ler/gravar/apagar o marcador diretamente pelo SDK.

Firestore Rules verifica o marcador ao autorizar dados da empresa e a consulta do próprio vínculo. Sessão com auth_time anterior ou igual ao marco é negada; getIdToken(true) não altera auth_time. Novo login posterior passa apenas se vínculo/empresa/área/plano também permitirem. disabled bloqueia mesmo autenticação nova. Marcador inválido falha fechado. Sem marcador, conserva a política anterior na transição, sem bloquear todos os usuários.

Os dois autenticadores Netlify consultam o mesmo registro, além de verifyIdToken(...,true). Isso mantém o bloqueio pelas APIs candidatas mesmo quando a etapa do Auth fica pendente. Falha de consulta/estado inválido não executa a operação (503); sessão anterior/bloqueada retorna 401 com sessionRequired. Não há fallback fraco.

## Operação administrativa

`sessions.revoke` e `sessions.sync` foram acrescentadas a company-employees e platform-admin. O responsável da empresa só gerencia funcionários da própria empresa; segue exigindo e-mail confirmado e plano com escrita. Donos e escopo global exigem autenticação de proprietário da plataforma. Flags no corpo não promovem o ator.

O recurso depende de `SESSION_REVOCATION_CONTROL_ENABLED=true`, desativado por padrão. Ações também exigem que employeeRulesReady confirme o fingerprint publicado compatível, antes de escrever marcador ou chamar revokeRefreshTokens. Nesta entrega esse controle só foi habilitado em testes locais/injetados.

Encerrar sessões está disponível nos funcionários quando o backend informa recurso/regras prontos. O painel da plataforma permite indicar o UID alvo. As ações exigem confirmação explícita. A referência UUID fica no localStorage por escopo/ator/alvo/ação até completar; perda de resposta ou auth-pending conserva a referência para retry, inclusive após fechar a aba. Nenhum token ou segredo é armazenado nesse controle.

## Coordenação e estados parciais

1. Servidor valida ator, alvo, feature e regras; consulta o estado Auth.
2. Transação valida novamente a autorização, grava marco monotônico/revisão, operação e auditoria. Uma consulta Auth antiga não sobrescreve marcador alterado enquanto a consulta ocorria.
3. O Auth é consultado/revogado e sua data de validade conferida. Se falhar, retorna auth-pending e conserva o marco, que já é aplicado pelas regras e APIs candidatas.
4. Repetição completa usa a mesma referência e não avança o marco. Resposta perdida do Auth é reconciliada pelo tokensValidAfterTime antes de tentar revogar de novo.
5. Uma lease de três minutos serializa tentativas concorrentes da mesma operação. Falha reconhecida libera a lease; falha na gravação da conclusão preserva operação/marcador para conferência após a lease. Auditoria registra criação e conclusão separadamente.

Não há transação única Auth/Firestore nem promessa de exactly-once sob toda partição de rede. Se o processo cair com RPC Auth ainda incerta, o retry aguarda a lease e confere o Auth. Marker é monotônico e não é retirado para mascarar falha. Nova revogação explícita usa nova referência e pode exigir login novo de novo.

sessions.sync espelha o Auth consultado, inclusive disabled e tokensValidAfterTime, e nunca reduz o marco. Ao observar desativação ou ao reativar um espelho antes desativado, avança também o marco do servidor: não ressuscita tokens anteriores quando o Auth não muda validSince. A ação NÃO desativa/reativa a conta no Firebase Auth; ela atualiza o espelho. O bloqueio de vínculo ativo/inativo existente permanece independente.

## Fila e compatibilidade

Após permission-denied do SDK, a fila consulta company-session para distinguir sessão bloqueada (401 com sessionRequired) de permissão de área/plano ou indisponibilidade. Só uma recusa definitiva registra a pausa de sessão. Operações permanecem salvas. A retomada da etapa 1 continua exigindo conta/empresa originais e validação do servidor; refresh de token antigo não contorna o novo marco.

Recibos de baixa já confirmados continuam em refresh; não há nova baixa por causa de autenticação. Sem internet, o aparelho não sabe imediatamente do bloqueio remoto e dados cacheados não são apagados. A rejeição acontece no acesso remoto/reconexão. Filas legadas sem autoria e clientes antigos ainda precisam do roteiro de migração e ensaio físico já documentados.

## Limites obrigatórios antes de publicação

- Regras/fingerprint/servidores precisam de implantação coordenada. As regras são globais; não publicá-las silenciosamente só para testar uma prévia. O novo fingerprint bloqueia funções com configuração antiga incompatível.
- Rotas Admin SDK em deploys/URLs antigos que não consultem o marco NÃO são protegidas por Firestore Rules. Inventariar/restringir esses deploys e garantir backend compatível antes de alegar revogação universal. A revogação Auth ajuda só onde o backend realmente checa revogação; versão antiga que valida apenas assinatura/prazo não ganha esse controle automaticamente.
- Alteração apenas no console Auth não atualiza o marcador automaticamente. Usar o fluxo coordenado ou sessions.sync explicitamente. Não há trigger ou polling novo nesta entrega, nem garantia instantânea para mudanças externas não espelhadas. Desativar vínculo continua sendo mitigação imediata nas regras atuais.
- IAM real não foi verificado: servidor precisa consultar/atualizar usuários Auth e consultar release/ruleset, além do acesso Firestore. Não se concedeu permissão real. Falta ensaio hospedado com contas fictícias e ambiente isolado aprovado.
- Verificações do marcador podem acrescentar leituras de segurança. Não há cache que adie o bloqueio. Lote de 100 documentos foi testado no emulador; isso não substitui inventário de todas as consultas ou teste de custos hospedados.
- Desligar a feature administrativa não apaga marcador ou desliga sua aplicação. Rollback não pode retirar guardas/apagar marcadores e reabrir sessões. Nenhum rollback real foi realizado.
- Comparação temporal é estrita: login no mesmo segundo do marco pode ser recusado e precisa ser repetido depois; relógio do aparelho não decide isso.

## Testes e evidência

Testes de domínio, handlers reais com serviços injetados, interface literal/feature escondida, autorização de alvo, falhas parciais, leases concorrentes, resposta perdida e reativação sem reaproveitar sessão antiga. Fixtures de autenticação agora distinguem marcador de vínculo; o fixture da plataforma carrega o helper de UI real.

Emulador Firestore real em 127.0.0.1:8180, projetos demo-session-audit e demo-stock-audit: marcador ausente, antigo/mesmo segundo/novo, disabled/malformado, tentativa de alterar marcador, lote 100, escrita SDK criada offline e negada ao reconectar, helper coordenado com transação real e Auth simulado, além das regressões de estoque/reconciliação. METADATA_SERVER_DETECTION=none na rodada final impede descoberta de credenciais por metadados; nenhum serviço Auth real foi chamado.

O pacote contém comandos, fonte, patch, HTML gerado, hashes e resultados finais. Contagens incluem testes principais/subtestes conforme cada runner; não somar como casos únicos. Logs com PERMISSION_DENIED/evaluation error esperados nos negativos são preservados. Versão hospedada, Auth real, IAM, dispositivos físicos e CI reproduzível continuam sem evidência.

Rodadas finais: build de prévia e 41 scripts inline válidos; suíte Node com 213 arquivos aprovados; 102 testes direcionados aprovados, sem skips; emulador de sessões com 10 contagens (principal + 9 cenários) e emulador de estoque com 8 (principal + 7 cenários), zero falhas. Regras/espelho/fingerprint conferidos. Não interpretar o runner de arquivos como execução de todos os cenários opcionais/browser físico.
