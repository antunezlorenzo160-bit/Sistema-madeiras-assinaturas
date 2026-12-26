# A3 — matriz de autorização por papel, área e empresa

Base GitHub: `b569f165d77403edd9756e83b1f87901c4551bad`, árvore `57b763e7943f278df455bf850fbddace31702c3e`. Branch `chatgpt/auditoria-a3`. **Alteração somente de testes, inventário e evidências. Nenhuma correção de runtime, regra, UI, publicação ou ativação. A3 continua parcial.**

## O que foi provado nesta etapa

São 29 handlers, 104 modelos de requisição e 638 cenários de recusa. A suíte nova tem 700 testes contando seis agregadores, 638 negativos, 18 controles de escrita e 38 controles de leitura. Os testes agregadores também verificam preparação de orçamento, perda de vínculo durante transação e isolamento de criação na empresa B.

O dispatcher de cada handler e as funções de autorização/negócio são os originais. O módulo compartilhado `platform-auth.mjs` também é executado: parser Bearer, chamada verifyIdToken com checkRevoked=true, conferência do marco remoto, distinção de administrador da plataforma e vínculo. Apenas o transporte Firebase Admin/Auth, obtenção de token IAM e leitura de fingerprint hospedado são substituídos. O token é sintético; cada requisição deve atingir seu verificador. Isso **não comprova validação criptográfica, revogação ou IAM no Firebase real**.

O banco em memória registra leituras, **tentativas** de set/create/update/delete e commits, tanto diretos como em lote/transação. Cada recusa exige zero tentativas de escrita, zero commits e mapa de registros intacto. Assim, uma escrita enfileirada antes de abortar a transação não passa como autorização correta. Rede externa é proibida durante o teste. Quotas ficam desligadas no processo de teste para que 429 não mascare uma negação de autorização.

## Perfis

| Perfil sintético | Estado e propósito |
|---|---|
| owner | ownerUid canônico da empresa A; papel cadastrado employee. Os controles provam a precedência da propriedade real. |
| writer | Funcionário ativo com as áreas declaradas em cada cenário e escrita habilitada. Em ações exclusivas do dono, recebe todas as áreas e mesmo assim é recusado. |
| reader | Funcionário ativo com leitura nas áreas do cenário e sem escrita. Pode consultar quando essa é a regra; não pode modificar. |
| none | Funcionário ativo sem áreas. |
| wrong | Funcionário ativo com escrita em área diferente da necessária. |
| pretender | Papel cadastrado admin, mas ownerUid aponta para outra conta e não há áreas concedidas. Não se torna dono pelo rótulo. |
| inactive | Token sintético válido, vínculo desativado. |
| foreign | Dono canônico da empresa B, tentando usar identificadores/corpos da empresa A. |
| platform-audit | UID administrativo sintético da plataforma, distinto do dono de uma empresa. |

## Matriz e inventário verificáveis

`evidence-a3-authorization/coverage.json` enumera os 39 endpoints, os 104 modelos novos, perfis/status esperados e controles positivos por modelo. Também lista referências de testes já existentes por import direto do handler ou de seus helpers e títulos relacionados à autorização. **Uma referência por import/título não é contada como prova completa de papel × ação.** O gerador é `scripts/audit-authorization-coverage.mjs`.

| Grupo | Modelos novos |
|---|---:|
| Financeiro | 3 |
| Caixa | 4 |
| Pagamentos de compras / recebimentos de vendas | 5 + 5 |
| Compra de estoque / estoque inicial / dívida inicial | 1 + 1 + 1 |
| Custo antigo / lucro mínimo / venda da carga | 1 + 1 + 1 |
| Compra de toras / mão de obra de toras | 3 + 5 |
| Transporte / viagens / documento comercial | 2 + 4 + 4 |
| Política de preços | 2 |
| Devoluções / créditos | 8 + 5 |
| Produção / sobras | 8 + 2 |
| CRM / histórico de clientes / catálogo público administrativo | 15 + 5 + 2 |
| Compartilhamento / promissória | 4 + 8 |
| Filtro de orçamento / marca d’água / admin / resgate de convite | 1 + 1 + 1 + 1 |

Os 15 modelos de CRM incluem as nove variantes de mutate, consultas e sync. Produção cobre GET e sete ações. Os outros grupos discriminam métodos/ações no JSON; isto não significa que todos os estados de cada ação tenham sido exercitados.

## Controles que impedem uma falsa aprovação

- O mesmo código aceita gravações reais em memória pelo dono nas áreas financeira, compra/estoque inicial, dívida, custos, lucro mínimo, preços, produção, CRM, catálogo e compartilhamento. Funcionário autorizado também grava CRM, produção e compartilhamento. Não se trata de um stub que sempre nega.
- O orçamento preparado pode ser consultado por quem só lê. Sem marcador de preparação, reader não inicia migração; owner grava apenas o marcador da própria empresa.
- Trocar o vínculo para inativo depois da checagem inicial e antes da transação financeira causa 403 antes da primeira tentativa de escrita.
- Dono de empresa não passa pelo admin da plataforma. O UID administrativo sintético passa no controle de leitura dessa área.
- Na criação financeira sem companyId no corpo, o dono B pode criar somente em B; não há motivo para negar sua operação legítima. O teste exige que nenhuma linha de A seja tocada. Na consulta de produção por B, nenhuma leitura de documentos de A é feita e a sentinela de A não aparece.
- Marca d’água é metadado global disponível a membros ativos; não exige uma área de negócio. Os testes aceitam os perfis ativos e recusam o inativo.
- Resgate de convite por conta já vinculada retorna 409 sem escrever. É uma restrição de vínculo, não uma permissão de área.
- Recusas entre empresas normalmente usam 403; produção sem o pedido no namespace B e viagem com contexto trocado usam 409. Em `material-returns` origins/receipt o código combina empresa divergente e validação em HTTP 400. Para esses dois casos, **o dono A deve aceitar o corpo idêntico com 200 antes do teste B**, e o teste B exige ausência de leitura de A e zero escritas. Não se contou payload inválido como prova de autorização.

## Cobertura anterior e o que falta

Não se reclassificam os 414 negativos antigos de autenticação como matriz de papéis: aqueles injetavam a recusa do autenticador. A matriz nova usa suas verificações compartilhadas reais, com transporte de Auth simulado.

Seis handlers A.1/A.2 não receberam matriz nova: company-contract, company-employees, company-live-payment, company-session, company-offline-dispatch e company-offline-stock. Há testes anteriores direcionados, listados no inventário; eles **não provam automaticamente todas as suas ações/perfis**. assinatura-entrega também não recebeu novos cenários de papel. public-quote e os dois webhooks seguem seus modelos de token público/provedor; não são artificialmente tratados como endpoints de funcionário. assinatura-imagem é helper PNG, sem handler HTTP.

Ainda falta uma prova universal de todas as ações permitidas, estados de documento, combinações de áreas, planos, versão 1/legados e trocas de papel no meio de cada operação. Há 104 modelos novos, não todas as combinações possíveis das 139 famílias de quota. A coluna unprovenHappyPath identifica modelos sem controle positivo no caminho feliz; não se inventou sua aprovação. Algumas ações são negadas corretamente aos perfis testados, mas seus fluxos completos permitidos continuam nos testes de domínio anteriores ou ainda pendentes.

Auth/IAM reais, regras publicadas, prova hospedada, navegador em 429, TTL/custo, espelhamento do console e deploys antigos continuam SEM EVIDÊNCIA nesta etapa. Escrita SDK direta fora da fila permanece inalterada, aguardando decisão de Lorenzo. Nenhum piloto, merge ou ativação é autorizado por estes testes.

## Execução e resultados intermediários

Build de prévia e suíte ampla final: **232 arquivos**, falhas zero. Direcionados finais: **843 testes** incluindo agregadores/subtestes, falhas zero. A matriz sozinha: **700/700**. Fontes dos testes novos foram comparadas byte a byte com a cópia construída/testada. Regras e espelho não mudaram (fingerprint bbce6dc7…9979a). Não houve nova execução de emulador nesta etapa; os 13 anteriores pertencem ao commit auditado b569f165.

Os resultados intermediários estão preservados: a primeira versão teve cinco casos com expectativas/fixtures incorretas (mais dois agregadores falhos): códigos 409/400 classificados inicialmente como 403 e ausência de clients.read no controle permitido de CRM. As fixtures e expectativas foram corrigidas conforme o código, sem modificar runtime ou relaxar as asserções de escrita. Uma execução direcionada no HTML-base falhou no teste de descarte do iframe (2 listeners contra 3 esperados); foi repetida sobre a cópia construída, mantendo o resultado original e as asserções. A rodada final usa a versão mais forte do teste, conferindo novamente o verificador após o controle A e as leituras de B isoladas.

As evidências locais não são execução independente do Muse. Ele deve conferir o commit exato na branch de auditoria. Main e PR 12 continuam separadas, sem publicação ou ativação.
