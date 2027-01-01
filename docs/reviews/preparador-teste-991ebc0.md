# Preparação da prévia 991ebc0 — não publicada

Fonte principal fixada: `991ebc0037fbe68b37831b50a67dd4f24daa67c0`.
Base deste preparador/exportador: `bedc2d7ae5a946dabd531592028d31f3b1873148`.
Não usar o preparador antigo fixado em d4dd353. Sem merge main/PR 12 ou produção.

## Evidência e limites

O relato do Muse identifica duas operações persistidas no IndexedDB, não equivale a backup completo dos seus payloads. Memória da aba original não foi recuperada. IDs informados:

- `__stock_reconciliation_v1025`, modo `reconcile-stock-v1025`, ID/revisão `05e7eb9c-eabe-4c3b-8c56-4ca4c8dc8605`: intenção original de 0,0075 m³.
- `sm2_servicos`, modo `set`, ID `cubagem_toras_linha_6b69b831-dfa8-438d-bea9-5a492179f537`, revisão `f0cf0dfc-a9af-4384-8db3-70cb2a23e483`.

Nenhum dado real dessas operações foi lido ou alterado por estes testes. Não repetir Dar baixa nem recriar o comando. Não limpar IndexedDB, armazenamento, fila ou dados do navegador; conservar navegador/perfil/origem.

## Pacotes preparados

1. Exportador visível sobre aplicação df9df67: muda somente três arquivos da interface do diagnóstico, mais metadados de versão. HTML principal, manifesto principal, leitor e funções preservados. Permite capturar backup antes de ativar a nova aplicação.
2. Aplicação 991ebc0 com exportador visível, título identificando 991ebc0, Firebase e backend de teste. Build validado, HTML congelado por SHA256; alteração posterior é recusada.

Exportador: Conferir dados prepara uma captura sanitizada; Exibir JSON completo abre textarea somente leitura; Copiar JSON usa clipboard ou seleciona o texto para cópia manual; Baixar JSON exporta a mesma captura. Sem reenvio, importação, exclusão ou escrita de dados empresariais. Leitor readonly permanece byte a byte igual ao bedc2d7.

## Sequência segura, sujeita à autorização de Lorenzo

- Primeiro disponibilizar somente a interface de cópia, mantendo o aplicativo df9df67. Não recarregar a aba principal. No mesmo perfil/origem, abrir o diagnóstico em outra aba.
- Conferir a sessão e capturar o JSON completo sanitizado. Validar os dois IDs/revisões e os payloads, os dois carregamentos e a reconciliação. Se quantidade/identidade divergir, parar e investigar sem reenviar.
- Depois da revisão do backup e autorização para ativar 991ebc0, atualizar somente o site de teste. Não executar novamente a baixa de 0,0075; observar o processamento da intenção existente. Atualização não garante que a sincronização real funcionará.
- Não criar nova baixa enquanto houver dúvida sobre envio/recibo. Verificar fila e Movimentações antes/depois: não presumir sucesso por mudança de interface. Esperado após baixa única confirmada: fechado 0,0925 m³ e normal 0,0750 m³. Insuficiente 0,1500 permanece separado.

## Validação realizada

15/15 testes do preparador/leitor; 120/120 testes direcionados no pacote compilado; navegador Chromium com IndexedDB sintético: exibição readonly, cópia manual e download com bytes iguais, zero escritas após fixture e nenhuma chamada de servidor. Guard de hash aceita pacote original e recusa alteração. Módulo de armazenamento idêntico à fonte auditada, esquema versão 1 preservado. Sem prova no navegador real de Lorenzo/Muse ou dos seus dados. Nenhum deploy executado.
