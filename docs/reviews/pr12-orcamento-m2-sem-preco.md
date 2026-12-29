# Orçamento m² sem preço — correção para auditoria

Data: 29/12/2026. Branch: `chatgpt/auditoria-a3`. Sem deploy, merge ou publicação.

## Evidência e recorte

O Muse relatou na prévia 3a0173a: espécie Beneficiados com largura cadastrada 10 cm, preço varejo/atacado R$ 100/m²; lançamento de orçamento 100 cm × 3 m exibiu —/m² e nasceu com preço/valor zero. Guardar e confirmar preservaram o zero. Acrescentar depois largura 100 no cadastro não alterou o documento salvo. Esta sequência é relato do Muse; não foi repetida pelo Codex com escrita na empresa nesta rodada.

A solução adotada é bloquear e explicar a ausência de preço, preservando documentos históricos. Não há reprecificação silenciosa.

## Alterações

- Calculadora m² para destino Orçamento recusa preço unitário ausente, zero ou inválido antes de alterar contador de pacotes, rascunho ou fila de gravação. Usa o mesmo preço resolvido que aparece no campo da calculadora para compor o item.
- Guardar orçamento e confirmar pedido pendente verificam os itens m² antes de efeitos de crédito/persistência. A confirmação verifica novamente após o diálogo, antes de escrever.
- A mensagem identifica item, madeira e dimensões; orienta conferir larguras/preços, substituir o item no orçamento em edição e conferir o total. Explica que editar cadastro não recalcula itens guardados.
- Documentos guardados com preço pendente recebem aviso na listagem. Confirmados/entregues conservam status, IDs e valores; não são desconfirmados nem regravados.
- Notificações diretas de guardar orçamento e confirmar pedido aparecem dentro do sistema. Confirmações de decisão e avisos nativos de outros fluxos, inclusive erros genéricos de persistência, continuam fora deste recorte.
- Preço unitário positivo com desconto de 100% continua válido. Outras modalidades não recebem um bloqueio genérico por total zero. Entrada física m² não é bloqueada por esta validação de orçamento.

## Validação feita pelo Codex

Builds e matriz local do workflow: **383/383 deploy-preview** e **271/271 produção**, zero falhas e zero pulados. São testes Node/jsdom e inspeção do HTML gerado; não equivalem à validação visual em aparelhos.

Novos testes exercitam lançamento real extraído do build sem preço e sem efeitos colaterais; guardar/confirmar sem gravação; cadastro corrigido sem alterar snapshot; substituição explícita de item com 3 m² × R$ 100 = R$ 300; documentos já confirmados preservados; desconto integral; valores inválidos; nomes tratados como texto; ordem dos guardas e idempotência do helper.

A primeira matriz acusou uma asserção nova que pressupunha helper de crédito exclusivo da prévia dentro do build de produção. A asserção passou a respeitar esse contexto, mantendo a verificação de guarda antes da persistência nos dois builds; a matriz completa foi executada novamente e passou.

A6 permanece ativo, sem novos sinks ou alteração da revisão de sinks:

| Build | SHA-256 HTML | Sinks / innerHTML |
| --- | --- | --- |
| Produção | de75313f44d67668b2b09119d6391faae62907a538b730c431c36dc979d38693 | 153 / 148 |
| Prévia | b9419290698dcad6f9cbdf022f54dc139d072ba66a37b0be646324db3554b8ee | 159 / 154 |

## Limitações e continuidade

- Ainda pendente de teste real e auditoria independente do Muse nesta correção.
- A URL publicada continua na versão blocos 1–6, 3a0173a. Os preparadores permanecem fixados na fonte auditada 27ac416; este bloco não foi incluído em deploy nem repinado automaticamente.
- Nenhum registro anterior, incluindo Teste Muse, foi editado/excluído. Nenhuma operação fictícia nova foi gravada nesta rodada.
- Correção anterior dos campos lineares: b9d6dd8264034eb84d910dfaa0cce74b23590ee6; relatório `docs/reviews/pr12-cadastro-linear-campos.md`. A causa foi observada no navegador da prévia antiga; a correção tem testes DOM/CSS, mas aparência atualizada em PC/celular permanece pendente.
- Cabeçalho residual de Movimentações e remoção geral de avisos nativos não estão encerrados visualmente por este relatório.
- Regras, quotas, IAM, acesso, main, PR 12 e produção não foram alterados.
