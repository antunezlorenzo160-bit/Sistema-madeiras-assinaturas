# Pacotes nos documentos compartilhados — PR12

Base: c16ab6e8febc30c2de6cad0d0ffbca7bc49eb769.

Os links do resumo, orçamento atual e pedidos/orçamentos guardados enviavam somente peças e volume, descartando os pacotes do snapshot. Agora cada item inclui o texto opcional `pacotes`; o servidor preserva esse campo limitado a40caracteres e a página pública mostra a coluna Pk quando houver contagem conhecida. Os totais incluem Pacotes registrados. Os resumos dos destinos Carga, Orçamento, Estoque1/2, Transferência e Plaina usam o mesmo caminho e foram conferidos.

A contagem usa somente informação registrada em m²: compra com quantidade de pacotes coerente, contagem explícita legada ou lançamento marcado como pacote. Não divide volume para inventar pacotes, não conta peças como pacotes nem presume que todo m² seja pacote. Itens sem informação mostram um traço quando a coluna existir. Na agregação do resumo, a chave respeita peças por pacote para não duplicar a contagem em blocos com capacidades diferentes; no orçamento que já agrupa essas linhas, soma somente os pacotes originais conhecidos.

Peças, área/volume, serviços, preços e permissões não mudaram. Links antigos continuam lendo seus snapshots sem uma contagem inventada; é necessário gerar novo link para incluir os pacotes, pois os anteriores não guardaram essa informação.

## Validação

- Build completo e39scripts válidos.
- Seis arquivos de testes Node aprovados: novos pacotes compartilhados, entrada de teclado, renderização agendada, latência de lançamento, fila agrupada e compra. Incluem14pk/84peças +10pk/70peças, múltiplas capacidades, pacotes de compra, registros legados/mistos, schema servidor, todos os destinos de resumo e ausência de qualquer listener de teclado adicionado pelo compartilhamento.
- Chromium público: resumo/orçamento/pedido em320/390/820px comPk, peças e área preservadas, sem estouro horizontal; snapshot antigo sem coluna falsa; conteúdo não é interpretado comoHTML.
- Regressão de digitação nativa e80lançamentos rápidos executada com os testes existentes. Nenhuma mudança nos caminhos de preço/input/salvamento/sincronização V901–V904. Não foi testado no Android real.

Somente código de criação/leitura de links e testes; sem criação de documentos reais, sem acesso ao Firebase da empresa, sem publicação em produção/main.
