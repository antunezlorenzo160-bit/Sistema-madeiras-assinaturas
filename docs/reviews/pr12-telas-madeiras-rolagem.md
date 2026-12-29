# Bloco 9 — preço da madeira e rolagem

Continuação da fonte eleita: base 461edb506a167a6d065b6504b2fde61d6d1a8de9.
Branch: chatgpt/madeiras-preco-rolagem-bloco9.
Implementação: 496e499c5ab2adfc3f58cc0674a29881e53c6a60.

## Problema e correção

Reprodução local real em Chromium 154.0.8037.57, fixture isolada sem login:
input number com valor 100 e step 0.1 focado, wheel deltaY 400 sobre o campo.
Antes: 99.9, foco mantido e página parada.
Depois de instalar o helper real: 100, foco retirado e página rolada 400 pixels.
Campo de preço linear inserido após a instalação: mesmo resultado protegido.
Edição intencional preservada: digitar 123.4 e ArrowUp resulta em 123.5.

O listener delegado de wheel, em captura e passivo, retira o foco somente de
preços numéricos editáveis dentro de #cadastro. Não cancela o evento, não reescreve
o valor e não emite input/change. Abrange preço único/verde, bases m³,
bitolas/larguras, m², metro linear e granel. Funciona com linhas dinâmicas.
Campos textuais de preços por unidade não possuem o stepping nativo de number;
não são desfocados. Dimensões, saldo inicial, readonly e campos externos ficam
intactos. O efeito deliberado é perder o foco ao rolar: clique de novo para editar.

Não há persistência, requisição, novo sink HTML ou alteração de cálculo.
O único runtime alterado é ui/interface-feedback.js; acabamento mantido.

## Verificação

Duas regressões novas em tests/interface-feedback.test.mjs, executadas na matriz:
preços fixos/dinâmicos protegidos sem cancelar rolagem ou emitir mudanças;
campos fora do escopo e readonly/textuais mantêm foco.
O jsdom verifica eventos/foco, sem simular o stepping nativo do navegador.

tests/wood-price-wheel-browser.mjs contém a reprodução real separada:
node tests/wood-price-wheel-browser.mjs
Requer playwright-core e Chromium instalado (CHROMIUM_PATH opcional).
Foi executada localmente com dependências já disponíveis. Não faz parte da
matriz Node do GitHub; não confundir a prova local Chromium com execução no CI.

Local: prévia 371/371, production 259/259, zero falhas e zero pulados.
Production é somente build/testes; nenhum deploy.
GitHub Actions conferido diretamente nos logs: 371/371 na prévia e 259/259
production, zero falhas e zero pulados. Dois jobs concluídos com sucesso.
Execução: https://github.com/antunezlorenzo160-bit/Sistema-madeiras-assinaturas/actions/runs/52510190593
Artefato de prévia: 18140870676,
SHA-256 f5d0e3bf4f51002e360b9dc9365d2d5ac92c1610f52236f5f4687ef63ba5cebf.
Artefato production: 18138704510,
SHA-256 8a053a19e06216e05a5bae43ad8c4b08c0be9169296814a1730625e06423a98c.

Revisão A6: o helper só faz seleção/foco/listener passivo. Nenhum sink novo
ou modificado; 159/154 sinks/innerHTML na prévia e 153/148 production.
Fingerprints do HTML atualizados após revisão, snapshots anteriores preservados:
- prévia b43fbd3f3574eb179aad01ee08648bfea7eb95e584f54b909a333e276d05dde5
- production 37143f4df734ed7880d52a0ea5b624fe2ca12c0f50caa4030224cd81e263254f

## Limites

A reprodução Chromium é uma fixture controlada com o helper real, não uma
conferência do sistema completo, do Firebase real ou do celular do Lorenzo.
Nenhum login ou dado da empresa foi acessado/alterado.
Sem merge, deploy, publicação, regras, quotas, endpoints ou IAM.
main/PR12 não foram modificadas. Prévia publicada não foi atualizada.

Este recorte resolve a rolagem de preços; não encerra todo o item 9.
Tabela móvel e feedback de salvar têm acabamento anterior, ainda sujeitos à
conferência visual; demais falhas e fiscal completo copiar/colar seguem abertos.
