# V911 — botão Unidade no painel retrátil

Mantém os seis controles existentes em três colunas e duas linhas e adiciona Unidade na terceira linha inteira, dentro do mesmo painel. A regra explícita de três colunas impede uma regra antiga de cinco colunas de alterar a distribuição. O controle Calculadora e seus eventos de abrir/fechar permanecem intactos.

Esta mudança prepara apenas o botão e o layout solicitado. O botão Unidade permanece desabilitado, com título e nome acessível informando que o lançamento está em preparação; não altera o modo atual nem cria lançamentos com unidade incorreta. O cadastro por unidade da V910 continua disponível. A integração dos lançamentos ainda está pendente.

Validação: build completo; testes Node do cadastro/idempotência; Chromium com o painel e controle retrátil reais em 320/390/590/820 px confirmou 3+3 botões, largura inteira do sétimo, abrir e fechar. Digitação nativa e 80 lançamentos existentes aprovados, maior duração local64,2 ms. Dados fictícios e rede simulada; Android nativo não testado. Sem alterações em dados de clientes, produção ou eventos de digitação/sincronização. Somente prévia PR12.
