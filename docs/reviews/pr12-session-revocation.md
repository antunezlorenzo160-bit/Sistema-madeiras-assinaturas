# A3 — Primeira etapa de revogação de sessão

Implementação local autorizada por Lorenzo em 23/12/2026, sobre 4936a909d8e5dfc96ac5b259367e714b0cc21afe. Sem push, merge, publicação, revogação de usuário real, modificação de IAM ou regras Firestore. Demo fora do escopo.

## Servidor

`platform-auth.mjs` e o autenticador separado de `assinatura-entrega.mjs` passam a chamar `verifyIdToken(token, true)`. As verificações existentes de proprietário da plataforma, vínculo ativo, empresa, papel, área e plano permanecem. Os testes verificam o argumento true nos dois caminhos.

O classificador `session-verification.mjs` trata códigos conhecidos de token inválido/expirado/revogado e conta desativada/inexistente como 401 com `sessionRequired: true`. Erros desconhecidos, de rede, serviço ou permissão administrativa retornam 503 sem afirmar que a conta foi invalidada. Ambos bloqueiam a operação; não existe fallback com verificação de token sem revogação. Respostas não incluem detalhes brutos do erro do SDK.

As ações avulsas create/sign continuam aposentadas. Consultas públicas por token e webhooks conservam as respectivas políticas; não passam a exigir login Firebase do cliente.

**Pré-requisito de implantação:** a identidade do servidor precisa conseguir consultar o usuário no Firebase Auth (`firebaseauth.users.get`, conforme política de IAM aplicável), além do acesso Firestore existente. Não foi inspecionada nem alterada a permissão real. Uma configuração que só permita Datastore pode causar 503. Verificar isso em ambiente isolado autorizado antes de publicar.

## Fila e interface

- A fila captura UID e empresa no início do envio, verifica-os antes de cada grupo e antes do ACK. Troca durante uma requisição não confirma localmente operações no contexto novo.
- Uma recusa definitiva reconhecida preserva as operações e registra uma pausa vinculada à conta/empresa originais em `offline_session_pause_v1028`. A gravação da pausa é descarregada para o armazenamento durável no caminho do sender.
- Enquanto pausado, sincronização automática não reenvia. A ação explícita Enviar pendências solicita token atualizado e consulta company-session; só libera a pausa após resposta bem-sucedida com mesmo UID/empresa e sem troca local no meio da verificação. O servidor dessa consulta também usa a nova validação com revogação.
- Falha temporária não causa logout ou limpeza. Recusa, falta de internet, troca de empresa, falha de armazenamento ou de validação mantêm a fila. Nenhuma nova chamada a signOut foi introduzida.
- financeRequest preserva o contexto capturado antes/depois da obtenção do token e da resposta. Sinaliza recusa definitiva para a fila; indisponibilidade 503 não é tratada como revogação confirmada.
- Recibo de reconciliação já confirmado continua na fase refresh; teste simula perda de sessão durante a atualização local e confirma retomada sem nova baixa ou nova gravação de estoque.

## Limites: esta etapa NÃO resolve tudo

1. Sem rede, o aparelho não conhece imediatamente uma revogação remota. Não foi imposto um prazo máximo de uso offline ou bloqueada toda baixa offline.
2. As regras Firestore e seu fingerprint NÃO mudaram. Um cliente que grava diretamente pelo SDK não passa por verifyIdToken do Netlify. Não existe garantia nova de revogação imediata universal dessas gravações; a segunda etapa precisa definir controle do servidor/regras. Vínculo inativo continua protegido pelas regras existentes.
3. A pausa trata recusas e trocas durante o sender atual. Não migra a propriedade histórica de todas as filas legadas, nem prova o autor de operações antigas sem metadados. Não se deve alegar que todas as filas antigas de um aparelho compartilhado foram reatribuídas ou saneadas.
4. Fluxos com sua própria fila/cache, como CRM, mantêm suas proteções existentes. Este patch não migra todos os consumidores HTTP para um gerenciador único de sessão.
5. Não apaga dados já recebidos no aparelho, não muda a política do logout manual existente e não comprova todos os cenários de autenticação offline fria. Não limpar dados do navegador enquanto houver pendências.
6. Nenhuma conta foi efetivamente revogada/desativada nesta sessão; os testes simulam o SDK e a autenticação para verificar o comportamento do código. Validação hospedada/IAM, CI reproduzível e aparelhos físicos continuam sem evidência nesta entrega.

## Validação e fixtures

O teste existente de autenticação passou a exigir checkRevoked=true. Fixtures de fila agora fornecem UID/empresa explícitos, como o runtime real. O teste do sender compilado usa a última linha do módulo como limite, em vez do antigo handler manual sem validação; a igualdade do módulo completo e as verificações de fila continuam.

Novos negativos cobrem tokens revogados/contas desativadas, indisponibilidade, ausência de efeitos colaterais, pausa preservada após recarga, tentativa com outra conta/empresa, renovação e confirmação da sessão, troca durante envio, falha temporária sem pausa definitiva e confirmação de estoque preservada.

Build e testes são executados em cópia descartável do candidato, sem gerar artefatos rastreados. Logs completos, contagens finais, fonte e patch acompanham o pacote de revisão. Foram preservadas as rodadas iniciais que detectaram fixtures com o antigo limite do sender; não são apresentadas como aprovação.

Resultado final: build de prévia concluído; 41 scripts inline com sintaxe válida; 209 arquivos aprovados na suíte Node; 105 testes direcionados aprovados com JSDOM habilitado; 16 testes adicionais dos fixtures de plano/leitura aprovados. Zero falhas nas rodadas finais. As contagens não devem ser somadas como cenários únicos. Testes de emulador/Auth hospedado e aparelhos físicos não foram reexecutados nesta etapa.

## Decisão futura

Muse revisa o commit exato e os testes. Esta é a primeira etapa de uma exceção A3; A3 continua parcial. A2 publicado, demais exceções A3, A5 amplo, A6 integral/CSP, A7 CI/aparelhos e A8 limpeza/piloto continuam pendentes. Merge/publicação/piloto exigem aprovação separada de Lorenzo.
