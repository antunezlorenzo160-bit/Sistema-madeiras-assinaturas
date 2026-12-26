# A3 — complemento da matriz A.1/A.2 e assinatura-entrega

Base GitHub: `df9ca61af5cf888d85d9064e20a6d589b7809514`, árvore `e4634bf19009b06ef0e419f96e21ba330f85e340`. Branch `chatgpt/auditoria-a3`. Somente testes, fixtures, inventário e documentação. Nenhum runtime, regra, interface, configuração remota ou comportamento comercial foi alterado.

## Resultado local

Os sete handlers que faltavam receberam 32 modelos de requisição, 197 negativas por papel/área/empresa, 51 controles permitidos e 14 negativas de login/marco de sessão. A suíte complementar tem **272 testes**, contando dez agregadores com verificações adicionais. Os agregadores exercitam vínculo de convite, alvos administrativos, fases do plano, fingerprint ausente, avulsa retirada, consulta pública e recuperação de token.

Com a matriz anterior, o inventário cobre os **36 handlers privados**, 136 modelos e 835 negativas por papel/empresa. Os três endpoints restantes são `public-quote` e os dois webhooks: usam token público/provedor, não papel de funcionário. Isso fecha a lacuna local dos sete no recorte acordado; não é prova universal de todos os estados ou combinações possíveis.

| Handler | Modelos | Contrato exercitado |
|---|---:|---|
| company-contract | 4 | consulta, solicitação, criação e verificação de checkout; funcionário com todas as áreas não vira dono |
| company-employees | 8 | listagem, convite/criação/resgate/cancelamento, edição/bloqueio, revoke/sync |
| company-live-payment | 3 | consulta, criação e verificação, sempre com empresa derivada do vínculo |
| company-session | 1 | bootstrap disponível a todo membro ativo; rótulo admin falso é rebaixado |
| company-offline-dispatch | 13 | doze coleções permitidas e envio específico do orçamento; perfil/sync exigem dono, demais respeitam área |
| company-offline-stock | 1 | reconciliação exclusiva do responsável, sem repetição da baixa no reenvio idempotente |
| assinatura-entrega | 2 | mark-delivered exige escrita em Pedidos; receipt-link exige consulta de Pedidos |

Os mesmos perfis da matriz anterior são usados: dono canônico com papel cadastrado employee, writer, reader, sem área, área errada, admin apenas no rótulo, vínculo inativo e dono de outra empresa. Em rotas exclusivas do dono, writer/reader recebem todas as áreas; isso não concede administração.

## Negação antes de qualquer efeito

Cada caso negado exige que o verificador sintético do token seja alcançado, zero tentativas de escrita (inclusive staged/aborted), zero commits e registros intactos. Exige também zero consultas/mutações de Auth administrativo e zero chamadas ao provedor simulado. As quotas ficam desligadas no processo para não mascarar autorização com 429.

Em B→A, os testes exigem ausência de leitura de dados empresariais de A. O resgate de convite tem uma exceção específica: o token e o e-mail válidos permitem ler o convite, empresa e política do destino antes de recusar a conta já vinculada; não se exige ausência dessas leituras de configuração. Continua proibida a leitura de documentos de negócio em `/dados/`, a troca de vínculo e qualquer escrita.

Nos sete endpoints, ausência de Bearer e sessão anterior ao marco do servidor retornam 401 sem efeitos. Essa prova usa o código real do marco, mas não a infraestrutura Firebase real.

## Controles permitidos e casos de fronteira

- O dono solicita renovação, cria/verifica período gratuito de teste, consulta equipe, cria/cancela convite e edita/bloqueia funcionário. Revoke/sync usam o código real com transporte de Auth simulado.
- Conta nova com convite correspondente só ganha papel employee e as permissões do convite. Campos forjados no corpo não a promovem nem mudam o dono. Conta já vinculada recebe 409; e-mail divergente recebe 403.
- Bloquear/editar/revogar/sincronizar o próprio dono ou funcionário de outra empresa é negado antes de escrever ou consultar o Auth administrativo.
- Plano fora da consulta preserva a visão de segurança da equipe, renovação e redução de acesso; não permite ampliar equipe/permissões ou sincronizar como escrita administrativa. Empresa suspensa pela plataforma continua impedida de solicitar plano. A admissão de negócio offline é recusada sem escrita.
- A criação/verificação de pagamento real é exercitada com credenciais sintéticas e respostas locais: validação, autorização, reserva, confirmação e transações são as funções originais. Nenhum pagamento/provedor real foi acessado.
- A admissão offline correta retorna UID/empresa do ator, sem gravar estoque. Na reconciliação, a peça é baixada uma vez e o reenvio retorna alreadyApplied sem nova tentativa de escrita.
- Dono B pode consultar sua própria equipe/plano e criar solicitação/convite somente em B. Empresa/UID forjados no corpo não direcionam escrita para A.
- Fingerprint simulado como incompatível causa 409 antes de mutação de equipe ou reconciliação. Não é prova de fingerprint publicado.

## Comprovante legado e decisões de Lorenzo

As decisões expressas estão em `pr12-a3-decisoes-lorenzo.md`:

1. SDK direto: risco de volume aceito temporariamente para usuários já autorizados; gateway será revisto após o piloto. Nenhum gateway foi implementado e nenhum piloto/publicação foi autorizado.
2. Recuperação de comprovante: manter o comportamento atual para quem tem leitura de Pedidos.

Na assinatura-entrega, reutilizar token de comprovante assinado retorna 200 sem escrita para owner/writer/reader com consulta. Se o token não puder ser reaproveitado, o reader pode gerar um novo token só de consulta: duas gravações auxiliares, recibo preservado e nenhuma alteração no pedido. Lorenzo confirmou expressamente esse contrato. O teste inclui plano em consulta e nega quando a fase de consulta terminou. Essa operação **permitida** não é contada como negativa que deveria ter zero escritas.

Marcar entrega exige escrita em Pedidos. Criar/assinar avulsa continua 410 para todos os perfis testados. Consulta pública de recibo já assinado pelo token continua sem login; token inválido retorna 404. A assinatura não foi recriada nem transferida para outro fluxo: promissória continua sendo a origem da confirmação.

## Fontes reais, substituições e provas que faltam

Dispatchers, autorização de negócio, Auth compartilhado, autorização própria da entrega, sessões, contratos, pagamento e reconciliação são os fontes originais. Transporte Firebase Auth/Admin, resposta de fingerprint e Mercado Pago são simulados. O banco rastreia leituras, tentativas e commits em memória. Isso não prova IAM/Auth reais, transação de produção, regras publicadas, TTL, comportamento hospedado ou reentrega real.

Flags de pagamento e revogação são ligadas **somente no processo de teste**, com segredos/contas sintéticos e transporte falso, e restauradas ao final. Nenhuma variável do Netlify foi criada ou ativada. Nenhuma empresa/cliente real foi usado. A imagem da assinatura do recibo semeado é placeholder sintético; validação PNG não é a finalidade desta matriz e continua nos testes anteriores.

O inventário cumulativo em `evidence-a3-authorization-complement/coverage.json` distingue etapa anterior/complemento, perfis e efeitos permitidos. Referências por import/título continuam apenas referências, não provas automáticas. As limitações gerais sobre estados/combinatórias não são ocultadas nem apresentadas como cobertura universal.

No recorte local pedido, não surgiu necessidade de alterar runtime. O restante de decisão/prova do A3 é operacional: Auth/IAM reais, hospedado/borda e cliente/navegador em 429, regras/índices publicados, reentrega do provedor antes de ligar quota, TTL/custo, espelhamento do console do Auth e inventário de deploys antigos. Permanecem com Lorenzo. O aceite SDK e a consulta de recibo não substituem essas provas.

## Execução

Build aprovado. Suíte ampla: **233 arquivos** aprovados. Direcionados: **1.074 testes** incluindo agregadores/subtestes. Complemento: **272/272**. Sem falhas finais. Os quatro arquivos novos/alterados de testes/fixtures foram comparados byte a byte com a cópia construída/testada; regras e espelho continuam inalterados, fingerprint bbce6dc7…9979a.

O log inicial é preservado: dois casos falhos e um agregador. Um exigia ausência de toda leitura da empresa A no resgate de convite, embora o token/e-mail autorizem consultar sua configuração antes da recusa do vínculo. O outro lançava Error genérico no mock de fingerprint e recebia 500; o fixture passou a usar o PlatformError 409 real, como o código original. As asserções de zero escrita/efeito administrativo foram mantidas; runtime não mudou.

Não houve reexecução de emulador nesta etapa, pois regras e runtime não mudaram. Provas anteriores permanecem vinculadas aos seus commits. A3 continua parcial para as provas operacionais; nada foi publicado, mesclado ou ativado. Muse deve revisar o hash exato na branch de auditoria.
