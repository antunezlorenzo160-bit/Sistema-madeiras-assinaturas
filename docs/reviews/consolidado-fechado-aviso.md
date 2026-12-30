# Fonte única — estoque m³ fechado + aviso de consulta

Candidato sobre `320b176c9e048c99d9e0f14bf33cf5a109b23f53`, incorporando o delta completo de `597ff1482f63c4755bdbc40c70e6fe1f15691504` desde a base comum `10954d970be3de0d2827180da5d6c6bd9c4c2dd6`.
Branch: `chatgpt/consolidado-fechado-aviso`. Nenhum merge em main/PR 12; nenhum deploy, login em empresa ou escrita remota de dados.

## Integração conferida

- Estoque em m³ fechado e retirada opcional por peças de 320b176 preservados. Comparação de todos os arquivos de runtime (`Netlify`, `public`, `scripts`, `ui`): só `ui/preview-pricing.js` difere desse pai.
- Essa diferença é exatamente a linha aprovada de 597ff14: consulta GET informa “Limites de preço consultados.”. O POST explícito conserva “Limites salvos...”; lógica, chamadas, permissões e payloads permanecem iguais.
- 15 arquivos do delta de 597ff14 reaproveitados byte a byte, incluindo o JS acima e as evidências/preparadores históricos. A única exceção é o registro A6, combinado em vez de sobrescrever.
- Fingerprints históricos A6 das duas fontes preservados; fingerprints correntes dos dois builds recalculados após revisão. Nenhum sink HTML novo ou alterado.
- Cada build contém uma única definição do módulo de m³ fechado e da política de preços. Aviso antigo ausente no template, aviso corrigido presente uma vez.
- CI: branch de consolidação habilitada; adicionados à matriz os testes existentes de bootstrap/permissões e integração de preços, para cobrir as duas fontes juntas.
- Regras, quotas, índices, endpoints e configurações de produção não mudam nesta integração. Nenhuma correção visual extra foi incluída.

## Verificação local

- deploy-preview: 479/479, zero falhas, zero pulados.
- production-build: 344/344, zero falhas, zero pulados. Trata-se de teste local, não publicação em produção.
- Ambos os pipelines completos de build executados em cópias isoladas; código-fonte public/index.html mantido sem compilar no checkout.
- Matriz executada em Node 24 com `--test-isolation=none`. Actions deste novo SHA ainda não observado neste relatório.
- Cobertura herdada exercita confirmação de compra/estoque inicial, retirada de saldo fechado, isolamento de origem/estado/medidas, falta de saldo, concorrência, reenvio, cache após sincronização, custo e modalidades normais. Os testes adicionais exercitam consulta de política e persistência de preços.
- Evidências compactas em `evidence-consolidado-fechado-aviso/`: comparação com as fontes, composição dos builds e resultados dos testes.

## Estado e limites

Aprovados anteriormente pelo Muse: 320b176 e 597ff14, cada um no recorte declarado. Este candidato consolidado deve ser auditado como nova fonte antes de preparar ou atualizar a prévia.

A prévia permanece na versão 10954d9. Os preparadores copiados em `evidence-preview-10954d9/` são evidência HISTÓRICA desse deploy, fixados em 10954d9; não são autorização nem preparação para publicar este candidato. Após auditoria, o preparador da nova prévia precisará apontar para o SHA consolidado, com título identificável e alvo restrito ao site/Firebase de teste.

Os documentos individuais de auditoria foram preservados como histórico; quando dizem que as duas fontes eram irmãs e separadas, descrevem o estado anterior. Esta fonte é a consolidação que supera aquela separação funcional, com pai linear 320b176 e delta de 597ff14 reaplicado integralmente.

Mantidos os limites do m³ fechado: até 20 linhas no mesmo estoque por conferência; espessura/comprimento conhecidos; conversão de verde para seca, plaina e transferência de saldo fechado não implementadas. Ainda requer reteste autenticado no Firebase real e celular Android.

Pendências posteriores preservadas: telas/alinhamentos e cabeçalho residual para a outra conversa, avisos nativos, abreviações e fiscal copiar-e-colar. Cubagem, compras de toras, cadastro de linear e unidade aguardam os ajustes que Lorenzo ainda vai detalhar.
