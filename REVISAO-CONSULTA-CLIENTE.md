# Consulta do cliente — prévia PR12

Novo acesso Consulta do cliente no início, menu e navegação do computador. A busca local por nome sem acentos, telefone ou CPF/CNPJ mostra os cadastros com telefone, documento, cidade e código para distinguir homônimos. Ao abrir a área, a consulta reúne por páginas todos os registros das fontes permitidas da empresa; o resultado distingue consulta completa, parcial, pausada e sem conexão. Atualizar consulta novamente as fontes. O resultado fica apenas na memória da sessão, sem cache financeiro persistente no aparelho.

Fontes consultadas: clientes, orçamentos/pedidos, carregamentos, atendimentos CRM, comprovantes de entrega, registros financeiros, recebimentos, promissórias, caixa e pedidos incluídos nas cargas. Detalhes mostram situações, datas, observações, parcelas e pagamentos/estornos. Atalhos de pedido e carregamento usam os visualizadores existentes; CRM abre seu histórico original. Dados financeiros continuam exclusivos do responsável com e-mail confirmado; funcionários recebem somente fontes autorizadas. Troca de empresa/usuário/permissões limpa a tela e invalida respostas pendentes. O servidor revalida vínculo, plano e permissões em cada página e antes de responder. Não retorna imagens de assinatura, tokens ou custos privados.

Identificação: ID explícito do cliente, CPF/CNPJ único depois de completar o catálogo, vínculos conferidos e relações com documentos originais. Nomes iguais, documentos repetidos e identidades divergentes ficam para conferência e não entram nos saldos. Registros antigos sem cadastro também aparecem como contatos antigos. Um usuário com alteração de Clientes e da fonte pode confirmar/retirar a associação de consulta de um registro legado; isso grava metadados com revisão e auditoria em consultaClientesPreviaV938, preservando o documento original. As cargas têm a identidade corrigida no próprio cadastro de cliente. Novos orçamentos e dados de cliente nas cargas preservam o código do cliente selecionado, descartando a seleção se os dados de identificação forem alterados. Os seletores também mostram os identificadores para homônimos.

Saldos: agrupa a mesma venda por sua identificação financeira canônica, sem somar pedido, recebimento e promissória como dívidas diferentes. Parcelas usam pagamentos registrados, estornos e alocação por parcela/FIFO. Contas a pagar aparecem separadas. Caixa não quita dívida automaticamente. Sem condição de pagamento, valor divergente, promissória composta, duplicidade de venda ou recebimentos por caminhos diferentes entre carga e pedido exigem conferência e ficam fora dos saldos conhecidos. Cargas físicas originadas de pedidos não geram um segundo saldo. Total em atraso é parte do saldo a receber. Resultados parciais são identificados antes dos valores.

Validação: build completo e sintaxe de 40 scripts; 11 testes próprios de identidade, homônimos, CPF repetido, pagamentos/parcelas/estornos, composição financeira, vinculação/revisão/auditoria, isolamento, redação de dados, paginação e mudança de papel; regressões pertinentes de CRM e recebimentos aprovadas. Navegador Chromium, telas 390 e 1280, serviços reais sobre banco fictício: busca, homônimos, conferência de vínculo, detalhes com texto seguro, limpeza ao trocar empresa, aviso sem conexão, funcionário somente leitura e preservação dos documentos originais.

Três suítes antigas de funcionários falham também no build anterior sem este módulo: employee-navigation (fixture sem document.querySelector), employee-load-access (fixture sem closedOrderLoadMetaV930 e comparação integral de HTML gerado) e employees (comparação de HTML gerado). Falhas reproduzidas sem a aplicação do novo builder; não foram mascaradas ou alteradas nesta entrega.

Somente prévia PR12. Não foram consultados nem alterados registros reais do Firebase. A conferência no aparelho do usuário ainda é necessária para os dados reais, inclusive registros legados sem identificação suficiente.

## Histórico antigo com telefone alterado — V939

Corrigida a exclusão de candidatos com mesmo nome e telefone diferente: esses documentos agora aparecem para conferência, sem vinculação automática e sem somar seus valores. Também é possível conferir nomes antigos diferentes com o mesmo telefone; CPF/CNPJ conflitante continua impedindo a sugestão. O cartão mostra nome e WhatsApp do registro antigo, e a confirmação compara os dados atuais com os do documento.

A tela destaca “Conferir histórico antigo” antes dos saldos. Quando há documentos financeiros para conferir e ainda não há contas vinculadas, os quatro indicadores mostram “A conferir”, evitando interpretar zero como ausência de compra ou pagamento. Contas já vinculadas continuam apresentando os saldos confirmados com aviso sobre o histórico restante.

O responsável com e-mail confirmado e permissão para alterar Clientes também pode confirmar o vínculo de uma promissória antiga. Essa associação grava somente metadados de consulta com revisão e auditoria; o documento original, a venda, os recebimentos e o caixa ficam intactos. O vínculo aproveita as identificações oficiais de pedido/carga/conta para reconhecer o pagamento existente. A empresa da promissória é conferida estritamente dentro da transação.

Validação da correção: 17 testes de domínio/serviço e 2 testes da UI real em DOM simulado aprovados. O cenário usa o fluxo real de “Confirmar pago” sobre banco fictício: pedido antigo por R$ 2.500,00, promissória assinada, recebimento confirmado, cadastro posterior com telefone diferente; antes do vínculo os indicadores mostram “A conferir”, e depois aparecem R$ 2.500,00 recebidos, saldo e atraso zerados, com uma única conta. Confirmar/retirar o vínculo não altera documentos nem pagamentos. Testes cobrem homônimos, CPF divergente, outras empresas, funcionário somente leitura e proprietário sem e-mail confirmado. O banco simulado agora respeita as projeções select do Firestore, inclusive campos aninhados. Regressões de CRM, build CRM e recebimentos aprovadas; build completo com 40 scripts aprovado.

O teste Chromium foi ampliado para o mesmo cenário em 390/1280, mas nesta sessão a execução foi bloqueada pelo sandbox antes de abrir o navegador (crashpad/setsockopt). A confirmação visual no aparelho continua pendente. Nenhum dado real do cliente foi lido ou alterado por ferramentas: a correção disponibiliza a conferência na própria consulta.

## Atendimentos somente no funil e histórico de alterações — V940

A Consulta do cliente deixa de listar atendimentos, de contá-los no histórico confirmado/para conferir, de oferecer o filtro Atendimentos e de criar resultados de busca a partir de contatos exclusivos do CRM. Textos de apresentação e atalho de histórico do atendimento foram retirados da consulta. Os registros operacionais e financeiros continuam aparecendo.

Os vínculos de identidade já conferidos por um atendimento continuam servindo para reconhecer o documento e o recebimento. Somente as referências mínimas de contato/documento são lidas do CRM, quando a conta já tem permissão de CRM; observações, interesse, valor estimado e próximas ações do atendimento não são consultados para esta tela. Não houve exclusão nem mudança dos atendimentos do funil. Os testes garantem que retirar o cartão de atendimento não desfaz a identificação de uma venda paga.

No funil, os novos eventos registram apenas as diferenças de processo: cliente/contato, interesse, valor, responsável, etapa, situação, próxima ação/data, previsão de entrega, observações, motivo da perda, vínculo/situação/confirmação/entrega do documento e envio confirmado. A tela apresenta campo, conteúdo anterior e novo. Dados que permaneceram iguais não são repetidos em cada ocorrência.

Salvar dados ou movimentar sem mudar os fatos não cria uma ocorrência de processo nem troca a última atividade visível. A revisão técnica da fila ainda avança e uma confirmação idempotente fica em operacoes, fora do histórico, para manter a ordem das alterações offline e permitir nova tentativa sem duplicação. Ler histórico e sincronizar documento sem alteração de negócio não geram histórico. Uma primeira reconciliação de assinatura interna sem mudanças é silenciosa. Eventos antigos sem diferenças estruturadas continuam preservados; não são apagados nem classificados retroativamente como falsos.

Validação: 19 testes de consulta, 2 testes da UI de consulta em DOM simulado, 6 testes específicos de histórico/processo e 5 suítes de regressão CRM aprovados; build completo e sintaxe dos 40 scripts aprovados. Os testes incluem CRM oculto nos resultados/filtros/contagens com identidade e recebimento preservados; leitura mínima de CRM sem ações/observações; edição e movimento sem alteração; antes/depois de alteração real; sincronização sem mudança; repetição idempotente; fila offline com comando sem alteração seguido de edição real e perda da primeira resposta; UI sem repetir etapa/responsável inalterados. Serviços reais usam banco fictício. Chromium continua indisponível nesta sessão pelo bloqueio de sandbox documentado na revisão anterior; a verificação visual no aparelho fica pendente. Nenhum dado real do Firebase foi alterado por ferramentas.

## Consulta guardada e atualização incremental — V941

Abrir a aba não inicia a leitura de todas as coleções. A autorização atual é conferida e uma cópia completa previamente guardada no IndexedDB é reaproveitada. O cadastro local permite pesquisar clientes imediatamente. A primeira seleção de um cliente, ou Consultar histórico, prepara a primeira cópia quando ainda não há uma válida. Escolher o cliente em uma cópia guardada mostra o resultado e confere novidades em segundo plano. Uma consulta recém-conferida pode ser reutilizada por 15 segundos na mesma sessão. Atualizar novidades sempre permite conferir novamente.

A cópia é separada por origem do site, empresa, usuário, versão de esquema e permissões atuais. Dados financeiros persistidos só são liberados depois de autorização online atual; offline, uma sessão que já os carregou mantém o aviso de desatualização, mas uma nova sessão não abre a cópia financeira sem essa validação. Mudança de empresa/usuário/escopo limpa a tela e invalida respostas pendentes; recusa de acesso elimina a cópia ativa. O IndexedDB grava registros, manifestações de IDs e pontos de atualização juntos, em uma transação. Erro de quota não apaga a consulta em memória nem anuncia que ela foi guardada.

A carga inicial continua paginada. O readTime do primeiro lote é usado para alcançar mudanças ocorridas durante essa carga, antes de finalizar a cópia. As atualizações seguintes usam uma curta escuta nativa Firestore v1 Listen, retomada por resume_token do alvo idêntico e encerrada somente em snapshot consistente CURRENT/read_time. Isso inclui documentos incluídos/alterados, exclusões físicas e documentos que saíram do filtro; não depende de campos de data digitados, relógio do usuário ou mudança em todos os gravadores existentes. Promissórias continuam filtradas por empresa no alvo do servidor.

Cada ponto de atualização é autenticado por HMAC e vinculado a empresa, usuário, permissões, versão e fonte. O segredo é derivado da credencial já configurada do servidor e não vai ao navegador. O escopo e as permissões são revalidados depois de receber as mudanças e antes da resposta. Os documentos recebidos internamente pela escuta passam pela mesma máscara de campos da consulta paginada e pela projeção segura; notas do funil, assinaturas, tokens e custos privados não entram na cópia. O cliente de baixo nível @google-cloud/firestore é uma dependência explícita; nenhuma configuração/trigger do Firebase foi alterada.

A lista local de IDs também é atualizada. Contagens de existência incompatíveis, cursor expirado/RESET, segredo trocado ou excesso de mudanças provocam reconstrução apenas da fonte afetada; nunca se conclui uma atualização parcial como se estivesse atual. Falha de conexão, interrupção do stream ou pausa preservam a última cópia completa e indicam que ela ainda não foi conferida. Se um cursor não for mais aceito após muito tempo sem uso, pode ser necessário reler aquela área. Alterações em uma fonte são aplicadas de uma vez, sem remover linhas de outras fontes; cargas continuam identificadas por suas linhas originais. Retornos sem alterações avançam o ponto de atualização sem recalcular todo o histórico por fonte. O resultado do cliente é reaproveitado em memória até mudarem os registros, a identidade, as permissões, a completude ou o dia usado para os atrasos.

Validação: 19 testes de histórico/serviço anteriores, 13 novos testes de protocolo/cache e 10 testes da UI real em DOM simulado aprovados, além de regressões de CRM, histórico de processo, build CRM e recebimentos. Cenários: abrir sem varredura; primeira seleção; recarregar com cópia pronta; retomada sem novas consultas integrais; inclusão/edição sem timestamp; exclusão física; alteração durante a primeira paginação; promissória transferida para outra empresa; pagamento estornado com saldo atualizado; RESET/excesso de mudanças; stream interrompido/timeout; pontos adulterados/fora do escopo/expirados; perda de acesso; cache incompleto/corrompido; quota e commit atômico de IndexedDB; pausa/retomada; autorização online antes de liberar dados financeiros persistidos; campos privados de CRM ausentes tanto na carga inicial quanto nas novidades. Os serviços de negócio e o parser do protocolo são reais; banco e transporte Listen são simulados. Build completo com 40 scripts aprovado. A conexão gRPC real com o banco e o IndexedDB do aparelho do usuário ainda precisam ser conferidos na prévia; não foram lidos nem alterados registros reais por ferramentas.

## Falha de inicialização da atualização no servidor — V942

Após relato real de PLATFORM_INTERNAL com consulta parcial, foi encontrada uma incompatibilidade no import dinâmico do SDK. A versão 7.11 do @google-cloud/firestore declara v1 como getter CommonJS lazy e não enumerável. Node ESM pode disponibilizar esse getter somente pelo default export; desestruturar v1 do namespace produz undefined. O resolvedor agora aceita tanto o namespace nomeado dos bundles quanto default.v1 do Node e valida o construtor antes de usá-lo. O formato da API/cópia/checkpoints permanece o mesmo; vínculos e pagamentos não são alterados.

Durante a primeira carga incompleta, os quatro saldos exibem Carregando, inclusive se uma conta já estiver disponível, em vez de sugerir saldo/recebimento zero. Histórico e pagamentos incompletos também mostram que estão carregando, em vez de apresentar contagens vazias como definitivas. Quando a consulta não termina, o cartão do cliente também orienta usar Continuar consulta, pois a mensagem superior pode estar fora da tela. A retomada conserva os lotes já recebidos e só conclui/persiste a cópia depois de todas as fontes estarem conferidas.

Validação: 14 testes de protocolo/cache, 12 testes de UI em DOM simulado e regressões de histórico/CRM/recebimentos aprovados; build completo e sintaxe dos 40 scripts aprovados. O novo teste importa de verdade um módulo CommonJS temporário com o mesmo getter não enumerável do SDK, comprova que o named export não existe e que o resolvedor encontra o construtor pelo default; o namespace nomeado dos bundles continua funcionando. A UI simula a falha inicial, apresenta Carregando, retoma as páginas já obtidas e volta a exibir R$ 2.500,00 recebidos e saldo zerado sem escritas de negócio. A correção não foi testada contra dados reais do Firebase por ferramentas; o uso na prévia continua sendo a verificação do ambiente real.

## Textos da consulta em português — V943

As situações deixaram de mostrar códigos internos em inglês nos cartões e nos detalhes: signed vira Assinado (ou Assinada nas promissórias), active vira Ativo, pending-review vira Aguardando conferência, pending em documentos de assinatura vira Aguardando assinatura, e cancelamento/revogação/pagamento também têm rótulos em português. Um código desconhecido mostra Situação a conferir, em vez de expor uma expressão técnica. Os códigos armazenados e usados nos cálculos continuam originais.

Datas de documentos, entrega, próximas ações, parcelas e pagamentos são apresentadas como dia/mês/ano, sem converter a data simples para outro dia por fuso horário. Datas/horários inválidos mostram Data a conferir, sem Invalid Date. Falhas de conexão, tempo limite ou resposta não legível também recebem explicações em português no lugar das mensagens nativas do navegador. Nomes, descrições livres, referências e identificadores dos registros não são traduzidos nem regravados.

Validação: 20 testes de domínio/serviço, 14 testes da UI em DOM simulado e regressões de sincronização aprovados; build completo de 40 scripts aprovado. Testes verificam cartões e diálogo de comprovante Assinado, financeiro Ativo, parcelas/pagamentos com datas brasileiras, situações desconhecidas, datas inválidas e falhas nativas Failed to fetch/TimeoutError sem exposição do texto em inglês. O código signed permanece intacto no banco fictício após consultar os detalhes, sem qualquer escrita de negócio. A alteração é de apresentação e funciona também sobre os registros já guardados no aparelho; não exige reconstruir a cópia nem alterar pagamentos.

### Toras na consulta do cliente — V945

Compras e serviços de mão de obra de toras passam a ter fontes próprias na consulta, incluindo registros antigos sem corte por data. As fontes financeiras continuam exclusivas do proprietário com e-mail confirmado. Cada comprovante mostra as espécies, diâmetros, comprimentos, quantidades, volume e valores registrados. A compra mostra também frete e outras despesas; valores negociados não são recalculados pela consulta.

O comprovante usa a mesma identificação determinística do lançamento financeiro original. A compra consulta os pagamentos atuais do financeiro; a mão de obra consulta os recebimentos do serviço, incluindo os posteriores à confirmação. O caixa fica no histórico, sem repetir sua soma. Valores, identidade ou pagamentos inconsistentes ficam para conferência. Recebidos e saldo a receber ficam separados dos valores pagos ao fornecedor e do saldo a pagar, com atraso de cada lado. Cancelamentos preservam o histórico e seguem a regra já existente de excluir contas canceladas dos saldos ativos.

Nome semelhante não confirma o vínculo. Registros antigos sem identificação segura aparecem para conferência; a confirmação grava apenas a associação e sua auditoria, sem alterar a compra, venda ou pagamento original. Vínculos e leituras continuam limitados à empresa e às permissões atuais.

A cópia local anterior é aproveitada quando a única mudança de contexto é a inclusão dessas duas fontes. O servidor calcula a compatibilidade com as mesmas permissões anteriores e aceita seus pontos assinados somente para as fontes já autorizadas. Assim, só as duas áreas novas precisam da primeira leitura; as demais conferem novidades, alterações e exclusões. As páginas de comprovantes ficam limitadas a 20 documentos.

Validação: transações reais dos módulos sobre banco simulado, compras antigas, homônimos, associação somente de metadados, pagamentos posteriores, quitação, cancelamento, inconsistências, campos privados, empresa/permissões, paginação, atualização incremental e migração da cópia anterior. Testes da interface executam o JavaScript em DOM simulado. Nenhum registro Firebase real foi lido ou alterado pelas ferramentas.

### Dados do cliente e acréscimo no orçamento — V950

O formulário separa Dados do cliente e Ajustes do orçamento. Nome e telefone continuam visíveis; CPF/CNPJ, e-mail e endereço ficam em uma seção opcional. A seleção explícita de cliente preenche seus dados; ajustes manuais pertencem ao documento e não alteram o cadastro original. Os dados são preservados no rascunho e ao guardar/reabrir, e acompanham o cabeçalho da impressão, o pedido salvo, o link compartilhado e a promissória.

O acréscimo é um valor fixo em R$, em centavos, somado depois do desconto, com descrição opcional de até 300 caracteres. Permanece separado dos percentuais de beneficiamento e dos itens físicos. O cálculo comercial, CRM, recebimentos, consulta de clientes e anexos comerciais usam o total ajustado. A cópia comercial mantém o acréscimo fixo, aplicando seus percentuais somente às linhas. Na promissória, o valor entra na rubrica já existente Outras despesas e é conferido contra o pedido original. Valores inválidos bloqueiam guardar/compartilhar e deixam o total atual a conferir. A geração de PDF pelo botão valida o campo.

Validação: operações reais de guardar/editar/abrir em VM com persistência e fila simuladas, cálculo com desconto/serviços/arredondamento, recebimento em banco simulado, dados normalizados do link, snapshot e validação da promissória, cópia comercial; verificações estruturais do HTML e compilações de prévia/produção. O navegador automatizado permaneceu indisponível no sandbox; nenhuma alteração em dados Firebase reais foi feita pelas ferramentas. A exigência de cliente cadastrado antes de qualquer operação permanece adiada conforme combinado.

### Acréscimo por percentual ou valor — V951

O seletor Tipo de acréscimo permite Valor em R$ ou Percentual (%). O percentual aceita de 0 a 100, com duas casas decimais, e é aplicado ao total com serviços após o desconto, arredondado em centavos. O servidor calcula o valor a partir da base atual e do percentual, sem confiar em um valor monetário antigo salvo no mesmo objeto. Alterações dos itens ou do desconto recalculam o acréscimo. Os acréscimos antigos em reais mantêm o comportamento anterior.

O tipo e o número informado ficam no rascunho e no pedido salvo; reabrir mantém a seleção. O resumo atual, o pedido/PDF e o link mostram o percentual junto ao valor calculado. Recebimentos, CRM, promissória e anexos usam o mesmo cálculo comercial; os anexos comerciais continuam congelando o valor do acréscimo do documento original. Descrição opcional preservada.

Validação: oito casos de orçamento, incluindo guardar/editar/reabrir o modo percentual, alteração da base, beneficiamento/desconto, centavos, recebimento no banco simulado, rejeição de percentuais inválidos e compatibilidade com valor fixo. Regressões dos módulos de pedidos, consulta, CRM e compartilhamento e compilação completa. Nenhuma operação sobre registros Firebase reais foi executada pelas ferramentas.

### Valor removido ao desvincular documento do CRM — V952

Desvincular o orçamento ou pedido agora zera o valor do atendimento, além de retirar o vínculo. O cartão mostra Valor a definir e a quantia deixa de compor o total da etapa. A alteração de valor fica no histórico; o documento original e suas operações continuam preservados.

Cartões antigos cuja última alteração foi Desvincular documento, sem documento ou proposta anterior vinculados, também deixam de mostrar e somar o valor retido. Essa correção de exibição não reescreve registros antigos em lote. A próxima alteração legítima no processo mantém o valor corrigido e registra a diferença; uma nova estimativa informada manualmente continua válida.

Verificações: desvinculação de atendimentos abertos, perdidos e concluídos, preservação de documentos, liberação do vínculo único, registro da alteração de valor, compatibilidade de propostas anteriores e correção dos valores antigos sem mutação da fonte. Compilação completa e regressões de CRM, histórico e orçamento.

### Propostas preservadas no histórico e última proposta no cartão — V953

A decisão anterior de zerar o cartão ao desvincular foi substituída: o cartão mantém o valor da última proposta. Quando outro documento é vinculado, seu valor substitui o anterior; não há soma das duas propostas. A identificação Última proposta distingue o valor sem vínculo ativo. Valores zerados pela versão anterior podem ser recuperados do evento exato de desvinculação, sem gravar uma migração em lote.

O servidor preserva cópias das peças, medidas, quantidades, valores, desconto e acréscimo em uma coleção do próprio atendimento, independente do orçamento/pedido original. As versões são identificadas pelo conteúdo, não são sobrescritas pelo aplicativo e os eventos de vínculo, desistência e desvinculação apontam para a cópia correspondente. Mudanças nas peças, mesmo com total igual, preservam uma nova versão. Propostas existentes ainda disponíveis são preservadas na reconciliação; documentos excluídos antes de qualquer cópia não podem ser reconstruídos.

Histórico oferece Ver proposta preservada e Ver última proposta preservada. A leitura das peças é sob demanda, exige acesso atual ao CRM e à consulta de pedidos e permanece restrita à empresa e ao atendimento. A lista do funil e os eventos não carregam centenas de peças. A cópia continua acessível quando o documento original é excluído; não recria venda, estoque ou pagamento. Custos privados, imagens de assinatura e campos técnicos são excluídos da cópia.

Validação: transações e exclusões em banco simulado, desistência, troca de documentos sem somar valores, cópias imutáveis, revisão de peças sem mudança de valor, leitura por empresa/permissões, falha atômica, recuperação do valor anterior e exibição da cópia sem abrir o documento de origem. Nenhum dado Firebase real foi lido ou alterado pelas ferramentas. Consulta da cópia exige conexão; o histórico já guardado segue o funcionamento offline anterior.

### Painel fixo e rolagem por coluna do CRM — V955

O CRM ocupa a área disponível abaixo do cabeçalho do sistema, respeitando o menu lateral quando visível. Os botões e filtros ficam em um painel compacto de largura completa. Cada etapa mantém título e total visíveis e ganha uma área própria para rolar os cartões, por mouse, toque ou teclado. As colunas têm largura mínima para leitura; telas menores permitem navegar horizontalmente entre elas, sem comprimir os cartões.

Atualizações do CRM e Mostrar mais preservam a posição de cada coluna e a posição horizontal do funil. Uma mudança nos filtros reinicia a posição dos resultados. Ao sair do CRM, as regras de tela fixa são removidas; outras páginas mantêm sua navegação. A disposição se adapta à largura e à altura disponível.

Validação: montagem completa, regressões de CRM e verificação em DOM simulado das cinco áreas independentes, títulos fora da rolagem, preservação/reset das posições, alinhamento com o cabeçalho e limpeza do modo fixo ao sair. O Chromium automatizado continuou indisponível no ambiente; a disposição visual deve ser conferida na prévia. Não há alteração em dados, cálculos, vínculos ou permissões.

### Correção do espaço acima do painel do CRM — V956

A foto de validação mostrou espaço vazio acima do painel e pouca altura para os cartões. A área ativa do CRM agora se prende diretamente aos limites visíveis da tela, abaixo do cabeçalho e ao lado do menu, em vez de depender da posição e altura do elemento principal da página. A altura é definida pelos limites superior e inferior, sem o percentual herdado que podia reduzir o espaço útil. As regras dessa área não dependem de seletores :has(); a rolagem interna de cada coluna permanece igual. Ao entrar, também é reiniciada a posição do conteúdo principal anterior.

Compilação completa e regressões aprovadas. Tentativa de navegador automatizado voltou a falhar na inicialização do Chromium por setsockopt: Operation not permitted; não houve confirmação visual automatizada. A disposição precisa ser conferida no computador da prévia.

### Painel único com um atendimento aberto — V957

A visualização por colunas foi substituída por um único cartão de largura completa. Busca e etapa continuam visíveis; um seletor lista todos os atendimentos encontrados. Anterior/Próximo permitem navegar um de cada vez, com indicação da posição e quantidade. Responsável, situação e contatos atrasados ficam em Mais filtros, recolhido inicialmente. As ações do cartão e suas permissões permanecem as mesmas.

A área recebe uma altura explícita calculada com a parte visível da janela, em vez de depender de altura automática e distribuição de colunas. Somente o cartão aberto rola. A posição é mantida por atendimento durante atualizações e ao voltar para um cartão; mudanças nos filtros reiniciam a rolagem. O logo do cabeçalho é ocultado enquanto o CRM está aberto para liberar espaço e volta nas demais telas.

Verificações em DOM simulado com o JavaScript real: 110 atendimentos acessíveis, somente um cartão renderizado, seletor/Anterior/Próximo, limites da navegação, filtros, lista vazia, preservação de rolagem e altura explícita da janela. Compilação completa e regressões do CRM aprovadas. Validação visual no computador da prévia ainda necessária devido à indisponibilidade do Chromium no ambiente.

### Cartão selecionado cortado em faixa — V958

Na conferência pelo usuário, o seletor já listava os atendimentos, mas a região do cartão ficava achatada e cortava o conteúdo. A área passa a receber uma altura em pixels medida entre sua posição real abaixo dos controles e o limite visível da janela. A organização interna usa três linhas de grade (etapa, resumo e conteúdo rolável), sem a sequência de bases flexíveis zeradas. A medição acompanha mudanças na janela, nos controles/filtros, no aviso de busca e a troca de cartão.

Validação: teste do módulo real de dimensionamento com controles expandidos, redimensionamento da janela, substituição do cartão e saída do CRM; cinco regressões existentes do CRM e montagem completa aprovadas (40 scripts). O Chromium continua impedido de iniciar pelo ambiente (syscalls de socket bloqueadas); a exibição visual precisa ser conferida pelo usuário na prévia.

### Agenda de próximos contatos — V960

Novo botão Agenda no cabeçalho, disponível com permissão de consulta ao CRM em todas as telas. O contador mostra apenas lembretes do próprio responsável para hoje e em atraso. O painel abre Atrasados, Hoje e Próximos dias, com cliente, próxima ação, data em português e etapa atual. Pode alternar entre Meus atendimentos e Todos os responsáveis da empresa. Abrir atendimento preserva o atendimento exato mesmo quando existem clientes com o mesmo nome.

A agenda é uma projeção dos registros originais do CRM, sem documentos ou cópias adicionais. A edição substitui o lembrete; negociações perdidas, concluídas ou entregues não aparecem. Empresa, usuário e permissão são conferidos em cada leitura; a troca de sessão recria o store autorizado e fecha conteúdo sem acesso.

Não há nova varredura automática do banco em segundo plano: o contador lê o cache existente; abrir a agenda faz uma atualização usando o fluxo do CRM e há botão Atualizar agenda. Dados offline/pendentes são indicados. O dia segue America/Sao_Paulo, como o CRM atual.

Esta entrega inclui agenda e contador internos. Notificações push com o sistema fechado NÃO estão habilitadas: ainda exigem implementação e configuração do serviço de envio, credenciais de aplicação e autorização do navegador. Essa limitação é informada na própria agenda; nenhuma permissão do aparelho é solicitada sem um serviço funcional.

Validação: projeção isolada por empresa/responsável, atualização usando o reducer real do CRM, deduplicação, encerramento, virada do dia e UI real em DOM simulado (abertura, edição e perda de acesso), regressões CRM e build completo. Nenhum acesso por ferramentas aos dados reais do Firebase.

### Sino e menu da agenda — V961

O botão textual Agenda foi substituído por um sino de contorno com contador (oculto quando zero, 99+ acima de 99). No celular fica ao lado esquerdo do botão de menu, usando a mesma posição vertical; a primeira linha do cabeçalho reserva espaço para os dois. No computador o sino fica no canto do cabeçalho. Novo acesso Agenda e lembretes no menu lateral, com a mesma contagem. Ambos abrem a agenda existente, sem duplicar painel ou registros. Rótulo acessível, tooltip e áreas de toque de 44px. Os dois acessos são ocultados sem permissão CRM, e o sino é ocultado na tela de produção completa e na impressão.

Build completo aprovado (40 scripts). Testes existentes da agenda atualizados para contador vazio/com lembretes, abertura pelos dois acessos e perda de permissão; quatro testes aprovados. Nenhuma alteração em regras de agenda ou notificações externas.

### Seleção por espécie, tipo e medidas em Unidade — V962

A calculadora por unidade passa a oferecer seletores de espécie, tipo/produto, bitola e largura opcionais, com comprimento digitável (aceita vírgula ou ponto). O seletor original permanece para identificar produto/qualidade quando existe mais de uma opção. Bitola e largura vazias usam as medidas do produto selecionado; ao escolher um produto, seu comprimento reconhecido é preenchido.

As opções e os preços continuam vinculados ao ID cadastrado. As medidas antigas no texto da bitola são reconhecidas somente no formato explícito espessura x largura x comprimento (cm/cm/m); descrições livres não são interpretadas ou migradas. O comprimento digitado seleciona uma variante já cadastrada, sem criar outra dimensão sob um estoque de medida diferente. Medidas novas devem ser cadastradas antes do lançamento. Não há alteração de fórmulas, preço por unidade, estoque, histórico ou cadastro por ferramentas.

A escolha é validada novamente antes de lançar, inclusive se o usuário digitar e tocar em lançar antes do debounce. Opções estáveis preservam a seleção nativa no Android e a digitação. Outros modos não exibem esses campos.

Validação: três testes do modelo e UI real em DOM simulado, incluindo legado 5x5x2.20 e 10 × 10 cm × 2,20 m, padrões opcionais, variantes/qualidades, comprimento inválido/inexistente, ID/preço de lançamento e troca de modo. Build completo (40 scripts), doze testes de unidade/estoque/orçamento e regressões de cadastro e latência aprovados. O teste antigo de total do orçamento falhava também na base V958 por não fornecer o campo de acréscimo introduzido em V950; a fixture agora fornece acréscimo zero, mantendo a mesma asserção de total. Sem teste visual automatizado pelo Chromium, que permanece indisponível no ambiente.

### Entregues e finalizados somente para consulta — V963

Cartões com situação concluída, etapa entregue ou documento entregue mantêm Histórico, Ver documento e as visualizações de peças/proposta já disponíveis. Editar, Desvincular, Marcar perdida, Reabrir e movimentação de etapa deixam de aparecer. Os cartões mostram Atendimento finalizado · Somente consulta. As ações dos atendimentos ativos e a reabertura de negociações perdidas ainda não entregues permanecem.

A mesma regra existe no reducer compartilhado (incluindo fila offline) e no servidor. O servidor confere também o estado atual do documento: um cartão ainda aberto em aparelho desatualizado não pode desvincular uma entrega já registrada. Repetições de comandos já confirmados mantêm a resposta idempotente. A sincronização dos fatos do documento original e as consultas ao histórico e cópias preservadas continuam permitidas. Uma nova necessidade do cliente usa outro atendimento. Trocas e devoluções foram explicitamente deixadas para uma próxima etapa.

Validação: quatro novos testes cobrindo todas as mutações em concluídos, recusa sem nenhuma escrita, arquivos/histórico/documento preservados, repetição idempotente, entrega posterior ao cache, sincronização de fatos, reducer offline e renderizador real das ações. Regressões CRM, histórico, propostas, recuperação de orçamento, agenda e integração aprovadas; build completo com 40 scripts. Os testes antigos que autorizavam marcar perda e desvincular entregues foram atualizados para a nova regra solicitada.

### Layout de Unidade no padrão da calculadora — V964

Reorganização da tela por unidade para seguir as mesmas linhas da calculadora habitual: espécie ao lado do total; bitola ao lado do tipo; largura junto ao botão de lançar; comprimento abaixo, ao lado da escolha de produto/qualidade. O formulário vertical duplicado e os avisos repetidos deixam de ocupar a tela. O atalho Mad. verde é ocultado em Unidade, que não utiliza essa condição.

O total, o seletor do cadastro e o botão de lançar são os mesmos nós originais, com os mesmos IDs e eventos. São posicionados no painel de Unidade apenas durante esse modo e restaurados à posição original ao sair. Quantidade, destinos, prévia e resumo mantêm o funcionamento existente. Os filtros e a validação de medidas de V962 permanecem.

Build completo de 40 scripts aprovado. Quatro testes de seleção/layout aprovados, incluindo entrada repetida no modo, restauração da ordem e preservação do valor dos controles; doze testes de lançamento/estoque/orçamento por unidade aprovados. Conferência visual no aparelho ainda necessária.

### Bitola e largura digitáveis — V965

Bitola e largura da calculadora por unidade agora são campos de texto com teclado decimal, assim como comprimento. Aceitam vírgula ou ponto, e campos vazios usam a medida do produto cadastrado. A digitação não é reformatada nem apagada nas atualizações das opções. As três medidas usam comparação numérica normalizada com o cadastro, preservando IDs, preços e estoque.

Validação: quatro testes da seleção/layout aprovados, incluindo digitação real de bitola/largura, preservação dos valores, vírgula/ponto, campos vazios e medidas inválidas; doze regressões de unidade aprovadas; build completo com 40 scripts.

### Medidas livres em Unidade, sem campo extra — V966

Correção de escopo solicitada pelo usuário: bitola, largura e comprimento são medidas livres de lançamento, sem exigir uma variante com as mesmas dimensões no cadastro. O campo Produto / qualidade abaixo de lançar foi retirado. Espécie e Tipo selecionam diretamente o ID cadastrado e seu preço por unidade; quando há tipos repetidos, o próprio seletor de Tipo distingue qualidade/medida, sem um quarto seletor.

O seletor técnico original fica oculto e continua ligado aos eventos de lançamento. Digitar medidas não altera a seleção do tipo e não zera o preço. Os campos de medida aceitam vírgula/ponto e valores positivos; se houver campos vazios, as medidas reconhecidas do produto são mantidas. Uma descrição livre antiga não é convertida em dimensão presumida.

O lançamento preserva quantidade e volume canônico como unidades, sem cálculo em m³. Medidas livres são copiadas em espessura/largura/comprimento e na descrição de bitola do lançamento, sem regravar o cadastro. Preço por unidade permanece o do tipo selecionado. A identidade de estoque existente distingue bitolas: uma peça com medidas diferentes não consome automaticamente estoque de outra medida. Entradas, transferências, históricos e documentos mantêm seus caminhos existentes.

Validação: cinco testes da seleção/layout/entrada, com o exemplo 32 unidades, 5 × 6 cm × 2,5 m, valor pelo preço cadastrado, medidas preservadas, zero alteração de cadastro, ausência de mistura de tamanhos em estoque, campos vazios e inválidos; doze testes de unidade/estoque/orçamento e regressões cadastro/latência aprovados. Build completo de 40 scripts aprovado.

### Preço junto ao tipo e fluxo padrão por unidade — V967

O preço por unidade aparece ao lado do rótulo Tipo, no mesmo padrão visual das outras modalidades. A prévia inferior permanece com preço, quantidade e valor total. Ao tirar a seleção, o preço ao lado do tipo volta a — /un.

Fluxo de teclado: espécie leva à bitola quando o tipo é único (ou ao seletor de Tipo quando há mais opções); escolher Tipo leva à largura; Enter avança de bitola para largura, comprimento e quantidade. Enter na quantidade retorna à largura, como no fluxo normal, e o lançamento continua pelo botão ou Espaço no computador. O atalho Espaço reconhece também os novos campos de medida.

Depois de um lançamento salvo, a largura fica vazia, a quantidade volta a 1 e o foco retorna à largura; espécie, tipo, bitola e comprimento permanecem. Os mesmos guardas do teclado mobile evitam reabertura forçada e impedem apagar edições feitas enquanto a gravação estava em andamento. Nenhuma mudança em preço, estoque ou persistência.

Build completo aprovado (40 scripts), três testes novos de preço/reset/proteção de edições em gravação, cinco de seleção/layout/medidas, doze de unidade e regressões de teclado desktop e mobile aprovados.

### Referência de bitola, largura e comprimento com preço proporcional — V968

Cadastro por unidade agora tem Bitola de referência (cm), Largura de referência (cm) e Comprimento de referência (m) separados. Os três são positivos e necessários ao salvar pela nova tela. O preço informado corresponde à peça dessas dimensões. A descrição de bitola compatível com estoque/documentos continua sendo gerada; ao editar um cadastro antigo com as mesmas medidas reconhecidas, preserva-se exatamente seu texto anterior e ID, sem trocar a identidade do saldo já lançado.

Novos lançamentos de cadastros salvos com a referência estruturada usam:
preço da unidade = preço de referência × (bitola digitada / bitola de referência) × (largura digitada / largura de referência) × (comprimento digitado / comprimento de referência).
Campos vazios usam a dimensão de referência. A interface recalcula ao digitar, inclusive o valor junto ao Tipo e o total. O lançamento calcula novamente de forma síncrona para não depender do debounce da prévia.

O preço da unidade é arredondado ao centavo uma vez e multiplicado pela quantidade inteira. Medidas e preço de referência são copiados para o lançamento, além do preço final por unidade; a quantidade continua sendo unidades, sem conversão para m³. Alterações posteriores do cadastro não recalculam os preços de lançamentos ou documentos salvos. Produtos antigos sem referência estruturada continuam com o preço fixo até serem editados e salvos na nova tela. Nenhuma migração ou alteração de dados reais foi executada.

Validação: cinco novos testes de referência (campos inválidos, compatibilidade de cadastro com saldo legado, proporção nas três dimensões, vírgula/ponto, centavos, valores salvos imutáveis e comportamento antigo). Teste da prévia real confirma preço junto ao Tipo e total reativo, inclusive erro de dimensão. Regressões de unidade, cadastro, seleção, fluxo e latência aprovadas; build completo com 40 scripts.

### Várias medidas com atacado e varejo por unidade — V969

Cadastro de Unidade organizado em blocos: Bitola | Largura | Comprimento em três colunas; Atacado | Varejo abaixo, em duas colunas. + Nova medida acrescenta outro bloco para o mesmo produto/qualidade, até 50 referências. Cada medida exige varejo positivo e aceita atacado opcional. Duplicações exatas de dimensão são recusadas. Edição reabre todos os blocos e é possível remover medidas mantendo ao menos uma. Os blocos ficam em um único registro de catálogo; o preço e referência principais continuam espelhando a primeira medida para compatibilidade.

A referência segue bitola, depois largura e comprimento: igualdade ou maior referência abaixo da medida digitada; abaixo da primeira referência, usa a primeira. O restante do cálculo continua proporcional às três dimensões. A referência e a categoria usadas aparecem na prévia. Cada novo lançamento copia seu par de preços proporcionais de varejo e atacado, evitando que mudanças posteriores do cadastro alterem preços salvos.

Configuração Preços automáticos por documento ganha Atacado a partir de (unidades), inteiro positivo. Quando os preços automáticos estão ativados, atingir esse mínimo pela soma de unidades do orçamento ou carga em montagem aplica atacado nos novos itens habilitados. Os limites antigos de m³/m²/linear continuam com sua regra original (varejo até o limite, atacado acima). Atacado ausente mantém varejo com aviso. Produtos e documentos antigos por unidade permanecem com preços bloqueados; não há migração de dados. O preço por unidade é arredondado em centavos antes da multiplicação pela quantidade.

A prévia junto ao Tipo considera também o lançamento ainda digitado. Orçamento público de novos produtos habilitados usa o mesmo mínimo para a medida principal publicada, mantendo o comportamento dos produtos antigos. Custos, estoque e dados privados não são publicados.

Validação: sete novos testes com referências/fixas inválidas e duplicadas, seleção por faixas, proporções, mínimo exato e soma de linhas, fronteiras antigas preservadas, atacado ausente, preços antigos/snapshots, prévia real, formulário real em DOM simulado e orçamento público. Dez arquivos de regressão aprovados (preços, prévia, configuração autenticada, orçamento público, unidade, cadastro, referência, fluxo, seleção e latência). Build completo de 40 scripts aprovado. A fixture de prévia linear antiga também falhava na base V958 por não importar linearWidthEnabledV921; passa a importar os helpers reais, sem mudar suas asserções.

### Devoluções pelo menu, vinculadas a Pedido ou Carregamento — V970

Nova entrada Trocas e devoluções no menu lateral e na navegação do responsável, habilitada na prévia. Primeira etapa combinada: devolução parcial/total, registro de condição física, entrada dos materiais aprovados e crédito reservado para acerto posterior. Troca com reposição, uso do crédito, abatimento de dívida, reembolso e estorno financeiro não fazem parte desta primeira etapa.

O usuário escolhe Pedido ou Carregamento, consulta até 100 registros por página, filtra por cliente/data/referência e abre a entrega. São elegíveis pedidos entregues e carregamentos já baixados e consistentes. Carregamentos de clientes que compartilham viagem continuam separados por grupoCargaId; a devolução não altera viagem, gastos comuns, vizinhos ou venda original. Carregamentos com pedidos comercialmente vinculados encaminham a devolução ao pedido para evitar dupla representação.

Cada item mostra medidas e quantidade ainda devolvível. A quantidade pode ser parcial, inteira em peças/unidades ou fracionada na unidade de volume/metragem indicada. Material aprovado, com cadastro e medidas físicas válidas, cria uma entrada no Estoque 1 ou 2 e seu movimento. Material em avaliação ou danificado é registrado no comprovante, fora do estoque disponível. Quantidades por volume fechado/lastro sem peça física conferida não são convertidas em peças presumidas: exigem Em avaliação. A entrada física não usa o preço de venda como custo de aquisição; o custo de retorno fica sujeito à conferência no financeiro existente.

Por confirmação explícita do usuário, o crédito é SOMENTE o material com o desconto da venda. Serviços, frete, acréscimos e gastos da viagem não entram. O cálculo usa os valores originais do documento e arredondamento cumulativo, para que várias devoluções parciais nunca excedam a quantidade/valor devolvível. O custo de coleta pode ser informado separadamente como registro, sem deduzir o crédito nem gerar baixa automática no caixa.

Uma conferência mostra quantidades, destinos e crédito antes de confirmar. O servidor revalida proprietário autorizado, empresa, plano, assinatura da origem e revisão do saldo dentro de transação. Estoque, movimento, comprovante e saldo cumulativo são gravados juntos, sem escrever nos pedidos, cargas, recebimentos ou caixa originais. IDs e assinatura da tentativa impedem repetição; duas confirmações concorrentes do mesmo saldo não podem ultrapassá-lo. A tentativa é guardada na sessão do aparelho para consultar/retomar o mesmo comprovante após resposta perdida ou recarga, antes de iniciar outra devolução.

Histórico do módulo lista comprovantes paginados, com copiar texto e imprimir/salvar PDF. A Consulta do cliente recebe a fonte Devoluções e créditos, com crédito reservado separado de pagamentos e contas a pagar/receber. Não há alteração automática de dívida, reembolso ou resultado financeiro por esse crédito reservado. A mudança de versão reaproveita o cache autorizado antigo e consulta apenas a nova coleção; testes comprovam ausência de nova varredura de todos os registros.

Validação: nove testes novos de transação/UI/modelo, cobrindo crédito material com desconto e sem serviços, estornos/caixa originais intactos, parcial/total, repetição, simultaneidade, falha atômica, proprietário/empresa/data, fonte alterada, pedido representado em carga, medidas/unidades, estoque disponível versus avaliação/danificado, viagem/vizinho intactos, histórico do cliente, confirmação em duas etapas e recuperação após resposta perdida/recarga. Oito arquivos de regressão aprovados (consulta, cache incremental, toras, UI da consulta, CRM, entregues somente consulta, unidade e custo médio). A suíte da consulta agora inclui migração da versão imediatamente anterior lendo somente DevolucoesV970. Build completo com 40 scripts aprovado. Chromium indisponível no ambiente: conferir visualmente na prévia. Nenhum dado real do Firebase foi lido ou alterado por ferramentas.


Devoluções: calculadora interna de peças para madeira em m³. Cada material aceita bitola/largura em cm, comprimento em m e quantidade inteira; várias medidas somam o volume e respeitam o saldo. Crédito calculado no servidor pela venda original descontada. Medidas preservadas na conferência/comprovante; aprovadas geram entradas físicas separadas, sem preço/custo inventado. Entregas contadas em peças exigem medidas originais; entregas por volume admitem conferência das medidas reais. Limite de 50 medidas por confirmação e idempotência mantidos.

Pedidos e histórico de entregas: linhas de vendaFechadaM3 agora identificam Volume fechado, exibem larg. mista quando a largura não foi informada e usam — na quantidade de peças. Largura específica permanece visível. O mesmo HTML é usado no PDF do cartão. Correção exclusivamente visual; não recalcula nem grava dados históricos.


V973 — Devolução pela calculadora original
Selecionar a entrega mostra apenas cliente, referência, Abrir documento e Devolver. Devolver abre os campos nativos com painel retrátil Devolução e seletor do material original, condição, data/motivo e origem. Volume fechado abre no modo correspondente, podendo mudar para peças e informar medidas/quantidade parcial. Os lançamentos nativos são interceptados antes de orçamento/estoque/carga/pacotes: cada toque registra uma devolução atômica, crédito reservado pelo material original descontado, movimentação e estoque (apenas aprovados). Abaixo aparecem somente materiais devolvidos nesta sessão. Não executa troca/reposição, uso de crédito, abatimento, reembolso ou caixa.

Estoque é obtido da linha original ou das cargas concluídas vinculadas ao item do pedido; verde1/verde2 voltam ao estoque correspondente mantendo a condição física salva. Origem não registrada ou dividida entre estoques exige escolha explícita. Servidor revalida a origem no lançamento; metadados de origem não alteram a assinatura antiga dos documentos. Volume fechado aprovado retorna como registro medido em m³ (quantidade zero e marca de volume fechado), sem inventar medidas nem contagem de peças. Peças medidas retornam separadamente.

O comando imutável é salvo antes da requisição; duplo toque bloqueado. Resposta incerta bloqueia novos lançamentos até consultar ou repetir exatamente a mesma referência. Recarregar recupera o comprovante pendente; troca de empresa bloqueia o contexto e restaura os controles. Ao sair, modo, campos e destino anteriores da calculadora são restaurados. Tela antiga com todos os itens/campos e minicalculadoras foi retirada.

Validação: testes com banco simulado verificam origem automática e legada, vínculo por item sem misturar viagem/clientes, devolução fechada/parcial, medidas zero, crédito original com desconto, idempotência/concorrrência, falha de armazenamento/resposta, recarga e isolamento de empresa. Testes executam o UI real e os hooks gerados de lançamento/preview/pacotes. Sem acesso a dados reais por ferramentas.


V974 — Conferência isolada e devolução total
Abrir documento abre uma janela modal de leitura com apenas o pedido/carregamento selecionado, mantendo a calculadora e os campos. Ações de edição, campos e handlers do documento são removidos da cópia; fechar retorna ao contexto anterior. Pedidos não disponíveis localmente pedem sincronização.

O topo da calculadora mostra o total disponível de TODO o documento, descontadas devoluções já feitas e separando m³, m², metros e unidades. Os campos do item vêm com seu saldo completo. Selecionar tudo no painel ou no seletor ativa Devolução total de todas as espécies/bitolas ainda com saldo. O resumo mostra o total e crédito antes de Lançar devolução total. Uma única transação confirma o conjunto, com destino por item, estoque de origem automático e escolha explícita só para origens ausentes.

Total aceita até 200 linhas originais e até 402 escritas (estoque/movimentos/comprovante/controle). Quantidades devem ser exatamente os saldos remanescentes de TODOS os itens: o servidor rejeita seleção incompleta, quantidade parcial fingindo ser total ou origem adulterada. Leituras independentes de estoque/cadastro são paralelas e os cadastros são reutilizados por produto. Idempotência e recuperação de resposta incerta mantidas. Fora da seleção total, o limite anterior de 50 medidas continua.

Validação em banco simulado: múltiplas espécies/tipos/estoques, totais iniciais e após parcial, devolução total de 200 itens, repetição sem duplicidade, crédito remanescente com desconto, modal de um documento sem navegação/lista e remoção de controles/handlers. Nenhuma ferramenta acessou dados reais.


V976 — Crédito conforme pagamento e abatimento da dívida
Autorização do usuário: manter a seleção atual; crédito só sobre o que já foi pago, material não pago deve reduzir a dívida. A tentativa visual V975 foi interrompida e descartada; mantém-se a seleção publicada na V974.

A calculadora mostra Crédito previsto e Abatimento previsto antes de lançar; Crédito registrado permanece separado do previsto. Os recebimentos são consultados no registro financeiro canônico do pedido/carga (nunca inferidos de assinatura de entrega). Para valor original S, pagamento registrado P e devoluções acumuladas R, saldo=max(0,S-P-R) e crédito=max(0,P+R-S). Uma nova devolução abate primeiro o saldo aberto; só o excedente vira crédito reservado. Serviços, frete e acréscimos seguem excluídos do valor devolvido.

Cada devolução grava estoque, movimento, controle físico e ajuste financeiro na mesma transação, com comprovante de valor do material, abatimento e crédito. Pagamentos anteriores e venda/documento original são preservados. Ajustes não são pagamentos nem movimentos de caixa; nenhum reembolso ou uso do crédito é executado. Assinatura financeira impede confirmação com pagamentos alterados desde a prévia. Recuperação/repetição devolvem o estado e a projeção financeira atualizados.

Recebimentos posteriores, quitação pelo pedido, parcelas, consulta do cliente e valores de links de promissória usam o saldo líquido da devolução. Abatimentos são alocados às parcelas em aberto por vencimento, sem marcá-los como dinheiro recebido. Devoluções antigas são conciliadas pelas referências/datas imutáveis ao consultar o saldo ou efetivar novo recebimento/retorno, sem reescrever comprovantes anteriores. Revisão dos recebimentos invalida prévias antigas. Créditos da consulta refletem pagamentos atuais inclusive anulações, preservando o histórico do valor no registro original.

Recebimentos não registrados contam como zero registrado; não se inventa pagamento. A consulta é somente leitura. Onde necessário, a confirmação cria o vínculo financeiro do pedido sem criar recebimento. Materiais sem valor podem voltar fisicamente sem criar venda ou recebimento fictício. Até 200 itens totais continuam atômicos; até 500 ajustes monetários por venda são preservados no histórico.

Validação: testes com banco simulado para documentos pagos/não pagos/parciais, valores descontados e serviços remanescentes, pagamentos preservados/sem caixa fictício, prevenção de cobrança a maior, parcelas, migração de devoluções antigas, mudança de pagamento durante prévia, recuperação, total200 e anulação de pagamentos. Não houve leitura/escrita de dados reais por ferramentas. A troca/reposição, uso de crédito e reembolso seguem fora desta etapa.


V977 — Detalhes de devolução na consulta do cliente corrigidos: remove texto antigo que negava abatimento. Mostra valor do material, abatimento da dívida e crédito para acerto separadamente; devolução legada identificada como reserva anterior, sem apresentá-la como saldo atual. Linhas preservam seus valores/abatimentos e até200 itens. Correção de apresentação, sem alteração de registros/vínculos ou nova movimentação financeira.
V977 também amplia a máscara de leitura de devoluções com materialCents/debtReductionCents/financialPolicy. Contexto retorna returnsProjection977; cache conserva demais coleções e refaz somente devoluções uma vez para recuperar campos omitidos, sem alterar documentos. Testes UI19/domain20/sync14 e build40 aprovados.
