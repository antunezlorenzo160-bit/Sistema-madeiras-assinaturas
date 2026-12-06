# Orçamento pelo site — metro linear e preços por volume

Implementação na PR12, somente prévia. Reutiliza o cadastro de madeiras, a regra de preços por documento e o CRM existentes. Nenhuma configuração de empresa foi ativada por ferramentas e nenhum registro Firebase real foi consultado ou alterado.

## Uso

No CRM, abra Orçamento no site. O administrador escolhe até 30 produtos e um responsável ativo com acesso de alteração ao CRM, ativa e salva. O mesmo link e o botão Faça seu orçamento continuam válidos. Funcionários autorizados podem copiar o link ativo. Produtos não selecionados não entram no catálogo.

O cliente simula sem conta, nome ou WhatsApp. Pode combinar produtos e medidas. Seus dados e autorização para contato são pedidos somente em Tenho interesse — solicitar contato. O envio cria um Novo atendimento com peças, estimativa, responsável e próxima ação. Não cria pedido, reserva, baixa de estoque, pagamento ou entrega. Não envia mensagens automaticamente.

## Produtos, medidas e serviços

Modalidades: m³ Madeira, m² Área, Metro linear, m³ Granel, m³ Fechado e Unidade. Toras continuam fora. m³ fechado e granel preservam o volume declarado sem inventar peças.

Metro linear usa os tipos e as larguras do cadastro privado. A largura preenchida usa o preço cadastrado; outras medidas usam a proporção da largura mais próxima, com empate pela menor, conforme a calculadora. Referências anteriores por peça continuam compatíveis. Produtos sem largura mostram Padrão no próprio campo Largura e usam preço fixo por metro. Valores de largura remanescentes não interferem no produto padrão. As medidas e a indicação Padrão também aparecem no carrinho.

Encaixe e friso respeitam a disponibilidade e os percentuais de cada produto; mudar o tipo linear reinicia a escolha dos serviços. Endireitamento e aplainamento usam os percentuais da empresa. O CMDP é somente uma explicação e uma regra aplicada pela madeireira: o cliente não o ativa/desativa. Frete, disponibilidade, madeira verde e condições finais continuam sujeitos à conferência do vendedor.

## Varejo e atacado por volume

A página usa a configuração existente em empresas/EMPRESA/configuracao/precos. Soma o volume físico de todas as espécies por unidade: m³ (inclui granel e fechado), m² e metros lineares. Até o limite configurado, inclusive, aplica varejo; acima, aplica atacado. Unidades não se misturam, e produtos vendidos por unidade mantêm seu preço próprio. CMDP não aumenta o volume usado para alcançar o limite.

Adicionar ou remover um item recalcula todos os preços daquela unidade e seus serviços. A prévia do próximo item considera também o carrinho atual. O cliente vê a faixa aplicada e a regra de volume da madeireira. Sem atacado cadastrado para uma medida, mantém varejo e informa o motivo, conforme o sistema interno.

Quando os limites estão desativados ou não definidos para a unidade, o catálogo publica somente varejo. Quando a empresa habilita a regra daquela unidade, publica os preços de venda de varejo e atacado necessários ao cálculo dos produtos selecionados. Custos, estoques, fornecedores e dados de outros clientes nunca são publicados. A projeção continua sendo uma lista de campos permitidos, não uma cópia do cadastro.

## Validação e segurança

O servidor resolve a empresa pelo token e confere publicação ativa, plano, responsável e produtos da própria empresa. No envio, lê novamente o catálogo, os serviços e os limites, recalcula a estimativa e rejeita preços desatualizados. Preços, taxas e políticas enviados pelo cliente não definem o valor aceito. Não há alteração dos documentos antigos ou configurações de preços pelo simulador.

Até 80 linhas por simulação, medidas e quantidades limitadas, contato brasileiro e consentimento. Limites por empresa, telefone e origem de rede, transação e recibo idempotente evitam duplicação após resposta perdida. Dados de solicitação consentida são preservados em sessionStorage para repetir o mesmo envio. Cada contato fica no CRM isolado da empresa ativa.

A preparação pelo vendedor usa a ponte existente do CRM e refaz os preços privados atuais antes de guardar o orçamento. APIs e coleções desta funcionalidade continuam limitadas à prévia: crmPortalPreviaV915, crmPortaisPreviaV915, crmEntradasPreviaV915, crmLimitesPreviaV915 e crmPreviaV913. Nenhuma regra Firestore foi alterada.

## Verificações

Testes de cálculo e servidor cobrem larguras e padrão, varejo/atacado no limite e acima, retirada de item, falta de atacado, unidades separadas, volume real/CMDP/serviços, proteção dos preços não publicados, isolamento de empresas, política forjada, valor desatualizado, consentimento, contato idempotente e ausência de operações em estoque/pedidos/financeiro. Testes existentes do CRM, ponte de orçamento, preços e latência/sincronização também são executados.

Chromium com página e serviços reais sobre banco simulado, em 390px e 1280px: m³, unidades e linear; largura e Padrão; serviços separados; transição de varejo para atacado e retorno ao retirar item; envio ao CRM somente após consentimento; resposta perdida, recarga e repetição sem duplicar contato; sem erros de navegador ou transbordamento horizontal.

Pendente: conferir com os produtos, limites e aparelho reais da empresa. O link da própria empresa continua sendo obtido no CRM; nenhuma publicação ou seleção real foi modificada pelo agente. Produção não publicada.
