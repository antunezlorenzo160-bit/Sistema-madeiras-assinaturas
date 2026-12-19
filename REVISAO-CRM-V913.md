# CRM / Funil de vendas — prévia V913

Implementado na versão atual da PR 12, sem publicação em produção.

## Funcionalidades

- Menu e atalho CRM / Funil de vendas; cinco etapas com quantidade e valor, cartões utilizáveis por botões e seletor no celular e PC.
- Cliente existente ou contato com nome/WhatsApp, interesse, responsável, valor estimado, próxima ação/data obrigatórias para oportunidades abertas e observações. Busca, filtros e destaque dos contatos atrasados.
- Criar orçamento pelo fluxo original, vincular manualmente um documento existente e abrir o documento pelo cartão. Nenhum cadastro ou documento antigo é convertido automaticamente.
- O orçamento salvo atualiza o valor; pedido confirmado e entrega seguem os eventos e dados originais. Gerar PDF ou link não marca uma proposta como enviada: o usuário precisa confirmar o envio.
- O CRM não confirma pedidos, não baixa estoque, não registra pagamentos nem realiza entregas. A movimentação manual não substitui essas funções.
- Perda com motivo obrigatório, complemento obrigatório para Outro, histórico de responsáveis, etapas, datas e perdas. Reabrir exige próxima ação. Reabrir uma oportunidade já entregue inicia novo atendimento e preserva o vínculo anterior no histórico, sem modificar a entrega.
- Permissão CRM própria para funcionários, com consulta e alteração separadas; responsáveis e vínculos validados na empresa ativa. Funcionários antigos precisam receber essa permissão pelo administrador.

## Segurança e sincronização

API autenticada com verificação da empresa, membro ativo, papel e acesso do plano. Transações, identificadores estáveis e recibos impedem duplicação após reconexão ou resposta perdida. Documentos têm vínculo único por oportunidade ativa. Alterações concorrentes ficam preservadas para revisão explícita.

Fila e cache local seguem o armazenamento gerenciado existente, separados por empresa e usuário. A sincronização ocorre fora da entrada de medidas; o CRM não adiciona listeners aos campos de lançamento. Listagem paginada sem limitar os totais aos primeiros 200 registros; renderização mostra inicialmente 20 cartões por etapa, com Mostrar mais.

Dados do CRM ficam nas coleções privadas de prévia crmPreviaV913 e crmDocumentosPreviaV913. Não houve publicação de regras Firestore nem alteração de dados reais por ferramentas. O recurso é excluído do build de produção e a API exige contexto de prévia.

## Validação realizada

- Build completo aprovado; sintaxe de 39 scripts verificada.
- 12 testes de domínio, serviço e sincronização aprovados: ciclo completo, envio explícito, perdas, reabertura, agenda, totais, valores agrupados, isolamento, permissões, paginação, transações, concorrência, resposta perdida e mudança de sessão/empresa.
- 2 testes de integração de build aprovados: repetibilidade, exclusão da produção e hooks apenas nas operações originais de documentos.
- Chromium em 390 e 1280 px: ciclo completo, histórico, perda/reabertura, atraso, edição off-line, recarga, reconexão sem duplicação, consulta sem edição, mudança de empresa e ausência de importação automática.
- Digitação nativa preservada; 80 lançamentos existentes e 80 por unidade aprovados. Maior duração observada: 48,9 ms no ambiente simulado. Não representa medição de um aparelho Android real.
- Testes de permissões separadas, cálculo adiado e sincronização de lançamentos aprovados.

## Pendências e limites

Testes usam dados fictícios e as funções reais do serviço com banco simulado; ainda é necessário conferir contas reais de duas empresas e o funcionamento no aparelho do usuário, incluindo reconexão e permissões do funcionário. Não foi alterado nenhum cadastro ou documento real para testar.

Cinco verificações antigas em três arquivos de teste de funcionários continuam falhando: fingerprint de regras, repetibilidade de build de permissões, mock incompleto de navegação e verificações antigas de rascunho. As mesmas falhas foram reproduzidas na V912 sem CRM. Não foram flexibilizadas regras ou permissões para contornar esses testes.

Mudanças realizadas em outro aparelho aparecem ao abrir/atualizar o CRM, recuperar foco ou na atualização periódica enquanto o painel estiver aberto. A digitação da calculadora não espera essa atualização. Contatos novos do CRM não criam cadastro duplicado automaticamente; o vínculo com cadastro existente é explícito.
