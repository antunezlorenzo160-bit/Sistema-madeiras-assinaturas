# V909 — nomes sem repetição nos totais

O cadastro pode salvar o produto dentro do próprio nome da madeira (ex.: Pinus — Forro). Ao criar o total, o produto era acrescentado novamente. A criação e o visualizador agora removem segmentos adjacentes repetidos, com comparação sem distinguir maiúsculas e espaços. Eucalipto — Asualho — Asualho passa a Eucalipto — Asualho; Pinus — Forro — Forro passa a Pinus — Forro. Nenhum volume, quantidade ou cadastro é modificado. Nomes novos equivalentes compartilham o mesmo grupo.

O visualizador também corrige links existentes ao recarregar; não é preciso gerar outro link apenas para remover a repetição.

Verificação: testes Node de totais/pacotes, incluindo nomes compostos e combinação com espécie simples; visualizador com duplicatas reais em 320/390/820 px; compatibilidade de links antigos; digitação nativa e 80 lançamentos rápidos aprovados. Build completo e sintaxe de 39 scripts aprovados. Máxima duração local do teste de lançamentos: 38,7 ms. Fixtures fictícias; sem dados de clientes, sem Android nativo. Alteração limitada ao compartilhamento, sem novos eventos de digitação ou sincronização. Somente prévia PR12.
