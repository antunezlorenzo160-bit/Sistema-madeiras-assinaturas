# Orçamento pelo site — prévia V915

Implementação na PR 12, somente prévia. Nenhuma configuração de empresa foi ativada por ferramentas e nenhum dado real foi consultado ou alterado.

## Uso

No CRM, abra **Orçamento no site**. O administrador informa o nome público, escolhe até 30 produtos e um responsável ativo com acesso de alteração ao CRM. Depois marca Ativar e salva. O painel fornece o link e o código HTML de um botão Faça seu orçamento para colocar na página da madeireira. Funcionários com consulta ao CRM podem copiar o link ativo; a seleção e ativação pertencem ao administrador.

O cliente acessa sem conta, seleciona produtos, medidas e quantidades e combina várias madeiras. Não informa nome ou WhatsApp para simular. Os dados são pedidos somente em Tenho interesse — solicitar contato, com autorização para a madeireira responder pelo WhatsApp. O formulário não envia mensagens automaticamente.

Somente o envio final cria um Novo atendimento, identificado como Orçamento pelo site, com as peças, estimativa, contato, responsável e próxima ação. O vendedor pode ver as peças e preparar o orçamento na calculadora. Ao preparar, usa os cálculos privados e preços atuais do cadastro; ao guardar, segue o vínculo normal do CRM. Não há criação automática de cadastro de cliente, pedido, reserva, baixa, pagamento ou entrega.

## Catálogo e cálculos

Primeira versão suporta m³, m², metro linear e unidade. Somente preços de varejo e regras necessárias à estimativa são publicados, por lista explícita de produtos. Custos, estoque, fornecedores, clientes e preços de atacado não são expostos. A projeção pública é uma lista de campos permitidos, não uma cópia do cadastro privado.

Reutiliza catalogPricePair e a seleção de tipo/bitola da calculadora. Calcula dimensões e quantidade, regras de largura/comprimento, m² e tipos lineares; produtos por unidade têm preço por unidade. Quando ativada no cadastro, a compensação de comprimento usa o mesmo arredondamento comercial de 0,5 m. A estimativa pública é de material seco com os serviços e CMDP selecionados. Endireitamento/aplainamento usam os percentuais públicos da empresa; encaixe/friso respeitam os tipos lineares habilitados. Frete, condições finais, estoque, verde, toras e m³ fechado/granel exigem conferência com o vendedor. A página informa esses limites.

## Segurança e entrega dos contatos

Link com identificador aleatório, vinculado no servidor à empresa e ao catálogo escolhido. A empresa não é aceita do formulário anônimo. A publicação exige o administrador real da empresa, com precedência de ownerUid, plano e membro ativos. Desativar impede consulta e novas solicitações. Mudanças de responsável/plano também são conferidas.

O servidor recalcula a estimativa com o catálogo atual e rejeita valor desatualizado ou adulterado. Valida até 80 linhas, medidas e quantidade limitadas, nome, WhatsApp brasileiro, consentimento e campo antirobô. Há limites por empresa, telefone e origem de rede. Transação atômica, recibo e identificador de envio impedem duplicação em resposta perdida ou repetição do mesmo envio.

O navegador preserva em sessionStorage a solicitação consentida enquanto aguarda confirmação; pode tentar o mesmo envio novamente. A simulação não é registrada no CRM. O envio exige conexão; não cria oportunidade local no aparelho do cliente. Nenhum e-mail ou WhatsApp é disparado automaticamente.

Coleções novas privadas de prévia: crmPortalPreviaV915, crmPortaisPreviaV915, crmEntradasPreviaV915 e crmLimitesPreviaV915. As oportunidades usam o CRM existente crmPreviaV913. Não foram alteradas regras Firestore. APIs públicas e administrativas devolvem indisponível fora da prévia.

## Validação e pendências

7 testes do cálculo/serviço público aprovados: projeção sem dados privados, cálculo por peça/unidade, simulação sem criar oportunidade, contato com valor do servidor e empresa correta, repetição idempotente, preço alterado, isolamento, permissão de publicação, desativação/plano, responsáveis, consentimento, abuso e atomicidade. Testes existentes do CRM e da ponte de orçamento também aprovados; build completo verifica 39 scripts.

Fixture de navegador foi preparada para celular390 e PC1280, incluindo múltiplos produtos e resposta perdida/recarregamento sem duplicação. O Chromium foi bloqueado pelo ambiente (setsockopt EPERM/SIGTRAP); a tentativa com permissão adicional foi interrompida. Não se afirma validação visual concluída. Falta conferir na prévia com configuração e produtos de teste, contas reais e aparelho do usuário. Nenhuma madeireira foi habilitada automaticamente nem houve publicação em produção.

Atualização de base: incorporados os commits 3e055d2 e 99bcac1 já presentes na PR, preservando atividade do atendimento, previsão de entrega e os botões de documentos. As alterações locais foram conciliadas por merge de três versões e os testes/build foram repetidos.

## Serviços e CMDP — V916

A página agora oferece endireitamento e aplainamento no m³ e encaixe/friso nos perfis lineares habilitados. Os percentuais são lidos das configurações da própria empresa, sem aceitar preços ou percentuais enviados pelo cliente. Serviços sem cadastro são indicados como consulte a madeireira. Serviço cadastrado explicitamente com 0% pode ser selecionado sem adicional.

CMDP significa compensação de perda. Pode ser marcado/desmarcado quando habilitado no cadastro do produto e não é aplicado em unidades. Comprimento original e comprimento calculado permanecem separados: 3,10 m → 3,50 m; múltiplos exatos não aumentam. Itens antigos sem escolha explícita preservam o padrão do cadastro para compatibilidade.

Há explicações recolhíveis, prévia do valor antes de adicionar e decomposição de madeira/serviços/total nos itens. Os serviços são somados sobre o material já com CMDP, sem composição de um serviço sobre o outro. Reutiliza orderCommercialV767 para repartir centavos e manter total e parcelas coerentes. O CRM recebe flags, percentuais e valores junto das peças; a calculadora privada reaproveita as opções ao preparar a cotação.

O total vinculado no CRM também passa a reconhecer os serviços nativos de m³ em orçamentos salvos e agrupados, sem cobrar novamente serviços já contidos em uma estimativa pública marcada. A revisão privada remove a marca de estimativa pública ao reaplicar seus cálculos. Não foram modificados documentos financeiros, estoque ou pagamentos por ferramentas.

Validação: 10 testes públicos e 16 testes CRM aprovados, incluindo CMDP ligado/desligado, serviços sem composição, percentuais adulterados ignorados, mudança de percentual, perfil linear e soma sem duplicação no orçamento agrupado. Ponte de recotação, seleção de madeira, URL pública e build também conferidos. A validação visual continua pendente por bloqueio do Chromium neste ambiente; testar a nova página no celular. Configurações existentes e link foram preservados. Somente prévia.

## Modalidades — V917

Por orientação do usuário, há um seletor simples Como deseja calcular? dentro do formulário, sem painel fixo nem retrátil. Oferece m³ Madeira, m² Área, metro linear, m³ Granel, m³ Fechado e Unidade. Toras foi expressamente deixado de fora.

Os produtos são filtrados pela modalidade. O carrinho permanece com as peças das outras modalidades ao trocar de opção. Quando a empresa não publicou produtos compatíveis, a tela informa essa condição e permite escolher outra modalidade, sem inventar preços ou expor catálogo privado.

Granel admite volume informado ou largura × comprimento × altura da pilha, todos em metros. O catálogo precisa ter um produto a granel selecionado pelo administrador. Fechado reutiliza os produtos por m³, pede volume fechado e medidas de referência (espessura e comprimento obrigatórios, largura opcional), sem contagem fictícia de peças. Esses modos não recebem serviços nem CMDP, conforme o cálculo privado existente. Volume e método ficam registrados no CRM, preservando as validações originais ao preparar o orçamento.

12 testes públicos aprovados, incluindo granel por dimensões/volume, fechado, preços por unidade correta, rejeição de modalidades incompatíveis e envio de carrinho misto sem alterar estoque/pedidos. Testes CRM, ponte e build também conferidos. A fixture visual foi atualizada para o seletor, mas o bloqueio do Chromium permanece: falta conferir a tela no celular.

## CMDP definido somente pela madeireira — V918

Conforme correção solicitada pelo usuário, o público não pode ativar ou desativar o CMDP. A caixa de seleção e o envio dessa escolha foram removidos. Permanecem a explicação e os comprimentos informado/calculado quando a regra é aplicada. O cálculo segue o cadastro do produto e a modalidade; granel, fechado e unidade continuam sem CMDP.

O servidor ignora tentativas de alterar CMDP pelo payload (inclusive clientes antigos que ainda enviam cmdp:true/false), usando exclusivamente a configuração da madeireira. Uma estimativa anterior sem compensação que ainda não foi enviada precisa ser revisada caso o valor calculado pela regra atual seja diferente; reenvio de solicitação já recebida mantém a idempotência e o registro original.

13 testes públicos aprovados, incluindo ativação/desativação forjada rejeitada pelo cálculo canônico e a conferência do total antes de criar a oportunidade. Controle removido da HTML e referências JS conferidas. Não houve alterações no CMDP da calculadora privada nem nos cadastros reais. Link e seleções da empresa preservados; apenas prévia.
