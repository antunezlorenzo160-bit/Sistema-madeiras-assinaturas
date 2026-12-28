# A8 — fiscal preparado para o emissor do cliente

## Decisão de Lorenzo — 28/12/2026

**Não integrar emissão fiscal nesta etapa.** O Sistema de Madeiras deve preparar os dados fiscais para o madeireiro copiar e colar no emissor que já utiliza: contador, prefeitura ou emissor próprio.

A apresentação aprovada é **“preparado para o seu emissor”**. A interface, os textos de ajuda e os anúncios não devem prometer emissão de NF-e/NFC-e.

Esta decisão altera o escopo e a classificação do trabalho. Não autoriza merge, publicação, piloto, ativação ou mudanças em dados/configurações de clientes. Os commits permanecem na branch de trabalho para auditoria somente leitura do Muse.

## Classificação do A8

| Item | Estado nesta etapa |
| --- | --- |
| Integração com emissor/provedor fiscal | Fora do escopo atual, adiada por decisão expressa; retirar das pendências de integração desta etapa |
| Tela fiscal com dados prontos para copiar | Acabamento de tela a implementar/conferir e validar |
| Emissão de NF-e/NFC-e pelo sistema | Não oferecida nem prometida |
| Integração futura | Depende de cliente pagando e pedindo, e de nova decisão de Lorenzo |

Adiar a integração não significa declará-la implementada, homologada ou comprovada. Também não fecha automaticamente o acabamento da tela fiscal nem outras pendências do A8.

## Entrega prevista da tela

Preparar os dados do documento e da empresa, formatados para conferência e cópia:

- Destinatário.
- Itens e suas identificações.
- Quantidades e unidades.
- Valores unitários, descontos/acréscimos aplicáveis e totais.
- Impostos calculados conforme os dados e parâmetros disponíveis e validados.
- Observações.

Disponibilizar **cópia campo a campo e um bloco único**, mantendo a mesma informação nas duas formas. A pessoa continua responsável por levar os dados ao seu emissor e concluir o fluxo nele.

A cópia não deve recalcular silenciosamente preços acordados, converter unidades sem indicação ou alterar o documento de origem. Campos ausentes, impostos não calculados e configurações incompletas precisam ficar identificados; não preencher com números ou códigos fiscais inventados para aparentar completude. Valores calculados devem conservar suas bases, taxas e arredondamentos verificáveis.

Não adicionar envio a provedor fiscal, autorização na SEFAZ/prefeitura, assinatura de XML, certificado digital, numeração fiscal ou estado de nota emitida como parte deste acabamento. Uma cópia pronta ou um PDF do sistema não deve ser apresentado como NF-e/NFC-e emitida.

## Textos de produto e divulgação

- Usar “preparado para o seu emissor” para descrever esta capacidade.
- Explicar a ação concreta: conferir, copiar e colar os dados no emissor utilizado pelo cliente.
- Não usar promessas como “emita sua NF-e aqui”, “emissão fiscal integrada” ou “NF-e/NFC-e automática” para a entrega atual.
- Termos NF-e/NFC-e podem ser usados para explicar o limite, sem sugerir que o sistema emite esses documentos.
- A decisão é orientação de produto e de comunicação; não houve autorização de envio de anúncios ou mensagens.

## Critérios de aceite do acabamento — ainda pendentes

1. Conferir a origem e a formatação de destinatário, itens, quantidades/unidades, valores, impostos e observações no documento de teste.
2. Conferir cópia individual e bloco completo contra a mesma fonte, sem omissões, duplicações ou alteração de valores/unidades.
3. Conferir campos opcionais vazios, textos extensos, acentos, caracteres especiais, arredondamentos e avisos de dados incompletos.
4. Confirmar a cópia no celular e no computador. Falha/indisponibilidade da área de transferência deve permitir seleção manual, sem anunciar sucesso indevido nem perder o conteúdo.
5. Manter as autorizações existentes: leitura do documento e acesso à área não se ampliam para funcionários ou outras empresas.
6. Confirmar que copiar não altera pedido, carga, estoque, financeiro, assinatura, regras ou dados fiscais de origem.
7. Revisar a tela, ajuda e divulgação para o posicionamento aprovado e a ausência de promessa de emissão.
8. Registrar testes e revisão visual antes de declarar o acabamento concluído. Esta decisão documental não é evidência de que esses critérios já passaram.

## Reabertura da integração

Somente retomar uma integração real quando houver **cliente pagando e pedindo** e **nova decisão de Lorenzo**. Essa nova decisão deverá definir o emissor/provedor e o alcance da integração; não há autorização implícita para contratar serviço, criar credenciais, ativar cobrança, emitir documentos ou publicar código.

## Registro técnico desta alteração

- Base consultada: `590caed208ef20cdad4d47d93bb5fb26b4fa2bff`, branch `chatgpt/auditoria-a3`.
- A lista histórica registra uma experiência Fiscal revertida; esta decisão não a reativa.
- O documento próprio do A8 não existia nessa base e foi criado para registrar esta decisão e seus critérios.
- A inspeção do texto de `public/divulgacao/index.html` nessa base não encontrou promessa de emissão fiscal. Isso não substitui a revisão completa da futura tela, ajuda e materiais de divulgação.
- Alteração documental: sem mudança de runtime, cálculos, permissões, regras, dependências ou workflows; sem novas alegações de testes executados.
- Main, PR 12 e as publicações existentes permanecem fora desta alteração.
