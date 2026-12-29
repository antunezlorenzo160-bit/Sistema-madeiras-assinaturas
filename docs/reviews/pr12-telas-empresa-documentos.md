# Telas — bloco 8: origem do CNPJ e da inscrição estadual

Base eleita: 549292bea7d0a559023e7fe8f5b57baf853e3024,
consolidação do acabamento com bloco 7. Esta branch é continuação dessa fonte:
chatgpt/empresa-documentos-bloco8.
Implementação: 1c8ef2511b79e2f409ff6cf37504c91313b362c8.

## Constatação e ajuste

No template atual há um campo empresaCnpj e um empresaIe. A duplicação visual
relatada originalmente não foi reproduzida em navegador; não afirmar que foi
eliminada ou que sua causa foi provada.

Os documentos comerciais consultam o perfil sm_dev_empresa_v1 por
lerEmpresaDocumentoV421; o cabeçalho e o bloco copiado Dados da empresa ativa usam
cnpj/ie desse perfil. O formulário fiscal, separado por carregamento, inicia com
o cadastro, aplica preferências locais e dados salvos do carregamento.
A simulação usa g.ieEmitente || empresa.ie. Portanto, uma IE fiscal pode divergir
do cabeçalho comercial sem alterar o cadastro principal.

O ajuste identifica CNPJ/IE como cadastro principal, associa os rótulos aos campos
com for e fornece orientação associada por aria-describedby. A preparação fiscal
explica a origem do CNPJ, o alcance da IE do carregamento, as preferências antigas,
a precedência da simulação e a permanência da IE principal no bloco da empresa.
O botão de preferências identifica seu armazenamento neste aparelho.
Texto de preparação: Preparado para o seu emissor.

Nenhum valor salvo é migrado, sincronizado entre campos ou apagado. A precedência
existente foi mantida; não é mudança na emissão fiscal nem implementação completa
da decisão fiscal do Lorenzo.

## Verificação

Build completo local: 369/369 testes de prévia e 257/257 production, sem falhas
ou testes pulados. Production significa build/testes, sem deploy.
Conferência adicional em jsdom: exatamente um CNPJ e uma IE no cadastro, rótulos
e descrição acessíveis; funções reais de cabeçalho/cópia consultam IE principal,
sem mutação do perfil fictício.

Novo helper de build contém apenas substituições de texto/atributos estáticos,
com âncoras únicas e proteção de reaplicação. Sem novo código de escrita em runtime,
sink HTML, evento inline ou dado interpolado. Inventário de sinks inalterado e
todos os fingerprints de sinks já revisados continuam correspondendo.
Foram registrados os novos hashes do HTML, mantendo snapshots anteriores:
- prévia: 30dd14cacfefda8fcd09796312afe91aef4c9e4e374826af69eefa9697cca1f1
- production: 566a7941e1561475fa53ef5204010e3ee023169182d86649e31f505d2ab37b9d

GitHub Actions: https://github.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/actions/runs/52505929368
Conferido diretamente nos logs do GitHub: 369/369 na prévia e 257/257 em
production, zero falhas e zero pulados. Ambos os jobs concluíram com sucesso.
Artefato de prévia: 18136688880,
SHA-256 f60a962ff90b4d297ddc54602d459c6eb7a4b079b538f6770a4271eeef949716.
Artefato production: 18138366296,
SHA-256 405653e840714fb19c375e99219c1d7b279cd036109354ac17513cd41c77aec9.

Comparação adicional confirmou byte a byte, com a fonte eleita, as funções
de leitura do perfil, cabeçalho comercial, bloco copiado, leitura/gravação fiscal,
preferências, simulação e exportação. Helper idempotente conferido.

## Limites

Sem conferência em navegador/Firebase real neste bloco. Prévia publicada não foi
atualizada. Preserve Teste Muse e demais registros fictícios existentes.
Sem merge, publicação, regras, quotas, IAM ou alterações em main/PR12.
O acabamento e a lógica do bloco 7 permanecem na base.

A revisão visual deve conferir os dois campos principais em Empresa e a origem
da IE no formulário fiscal de um carregamento fictício, incluindo preferências
antigas divergentes. A duplicação original só estará encerrada quando reproduzida
ou descartada com evidência visual da versão correta.
