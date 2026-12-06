# Referência proporcional para metro linear

Implementação restrita ao cadastro e à calculadora internos. O formulário público permanece para a próxima etapa. Produção não publicada.

Em Cadastro de madeiras → m/linear → tipo/produto, o preço proporcional permite informar largura (cm), comprimento (m) e valor por peça de referência, com varejo e atacado opcional. A calculadora pede a largura e usa o comprimento e a quantidade atuais. Exemplo confirmado: 10 cm × 3 m por R$ 30; 20 cm × 3 m custa R$ 60; 20 cm × 6 m custa R$ 120 por peça. Não há arredondamento intermediário do preço por metro.

Tipos antigos mantêm preço fixo por metro até a ativação explícita da referência. O reajuste percentual geral altera também os preços da peça de referência. Referências inválidas são rejeitadas antes de salvar; reajuste que zeraria a referência é recusado antes de modificar os cadastros selecionados.

Metros físicos continuam sendo metros lineares. Quantidade vazia continua representando metragem total, sem inventar comprimento individual ou peças. CMDP, encaixe e friso preservam as regras anteriores, aplicadas ao preço proporcional. Varejo/atacado automático continua usando o total físico em metros.

Lançamentos preservam largura e uma cópia da referência; documentos existentes não são recotados por uma simples alteração do cadastro. Recotação explícita do CRM aproveita o catálogo atual. Se uma cotação antiga não tiver largura e o tipo passar a exigir referência, é preciso conferir essa medida; nenhuma largura é presumida.

Estoque e custo de produtos lineares com largura conhecida ficam separados por largura. Saldo antigo sem largura não é convertido automaticamente. Compras preservam largura e metragem, mantendo autorização, isolamento por empresa e transação existentes. Documentos e resumos compartilhados exibem a largura quando informada.

## Validação

- Build completo aprovado, com verificação sintática de 39 scripts.
- 16 arquivos de testes aprovados: referência linear, metragem total e lançamento offline real extraído do aplicativo, unidades, preços automáticos, serviços, CMDP, custo médio, compras, recotação CRM, latência, agendamento de sincronização, documentos, interface de compras, lotes offline e totais compartilhados.
- Casos novos cobrem os valores R$ 30/60/120, quantidade, referência congelada, largura obrigatória antes de enfileirar, atacado, reajuste percentual, metragem total, persistência por serialização, separação de estoque/custo e descrição nos documentos.
- Cálculo auxiliar mantém o valor nativo do input e evita alterar classes/textos repetidos. Nenhum novo acesso à rede, sincronização ou renderização geral foi adicionado aos eventos de digitação.
- Testes usam dados fictícios e banco simulado. Nenhum registro Firebase real foi alterado.

Pendente: conferência visual no PC/celular e teste no aparelho real. O teste de navegador foi impedido pelo ambiente ao abrir socket local (PermissionError); não há comprovação de latência no Android. A integração do preço proporcional com o simulador público não faz parte desta etapa, conforme a pausa solicitada pelo usuário.

Prévia: https://deploy-preview-12--famous-marigold-4e370d.netlify.app
