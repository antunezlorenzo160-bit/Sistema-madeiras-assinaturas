# Cadeia auditável da prévia — 10954d9

Rodada visual recebida de Lorenzo/Muse: título “Prévia TESTE — blocos 1–9 — 10954d9”. Relato preservado, não reexecutado em sessão autenticada pelo Codex.

## O que cada hash identifica

Todos os SHAs abaixo são commits de código do aplicativo. Não são hashes do preparador. A cadeia é linear: cada linha tem a anterior como pai, sem merge. `39c6cf8` foi auditado pelo Muse; os cinco descendentes precisam da auditoria solicitada agora.

| SHA completo | Mudança |
| --- | --- |
| `39c6cf83a565b1bad922e33b381f3d5a9cc215a4` | Candidato consolidado: blocos 7–9 + acabamento + preço linear/bloqueio m². |
| `4665d07c330b4fb23b093a5d4c7ca4a72c8b8d34` | Restaurar formato anterior dos botões de destino da Calculadora. |
| `c1abd2f941b72d2bc65446ffcb5f8154c6f5c33b` | Entrada no estoque em tabela compacta. |
| `9339f8c547bb6c171768cfda6d8d24d5b9db34f7` | Retomar foco na Largura após lançamento. |
| `0b9deaae236cdb1c667643d7fcdc723ae966f827` | Limpar Largura após commit nativo de valor inalterado. |
| `10954d970be3de0d2827180da5d6c6bd9c4c2dd6` | Contorno único nos campos e aviso junto ao lançamento recusado. |

## Fonte → preparador → pacote → site

- Fonte da aplicação: `10954d970be3de0d2827180da5d6c6bd9c4c2dd6`.
- Preparador: cópia exata dos scripts usados no pacote preservado, agora em `evidence-preview-10954d9/scripts/`, com SHA-256 por arquivo em `evidence-files.json`. Não havia um commit próprio identificando essa versão do preparador; o título e o manifesto identificam a fonte da aplicação.
- Também preservados: teste de isolamento usado no pacote, configuração do build precompilado, manifesto público e resumo do deploy consultado no Netlify.
- O build final do upload só verifica o pacote e seu hash. O pacote já havia sido construído como deploy-preview. Não reexecuta transformações de produção do aplicativo.
- Site isolado: `4052d628-fe08-429b-a457-a69eeb3dc24d`, Firebase `sistema-de-madeiras-teste`.
- URL: https://madeiras-ensaio-auth-20261227.netlify.app/
- Deploy ativo consultado: `6b343dce45f8ca64ef5779ee`, publicado em `2026-12-29T23:10:52.272Z`, estado ready.
- Upload pela API: `commit_ref` e `branch` do Netlify são nulos. A amarração da fonte depende da reconstrução e dos fingerprints; não é atestação Git nativa do provedor.
- SHA-256 do HTML reconstruído, do pacote preservado e do HTML servido nesta consulta: `67ccebc533ff4648ab58f88b2a68d9dbf5ad835f5baa0c40e249f201d3ea0060`.
- Reproduzido a partir de git archive de 10954d9 + preparador preservado + configuração Firebase pública de teste + comandos versionados de build. HTML servido hoje corresponde byte a byte, sem normalização.
- 104 arquivos públicos reproduzidos idênticos aos do pacote de upload preservado. O manifesto foi comparado semanticamente, pois generatedAt muda em cada verificação.
- Em conferência anterior, a resposta continha comentário/HUD injetados pelo Netlify; removidas apenas essas adições conhecidas, o HTML da aplicação coincidia. A consulta atual já retornou o hash original. Isso esclarece a divergência de fingerprints da resposta, sem presumir que toda resposta futura terá a mesma injeção.

## Limites da prova

As 104 comparações de assets foram contra o pacote local preservado; somente HTML e manifesto foram buscados novamente no endereço publicado. As funções empacotadas do deploy remoto não foram extraídas para comparação independente. O título sozinho não prova o conteúdo; aqui há comparação de bytes e reconstrução. Esta evidência não substitui a auditoria de código dos descendentes de 39c6cf8.

## Aviso de limites

Origem localizada em ui/preview-pricing.js, mountPricePolicyV710: a consulta automática e o botão Atualizar limites fazem GET sem corpo e exibiam “Limites da empresa atualizados.”. O endpoint lê empresas/{empresaId}/configuracao/precos; a escrita de limites/revisão fica no ramo POST, usado pelo envio explícito do formulário.

O texto é enganoso para uma simples consulta e pode permanecer visível depois de outra ação no cadastro. Não é mensagem de alteração de quotas da empresa. O comportamento descrito foi reproduzido em jsdom com HTTP simulado, sem salvar catálogo ou limites remotos. Não foram consultados logs da sessão do relato; não se afirma que nenhum outro pedido ocorreu naquela sessão.

Candidato desta branch: troca somente o texto da consulta para “Limites de preço consultados.”. Mantém o aviso “Limites salvos...” após POST explícito, chamadas, permissões, normalização, reprecificação e lógica de cotas intactos. Nenhum sink HTML mudou; fingerprints A6 dos dois builds atualizados após revisão dessa alteração textual. Testes direcionados sobre o HTML compilado: 17/17 em deploy-preview e 17/17 em production, sem pulados (bootstrap/permissões, reprecificação, latência e inventário A6). O ensaio adicional de GET/POST está registrado em prova-aviso.json.

## Estado visual relatado

- Passou: preço linear digitável/persistente (atacado 11,11; varejo 12,34).
- Passou: orçamento m² sem preço bloqueia e não cria item a zero.
- Passou: CNPJ/IE únicos, rótulo cadastro principal e nota de precedência.
- Passou em simulação: rolagem não altera preço; roda física ainda não verificada.
- Entrada m³ foi comprovada anteriormente na tela: confirma e movimenta.
- Permanecem abertos: cabeçalho residual de Movimentações, avisos nativos dos demais fluxos, abreviações e fiscal copiar-e-colar.

## Separação dos candidatos

320b176c9e048c99d9e0f14bf33cf5a109b23f53 é outro candidato, para m³ fechado opcional, filho de 10954d9. Não está na prévia publicada nem é incorporado por esta branch. Antes de uma futura atualização, eleger/integrar uma única fonte auditada incluindo as correções desejadas; não publicar diretamente uma ponta que omita a outra.

Nenhum merge, deploy, login em empresa ou escrita remota foi feito nesta conferência. Main e PR 12 não foram alteradas por este trabalho.
