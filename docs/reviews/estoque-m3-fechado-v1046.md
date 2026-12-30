# Candidato — m³ fechado com retirada opcional por peças

Base: `10954d970be3de0d2827180da5d6c6bd9c4c2dd6`. Branch isolada `chatgpt/estoque-m3-fechado-opcional`.
Não houve merge, deploy, alteração de regras, quotas, índices ou criação de endpoint.

## Comportamento

- No modo existente m³ Fechado, Estoque 1 e Estoque 2 passam a aceitar entrada pela confirmação de compra ou estoque inicial. Espessura e comprimento continuam obrigatórios; largura e quantidade de peças ficam não informadas, representadas internamente por zero.
- Se a entrada não estiver ativada ou o usuário não for administrador, a tela explica o impedimento junto ao lançamento e não cai no fluxo antigo.
- Na Carga em m³ por peças aparece “Retirar de m³ fechado (opcional)”, desmarcado inicialmente. Sair desse modo/destino desmarca a escolha. O estoque normal mantém seu fluxo.
- A escolha é gravada no campo existente `estoqueOrigem`, com os valores fechado1/fechado2/fechadoVerde1/fechadoVerde2. Após confirmação, esse campo já é protegido pelas regras existentes.
- A conferência usa o endpoint existente de reconciliação. Desconta espessura × largura × comprimento × quantidade do volume fechado da mesma madeira, espessura, comprimento, estado e estoque. Não deduz por número de peças presumidas.
- Saldo fechado insuficiente aborta toda a operação. Não cria ajuste automático, não usa o estoque normal e não muda de estoque para completar. Confirmação repetida usa a identidade já existente; concorrência permanece transacional.
- O estoque fechado é protegido contra sobrescrita absoluta da fila antiga. Tabela própria mostra volume e estado; busca e resumo físico incluem o volume sem inventar peças. Custos privados usam chave própria; preço de venda não é custo de aquisição.

## Evidência local

- Matriz do workflow: 467/467 no build deploy-preview; 332/332 no build production, sem skips. Rodada local em Node 24, com `--test-isolation=none`; Actions ainda não observado neste candidato.
- Os testes incluem compra/estoque inicial, custo desconhecido, seca/verde, Estoques 1/2, isolamento por madeira/medidas, falta de saldo, duas baixas concorrentes, reenvio, fila offline e atualização do cache após confirmação.
- Exemplo: 2 m³ menos 10 peças de 2,5 × 10 cm × 3 m = 1,925 m³. Custo de entrada R$ 1.000/m³ implica custo da saída R$ 75,00, separado do preço de venda.
- A fila fecha após atualizar um saldo positivo com quantidade de peças zero; reenviar não produz outra baixa.
- Volumes abaixo da precisão de registro e um carregamento adulterado como volume fechado são recusados antes de qualquer escrita.
- Chromium, viewport 390 × 844, com HTML/CSS da aplicação e dados locais fictícios: opção desmarcada, escolha de origem, limpeza ao mudar modo, destinos de entrada e tabela fechada. Sem login e sem Firebase nesse ensaio.
- Inventário A6: nenhum sink de HTML novo. Produtores alterados revisados: títulos fixos concatenados com rótulos escapados, volumes numéricos validados, nova tabela por createElement/textContent. Fingerprints completos atualizados, registros históricos preservados.

## Limites e reteste

- Não é evidência de funcionamento contra Firebase real ou teclado Android. Prévia publicada não contém este candidato; auditar o hash antes de prepará-la.
- Entrada fechada requer espessura e comprimento conhecidos. Não representa lote de comprimentos ou espessuras misturados.
- Na conferência, até 20 linhas do mesmo estoque por operação. Acima disso ou com origens incompatíveis, impede o fallback para ajuste legado.
- Saldo fechado verde conserva o estado da entrada. A conversão desse saldo para seca não foi implementada; a interface avisa e não oferece a confirmação antiga que não pode escrever num saldo protegido.
- A opção de baixa foi adicionada à Carga. Plaina, transferência e outras conversões do saldo fechado não foram implementadas.
- Preservar registros existentes. Reteste autorizado na empresa de teste: entrada fechada; retirada sem marcar (normal); retirada marcada; saldo insuficiente; recarregar/repetir confirmação; conferir Estoques 1/2, verde/seca e custo privado.
