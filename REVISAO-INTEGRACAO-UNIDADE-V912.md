# V912 — lançamentos por unidade

Habilita Unidade no painel retrátil existente, mantendo seis botões em duas linhas e Unidade na terceira linha inteira. A calculadora filtra os produtos cadastrados por unidade e identifica produto, bitola e qualidade 1ª/2ª. Oculta medidas métricas, lastros, madeira verde e serviços de plaina. Usa quantidade inteira positiva e preço de venda salvo por unidade, com cálculo em centavos. Após lançar, a quantidade volta a 1; uma nova digitação durante uma gravação não é apagada. Enter na quantidade lança a unidade. Não introduz consulta de rede nem preço derivado pesado por tecla.

## Estoques e persistência

Entradas nos Estoques 1/2 e transferências têm gravação local recuperável de estoque, resumo, movimentos e fila antes de mudar as projeções em memória. As verificações existentes de empresa, funcionário e plano são aplicadas antes de gravar. Falhas de permissão, empresa ou disco não deixam atualização parcial em memória; falha de disco exige recuperação ao reabrir. A sincronização usa o agendamento V902 existente, após pausa na digitação, preservando a fila e suas revisões.

O saldo inicial da V910, que não tinha localização no cadastro, pertence ao Estoque 1. É mostrado como tal e materializado uma única vez com marcador no cadastro, entrada e movimento, por journal. Um saldo consumido não reaparece ao repetir a operação. Estoque 2 recebe entradas próprias ou transferências. Depois de materializado, o saldo no cadastro fica somente leitura e passa a refletir as linhas de estoque; identidade/qualidade/bitola com histórico não pode ser trocada pelo editor do cadastro. Preço e observação continuam editáveis.

A montagem da carga mantém o fluxo existente: lançar prepara a carga; Dar baixa consome somente o estoque escolhido. A identidade por unidade exige cadastro, bitola e qualidade iguais, sem aproximar produtos pelo nome. A baixa em lote existente mantém idempotência e journal. Quantidades grandes são inspecionadas por lançamento, sem criar um elemento de tela para cada unidade.

## Documentos e relatórios

Orçamento atual/salvo, resumo, link compartilhado, pedido incluído, romaneio e cópia comercial reconhecem unidades e preservam bitola/qualidade e preços salvos. Não inferem espessura, comprimento, peso ou m³ a partir do texto da bitola. Comprovante de entrega preserva a identificação por unidade e o visualizador usa un.; as projeções antigas dos outros tipos não ganham novos campos. A identificação nos produtos da promissória existente também reconhece un., sem mudança de assinatura, autenticação ou cobrança.

Planilhas, histórico e gráficos têm filtro Unidade e somam contagens, separando bitola e qualidade. Estoque inicial ainda não materializado é mostrado no Estoque 1 sem criar registros apenas por visualizar um gráfico. As unidades não são somadas aos m³. O preço de venda por unidade fica fixo; limites de atacado dos tipos métricos não o alteram.

Esta integração não cria compra financeira nem presume custo de aquisição para uma entrada manual ou saldo inicial. O custo sem origem registrada continua pendente no financeiro; o preço de venda nunca é usado como custo. A Plaina não recebe produtos por unidade.

## Validação

Build completo e sintaxe de 39 scripts aprovados. 24 arquivos de testes Node aprovados, incluindo quantidade/preço/centavos, mistura de tipos, qualidade e bitola, abertura inicial uma vez, falhas de permissão/empresa/disco, entrada/transferência atômicas, falta de estoque de 1ª sem consumir 2ª, baixa repetida sem nova retirada, orçamento real, romaneio/cópia reais, snapshot de link, pedidos, recibos, gráficos e regressões dos modos métricos.

Chromium com dados fictícios e rede simulada: formulário e listeners reais em 320/390/820 px; 123 unidades a R$30 = R$3.690 e 3 unidades de 2ª a R$22 = R$66; volta ao modo m³; cadastro/edição/reabertura; painel 3+3+1 em 320/390/590/820 px e abrir/fechar. 80 lançamentos por unidade nos quatro destinos, filas únicas, totais e volta para 1 corretos, nenhum aguardo de servidor, todos abaixo de 1.500 ms no fixture (máximo observado 67,8 ms). Outros 80 lançamentos métricos também aprovados (máximo71,9 ms). Digitação nativa e links antigos conferidos.

Limites: não foi testado no Android nativo nem com dados reais. Tempos são do ambiente automatizado, não garantia de tempo em qualquer aparelho. Nenhuma ferramenta acessou dados de clientes ou gravou Firebase. Publicação somente na prévia PR12; produção permanece inalterada.
